'use strict';
/* v1.2: сервера как в Discord — настройки сервера, баннер/цвет/описание, каналы только у владельца,
   «комната по клику» (временные голосовые, живут пока в них создатель). Нужен sql/ychat_v2_ext.sql.
   Без него настройки (баннер, цвет, описание) сохраняются только на этом устройстве. */
const okHex=h=>typeof h=='string'&&/^#[0-9a-f]{6}$/i.test(h);
const okJpg=(s,n)=>typeof s=='string'&&s.length<(n||70000)&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s);
/* картинка → JPEG w×h (обрезка по центру), до ~60 КБ */
function resizeRect(file,w,h,cb){
  if(!file||file.size>12e6||!/^image\/(png|jpe?g|webp|gif|bmp)$/.test(file.type))return toast('Нужна картинка PNG, JPEG, WebP или GIF до 12 МБ');
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),k=Math.max(w/img.width,h/img.height),sw=w/k,sh=h/k;
    x.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,0,0,w,h);URL.revokeObjectURL(u);
    let q=.82,d=c.toDataURL('image/jpeg',q);while(d.length>60000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}
    if(d.length>65000)return toast('Картинка слишком сложная — выберите другую');cb(d)};
  img.onerror=()=>{URL.revokeObjectURL(u);toast('Не удалось открыть картинку')};img.src=u;
}

let SVR={cfg:{},tmp:{}},svMissing=false,svWarned=false;
const SVC=lsj('ychat.svcfg',{})||{};
const gcfg=g=>{const x=(g&&(SVR.cfg||{})[g.id])||{};return{bn:okJpg(x.bn)?x.bn:'',col:okHex(x.col)?x.col:'',desc:String(x.desc||'').slice(0,200),hub:String(x.hub||'').slice(0,24)}};
const gBg=(c,name)=>c.bn?`url("${c.bn}") center/cover`:`linear-gradient(135deg,${c.col||colOf(name||'x')},color-mix(in srgb,${c.col||colOf(name||'x')} 55%,#000))`;
const isOwn=g=>!!g&&g.role=='owner';
async function svCfgLoad(){
  if(!me)return;
  const r=await rpc('sv_cfg_get',{p_token:me.token});
  if(r&&r.status=='ok'){SVR.cfg=r.cfg||{};SVR.tmp=r.tmp||{};svMissing=false}
  else if(r&&r.__missing){svMissing=true;SVR.cfg=SVC;SVR.tmp={}}
}
async function svCfgSave(g,patch){
  const m=Object.assign({},gcfg(g),patch);
  if(svMissing){SVC[g.id]=m;SVR.cfg=SVC;lss('ychat.svcfg',SVC);
    if(!svWarned){svWarned=true;toast('Сервер без ychat_v2_ext.sql: настройки видны только на этом устройстве')}return ''}
  const e=chk(await rpc('sv_cfg_set',{p_token:me.token,p_guild:g.id,p_data:m}));if(e)return e;
  SVR.cfg[g.id]=m;return '';
}
/* после каждой загрузки списка серверов подтягиваем и настройки */
{const _sl=srvLoad;srvLoad=async function(){await _sl();await svCfgLoad();if(SRV)renderSide();if(typeof gsRender=='function'&&$('gs').classList.contains('show'))gsRender()}}

/* ---- список серверов и каналов ---- */
srvSide=function(){
  const g=gCur(),own=isOwn(g),c=g?gcfg(g):null;
  let h=`<div class="sh"><span class="gt">Серверы</span><button class="ib" title="Вступить по коду" data-a="gjoin">${IK('mail')}</button><button class="ib ok" title="Создать сервер" data-a="gnew">${IK('plus')}</button></div>`;
  h+=`<div class="gstrip">`+GS.map(s=>{const k=gcfg(s);return `<button class="gi ${s.id==curG?'on':''}" data-a="gsel" data-n="${s.id}" title="${esc(s.name)}"><span class="gic" style="background:${k.bn?`url('${k.bn}') center/cover`:(k.col||colOf(s.name))}">${k.bn?'':esc(s.icon||s.name[0].toUpperCase())}</span></button>`}).join('')+`<button class="gi add" data-a="gnew" title="Создать сервер"><span class="gic">${IK('plus')}</span></button></div><div class="sl">`;
  if(!g)h+='<div class="empty" style="padding:14px">Создайте сервер или вступите по коду приглашения</div>';
  else{
    h+=`<div class="gban" style="background:${gBg(c,g.name)}"><div class="gbs"><b>${esc(g.name)}</b><small>${g.members} уч.${c.desc?' · '+esc(c.desc):''}</small></div><button class="ib gg" title="Настройки сервера" data-a="gset" aria-label="Настройки сервера">${IK('sliders')}</button></div>`;
    const txt=g.chans.filter(x=>x.kind!='voice'),vc=g.chans.filter(x=>x.kind=='voice'&&!SVR.tmp[x.id]),tm=g.chans.filter(x=>x.kind=='voice'&&SVR.tmp[x.id]);
    const vit=x=>`<button class="it ${x.id==V.ch||(x.id==curC)?'on':''}" data-a="gch" data-n="${x.id}"><span class="nm">${VI.spk} ${esc(x.name)}${SVR.tmp[x.id]?` <i class="tmpb">комната</i>`:''}${x.vm&&x.vm.length?`<small>${x.vm.map(esc).join(', ')}</small>`:(SVR.tmp[x.id]?`<small>@${esc(SVR.tmp[x.id])}</small>`:'')}</span></button>`;
    h+=`<div class="cap">Текстовые${own?` <button class="ib" style="width:22px;height:22px" title="Новый текстовый канал" data-a="gchadd">＋</button>`:''}</div>`+
      (txt.map(x=>`<button class="it ${x.id==curC?'on':''}" data-a="gch" data-n="${x.id}"><span class="nm"># ${esc(x.name)}${x.topic?`<small>${esc(x.topic)}</small>`:''}</span></button>`).join('')||'<div class="empty" style="padding:6px 8px;font-size:12px">Каналов пока нет</div>');
    h+=`<div class="cap">Голосовые${own?` <button class="ib" style="width:22px;height:22px" title="Новый голосовой канал" data-a="gchaddv">${VI.spk}</button>`:''}</div>`+vc.map(vit).join('');
    if(c.hub)h+=`<button class="it hub" data-a="hubNew"><span class="nm">${IK('plus',16)} ${esc(c.hub)}<small>нажмите — создать свою комнату</small></span></button>`;
    h+=tm.map(vit).join('');
    h+=`<div class="cap">Сервер</div><button class="it" data-a="gmem"><span class="nm">Участники</span></button><button class="it" data-a="ginv"><span class="nm">Код: ${esc(g.inv)}<small>нажмите, чтобы скопировать</small></span></button><button class="it" data-a="gset"><span class="nm">Настройки сервера</span></button><button class="it" data-a="gleave"><span class="nm" style="color:var(--dn)">${own?'Удалить сервер':'Покинуть сервер'}</span></button>`;
  }
  return vBar()+h+'</div>'};

/* ---- комната по клику: создаёт любой участник, живёт пока в ней создатель ---- */
const tmpMine=id=>String(SVR.tmp[id]||'').toLowerCase()==nk();
{const _vl=vLeave;vLeave=async function(silent){const c=V.ch,mine=c&&tmpMine(c);await _vl(silent);
  if(mine){await rpc('sv_vtemp_close',{p_token:me.token,p_chan:c});await srvLoad()}}}
setInterval(async()=>{if(!me||!SRV&&!V.ch)return;
  if(V.ch&&tmpMine(V.ch))rpc('sv_vtemp_ping',{p_token:me.token,p_chan:V.ch});
  if(Object.keys(SVR.tmp).length&&!document.hidden){const r=await rpc('sv_vtemp_gc',{p_token:me.token});if(r&&r.status=='ok'&&r.removed>0)srvLoad()}},15000);
setInterval(()=>{if(me&&SRV&&!document.hidden)svCfgLoad().then(()=>{if(SRV)renderSide()})},20000);

/* ---- окно настроек сервера ---- */
const gsm=document.createElement('div');gsm.className='modal';gsm.id='gs';gsm.innerHTML='<div class="card gsc" id="gsBody"></div>';document.body.appendChild(gsm);
const gbf=document.createElement('input');gbf.type='file';gbf.accept='image/*';gbf.hidden=true;gbf.id='gbfile';document.body.appendChild(gbf);
let GST='over',GSD=null,GSM=null;
const gsTabs=g=>isOwn(g)?[['over','Обзор'],['chan','Каналы'],['mem','Участники'],['inv','Приглашения'],['dng','Опасная зона']]:[['mem','Участники'],['inv','Приглашения'],['dng','Выход']];
function gsOpen(tab){const g=gCur();if(!g)return;GSD=Object.assign({name:g.name,icon:g.icon||''},gcfg(g));GST=tab||gsTabs(g)[0][0];GSM=null;gsRender();$('gs').classList.add('show');if(GST=='mem')gsMem()}
async function gsMem(){const g=gCur();if(!g)return;const r=await rpc('sv_members',{p_token:me.token,p_guild:g.id});if(r&&r.status=='ok'){GSM=r.members;if(GST=='mem')gsRender()}else toast(chk(r)||'Не удалось загрузить участников')}
function gsRender(){
  const g=gCur(),b=$('gsBody');if(!g||!b)return;const own=isOwn(g),T=gsTabs(g);if(!T.some(t=>t[0]==GST))GST=T[0][0];
  const hd=`<div class="gsh" style="background:${gBg(GSD,GSD.name)}"><div class="gsa"><span class="gic" style="background:${GSD.bn?`url('${GSD.bn}') center/cover`:(GSD.col||colOf(GSD.name))}">${GSD.bn?'':esc(GSD.icon||(GSD.name||'?')[0].toUpperCase())}</span><div><b>${esc(GSD.name)}</b><small>${g.members} уч. · ${own?'вы владелец':g.role=='admin'?'вы админ':'вы участник'}</small></div></div><button class="ib" data-a="gsClose" aria-label="Закрыть">${IK('x')}</button></div>`;
  const tabs=`<div class="gst">${T.map(t=>`<button class="${GST==t[0]?'on':''}" data-a="gsTab" data-n="${t[0]}">${t[1]}</button>`).join('')}</div>`;
  let h='';
  if(GST=='over'){
    const cols=['#5865f2','#15803d','#e11d48','#f59e0b','#0ea5e9','#8b5cf6','#ec4899','#14b8a6'],cc=(GSD.col||'').toLowerCase();
    h=`<label class="lb">Название</label><input class="fi" id="gs_name" maxlength="30" value="${esc(GSD.name)}" autocomplete="off">
    <label class="lb">Значок-эмодзи</label><input class="fi" id="gs_icon" maxlength="4" value="${esc(GSD.icon)}" autocomplete="off">
    <label class="lb">Описание</label><input class="fi" id="gs_desc" maxlength="200" value="${esc(GSD.desc)}" placeholder="О чём этот сервер" autocomplete="off">
    <h4>Цвет сервера</h4><div class="acr">${cols.map(c=>`<button class="acd ${cc==c?'on':''}" data-a="gsCol" data-n="${c}" style="background:${c}" aria-label="Цвет ${c}"></button>`).join('')}<label class="acd cust ${GSD.col&&!cols.includes(cc)?'on':''}" title="Свой цвет">${IK('plus')}<input type="color" id="gs_col" value="${GSD.col||'#5865f2'}"></label><button class="btn g sm" data-a="gsCol" data-n="">Авто</button></div>
    <h4>Баннер</h4><div class="sw"><button class="btn g sm" data-a="gsBn">${IK('upload',14)} Загрузить баннер</button>${GSD.bn?'<button class="btn r sm" data-a="gsBnDel">Убрать</button>':''}</div>
    <div class="nt" style="margin-top:8px">Баннер и значок видны всем участникам. Картинка сжимается до ~480×160.</div>
    <div class="acts"><button class="btn" data-a="gsSave">Сохранить</button></div>`;
  }else if(GST=='chan'){
    const hub=GSD.hub;
    h=`<div class="nt">Создавать и удалять каналы может только владелец.</div><div class="acts" style="justify-content:flex-start;margin:0 0 6px"><button class="btn g sm" data-a="gchadd">＋ Текстовый</button><button class="btn g sm" data-a="gchaddv">＋ Голосовой</button></div>`
    +g.chans.map(c=>`<div class="sr"><div class="nm"><b>${c.kind=='voice'?VI.spk+' ':'# '}${esc(c.name)}${SVR.tmp[c.id]?' <i class="tmpb">комната</i>':''}</b>${c.topic?`<small>${esc(c.topic)}</small>`:''}</div><button class="ib" title="Переименовать" data-a="gchedit" data-n="${c.id}">${IK('pencil',16)}</button>${g.chans.length>1?`<button class="ib no" title="Удалить" data-a="gchdel2" data-n="${c.id}">${IK('trash',16)}</button>`:''}</div>`).join('')
    +`<h4>Комната по клику</h4><div class="nt">Голосовой канал-кнопка: нажав на него, любой участник (даже не админ) создаёт свою голосовую комнату. Она существует, пока в ней создатель; как только он выходит — комната исчезает.</div>
    <button class="it" data-a="gsHub"><span class="nm">Включить<small>${hub?'Включено — показывается всем участникам':'Выключено'}</small></span><span class="sw2 ${hub?'on':''}"></span></button>`
    +(hub?`<label class="lb">Название кнопки</label><input class="fi" id="gs_hub" maxlength="24" value="${esc(hub)}" autocomplete="off"><div class="acts"><button class="btn" data-a="gsHubSave">Сохранить название</button></div>`:'');
  }else if(GST=='mem'){
    const RN={owner:'владелец',admin:'админ',member:''};
    h=GSM?GSM.map(m=>`<div class="rq">${av(m.nick,1)}<span class="nm">${esc(dn(m.nick))} <small>${RN[m.role]||''}</small></span>${m.role!='owner'&&isAdm(g)&&m.nick.toLowerCase()!=nk()?`${own?`<button class="ib" title="${m.role=='admin'?'Снять админа':'Сделать админом'}" data-a="gsRole" data-n="${esc(m.nick)}|${m.role=='admin'?'member':'admin'}">★</button>`:''}<button class="ib no" title="Выгнать" data-a="gsKick" data-n="${esc(m.nick)}">✕</button>`:''}</div>`).join(''):'<div class="nt">Загрузка…</div>';
  }else if(GST=='inv'){
    h=`<div class="nt">Отправьте этот код другу — он вступит через «Вступить по коду».</div><code class="k" style="display:block;font-size:20px;text-align:center;padding:14px;letter-spacing:2px">${esc(g.inv)}</code><div class="acts"><button class="btn" data-a="ginv">Скопировать код</button></div>`;
  }else{
    h=own?`<div class="nt">Сервер будет удалён вместе со всеми каналами и сообщениями. Это нельзя отменить.</div><div class="acts"><button class="btn r" data-a="gleave">Удалить сервер</button></div>`:`<div class="acts"><button class="btn r" data-a="gleave">Покинуть сервер</button></div>`;
  }
  const keep=b.scrollTop;b.innerHTML=hd+tabs+`<div class="gsb">${h}</div>`;b.scrollTop=keep;
}
const gsClose=()=>$('gs').classList.remove('show');
gsm.addEventListener('click',e=>{if(e.target===gsm)gsClose()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&$('gs').classList.contains('show'))gsClose()});
addEventListener('input',e=>{const t=e.target;if(!GSD||!t.id||!t.id.startsWith('gs_'))return;
  if(t.id=='gs_name')GSD.name=t.value;else if(t.id=='gs_icon')GSD.icon=t.value;else if(t.id=='gs_desc')GSD.desc=t.value;
  else if(t.id=='gs_col'&&okHex(t.value)){GSD.col=t.value.toLowerCase();const h=document.querySelector('.gsh');if(h)h.style.background=gBg(GSD,GSD.name);document.querySelectorAll('.gsa .gic').forEach(x=>{if(!GSD.bn)x.style.background=GSD.col})}
  else if(t.id=='gs_hub')GSD.hub=t.value});
gbf.addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;resizeRect(f,480,160,u=>{GSD.bn=u;gsRender()})});

/* ---- действия ---- */
Object.assign(ACT,{
  gset:()=>gsOpen(),gsClose,gsTab:n=>{GST=n;gsRender();if(n=='mem')gsMem()},
  gsCol:n=>{GSD.col=n&&okHex(n)?n.toLowerCase():'';gsRender()},gsBn:()=>gbf.click(),gsBnDel:()=>{GSD.bn='';gsRender()},
  gsSave:async()=>{const g=gCur();if(!g||!isOwn(g))return;const nm=String(GSD.name||'').trim();if(nm.length<2)return toast('Название слишком короткое');
    if(nm!=g.name||(GSD.icon||'')!=(g.icon||'')){const e=chk(await rpc('sv_guild_edit',{p_token:me.token,p_guild:g.id,p_name:nm,p_icon:String(GSD.icon||'').trim()}));if(e)return toast(e)}
    const e2=await svCfgSave(g,{bn:GSD.bn,col:GSD.col,desc:String(GSD.desc||'').trim().slice(0,200)});if(e2)return toast(e2);
    toast('Сохранено');await srvLoad();GSD=Object.assign({name:gCur().name,icon:gCur().icon||''},gcfg(gCur()));gsRender()},
  gsHub:async()=>{const g=gCur();if(!g||!isOwn(g))return;const on=!GSD.hub,nm=on?(GSD.hub||'Создать комнату'):'';const e=await svCfgSave(g,{hub:nm});if(e)return toast(e);GSD.hub=nm;renderSide();gsRender()},
  gsHubSave:async()=>{const g=gCur();if(!g||!isOwn(g))return;const nm=String(GSD.hub||'').trim().slice(0,24)||'Создать комнату';const e=await svCfgSave(g,{hub:nm});if(e)return toast(e);GSD.hub=nm;toast('Сохранено');renderSide();gsRender()},
  gchedit:id=>{const c=vChan(+id);if(!c)return;formM('Переименовать канал',[{k:'n',l:'Название',m:24},{k:'t',l:'Описание',m:80}],'Сохранить',async v=>{
      const n=v.n.trim().replace(/\s+/g,'-');if(!n)return 'Введите название';const e=chk(await rpc('sv_chan_edit',{p_token:me.token,p_chan:+id,p_name:n,p_topic:v.t.trim()}));if(e)return e;await srvLoad()});
    $('f_n').value=c.name;$('f_t').value=c.topic||''},
  gchdel2:id=>{if(confirm('Удалить канал вместе с сообщениями?'))sv('sv_chan_del',{p_chan:+id})},
  gsRole:v=>{const[n,a]=v.split('|');sv('sv_member_set',{p_guild:curG,p_nick:n,p_action:a}).then(gsMem)},
  gsKick:n=>{if(confirm('Выгнать '+n+'?'))sv('sv_member_set',{p_guild:curG,p_nick:n,p_action:'kick'}).then(gsMem)},
  hubNew:()=>{const g=gCur();if(!g)return;formM('Своя голосовая комната',[{k:'n',l:'Название комнаты',m:24,p:'например: Катка'}],'Создать',async v=>{
      const n=v.n.trim().replace(/\s+/g,'-')||('комната-'+me.nick);const r=await rpc('sv_vtemp_create',{p_token:me.token,p_guild:g.id,p_name:n}),e=chk(r);if(e)return r&&r.status=='limit'?'У вас уже есть комната: сначала выйдите из неё':e;
      await srvLoad();if(r.id){curC=+r.id;setSide(false);renderAll();vJoin(+r.id)}},'Комната исчезнет, когда вы из неё выйдете. Любой участник сервера сможет в неё зайти.')},
  /* каналы теперь создаёт только владелец; исходные обработчики остаются, но защищены */
  gchadd:(()=>{const f=ACT.gchadd;return(...a)=>{if(!isOwn(gCur()))return toast('Каналы создаёт только владелец');return f(...a)}})(),
  gchaddv:(()=>{const f=ACT.gchaddv;return(...a)=>{if(!isOwn(gCur()))return toast('Каналы создаёт только владелец');return f(...a)}})(),
  gchdel:(()=>{const f=ACT.gchdel;return(...a)=>{if(!isOwn(gCur()))return toast('Каналы удаляет только владелец');return f(...a)}})(),
});
/* участники: меню у админов остаётся, но роли даёт только владелец (уже так) */
