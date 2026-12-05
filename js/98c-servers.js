'use strict';
/* v1.0: серверы и каналы (нужен sql/ychat_v1_servers.sql). Сообщения каналов видны серверу (без шифрования). */
let SRV=false,GS=[],curG=0,curC=0;const GMS=Object.create(null);
Object.assign(ST,{denied:'Недостаточно прав',limit:'Достигнут лимит'});
const gCur=()=>GS.find(g=>g.id==curG),cCur=()=>{const g=gCur();return g&&g.chans.find(c=>c.id==curC)};
const isAdm=g=>g&&g.role!='member';
async function srvLoad(){const r=await rpc('sv_list',{p_token:me.token});if(bad(r)||r.status!='ok')return chk(r)&&toast(chk(r));
  GS=r.guilds||[];if(!gCur()){curG=GS[0]?GS[0].id:0;curC=0}if(!cCur()){const g=gCur();curC=g&&g.chans[0]?g.chans[0].id:0}
  renderAll();if(curC)await chanFetch()}
async function chanFetch(){const L=GMS[curC]||(GMS[curC]=[]),c=curC,r=await rpc('sv_fetch',{p_token:me.token,p_chan:c,p_after:L.length?L[L.length-1].id:0});
  if(bad(r)||r.status!='ok')return;let n=0;for(const m of r.messages)if(!L.some(x=>x.id==m.id)){L.push(m);n++}
  if(n&&SRV&&c==curC)renderMsgs()}
let sBusy=false;async function srvTick(){if(sBusy||!curC)return;sBusy=true;try{await chanFetch()}finally{sBusy=false}}
function srvSide(){const g=gCur();
  let h=`<div class="sh"><span class="gt">Серверы</span><button class="ib" title="Вступить по коду" data-a="gjoin">${IK('mail')}</button><button class="ib ok" title="Создать сервер" data-a="gnew">${IK('plus')}</button></div><div class="sl">`;
  h+=GS.map(s=>`<button class="it ${s.id==curG?'on':''}" data-a="gsel" data-n="${s.id}"><div class="av s" style="background:${colOf(s.name)}">${esc(s.icon||s.name[0].toUpperCase())}</div><span class="nm">${esc(s.name)}<small>${s.members} уч.</small></span></button>`).join('')||'<div class="empty" style="padding:14px">Создайте сервер или вступите по коду приглашения</div>';
  if(g){h+=`<div class="cap">Каналы${isAdm(g)?` <button class="ib" style="width:22px;height:22px" title="Текстовый канал" data-a="gchadd">＋</button><button class="ib" style="width:22px;height:22px" title="Голосовой канал" data-a="gchaddv">${VI.spk}</button>`:''}</div>`+
    g.chans.map(c=>`<div style="display:flex"><button class="it ${(c.id==curC&&c.kind!='voice')||c.id==V.ch?'on':''}" data-a="gch" data-n="${c.id}"><span class="nm">${c.kind=='voice'?VI.spk+' ':'# '}${esc(c.name)}${c.kind=='voice'&&c.vm&&c.vm.length?`<small>${c.vm.map(esc).join(', ')}</small>`:''}</span></button>${isAdm(g)&&g.chans.length>1?`<button class="ib no" title="Удалить канал" data-a="gchdel" data-n="${c.id}">✕</button>`:''}</div>`).join('')+
    `<div class="cap">Сервер</div><button class="it" data-a="gmem"><span class="nm">Участники</span></button><button class="it" data-a="ginv"><span class="nm">Код: ${esc(g.inv)}<small>нажмите, чтобы скопировать</small></span></button><button class="it" data-a="gleave"><span class="nm" style="color:var(--dn)">${g.role=='owner'?'Удалить сервер':'Покинуть сервер'}</span></button>`}
  return vBar()+h+'</div>'}
function srvHead(){const g=gCur(),c=cCur();$('title').innerHTML=c?`${c.kind=='voice'?VI.spk+' ':'# '}${esc(c.name)}<small>${esc(g.name)}${c.topic?' · '+esc(c.topic):''}</small>`:'Серверы';
  $('callBtn').style.display=$('rmBtn').style.display='none';$('inp').style.display=c&&c.kind!='voice'?'':'none';$('cats').style.display='none';$('in').placeholder=c?'Написать в #'+c.name:'';renderBan(null)}
function renderChan(box,force,near){const c=cCur(),L=GMS[curC]||[];
  if(c&&c.kind=='voice'){setH(box,vRoom(c));return}
  if(!c){setH(box,'<div class="empty">Выберите канал слева<br>Сообщения серверов не шифруются в браузере: их видит сервер.</div>');return}
  const g=gCur();let p='',pt=0;
  setH(box,L.map(m=>{const gr=p==m.nick&&m.at-pt<300;p=m.nick;pt=m.at;const b=`<p>${linkify(m.body)}</p>`,
    ac=(m.nick.toLowerCase()==nk()||isAdm(g))?`<span class="mac"><button data-a="gmdel" data-n="${m.id}" title="Удалить">🗑</button></span>`:'';
    return gr?`<div class="m"><div class="cont">${b}</div>${ac}</div>`:`<div class="m">${av(m.nick)}<div><b style="color:${colOf(m.nick)}">${esc(dn(m.nick))}</b><span class="t">${fmtT(m.at)}</span>${b}</div>${ac}</div>`}).join('')||'<div class="empty">В канале пока тихо. Напишите первое сообщение!</div>');
  if(force||near)box.scrollTop=1e9}
async function sendChan(){const v=$('in').value.trim();if(!v||!curC)return;$('in').value='';
  const e=chk(await rpc('sv_send',{p_token:me.token,p_chan:curC,p_body:v}));if(e){$('in').value=v;return toast(e)}await chanFetch();renderMsgs(true)}
const sv=async(fn,b,keep)=>{const e=chk(await rpc(fn,Object.assign({p_token:me.token},b)));if(e){toast(e);return e}await srvLoad();return ''};
const _oc=ACT.chats;
Object.assign(ACT,{
  chats:()=>{if(SRV){SRV=false;$('srvBtn').classList.remove('on');renderAll();return}_oc()},
  srv:async()=>{SRV=true;$('srvBtn').classList.add('on');document.querySelectorAll('.rail .rb').forEach(b=>{if(b.dataset.a=='chats')b.classList.remove('on')});setSide(true);renderAll();await srvLoad()},
  gsel:id=>{curG=+id;const g=gCur();curC=g&&g.chans[0]?g.chans[0].id:0;renderAll();if(curC)chanFetch()},
  gch:id=>{curC=+id;setSide(false);renderAll();chanFetch()},
  gnew:()=>formM('Новый сервер',[{k:'n',l:'Название',m:30},{k:'i',l:'Значок-эмодзи (необязательно)',m:4}],'Создать',async v=>{const r=await rpc('sv_create',{p_token:me.token,p_name:v.n,p_icon:v.i});const e=chk(r);if(e)return e;curG=r.id;curC=0;await srvLoad()}),
  gjoin:()=>formM('Вступить на сервер',[{k:'c',l:'Код приглашения',m:12}],'Вступить',async v=>{const r=await rpc('sv_join',{p_token:me.token,p_code:v.c});const e=chk(r);if(e)return r.status=='not_found'?'Код не найден':e;curG=r.id;curC=0;await srvLoad()}),
  gchadd:()=>formM('Новый канал',[{k:'n',l:'Название (без пробелов)',m:24},{k:'t',l:'Описание',m:80}],'Создать',async v=>await sv('sv_chan_add',{p_guild:curG,p_name:v.n.trim().replace(/\s+/g,'-'),p_topic:v.t})),
  gchdel:id=>{if(confirm('Удалить канал вместе с сообщениями?'))sv('sv_chan_del',{p_chan:+id})},
  gmdel:id=>{sv('sv_msg_del',{p_msg:+id})},
  ginv:()=>{const g=gCur();if(g&&navigator.clipboard)navigator.clipboard.writeText(g.inv).then(()=>toast('Код скопирован'),()=>toast(g.inv))},
  gleave:()=>{const g=gCur();if(g&&confirm((g.role=='owner'?'Удалить сервер «':'Покинуть «')+g.name+'»?'))sv('sv_leave',{p_guild:g.id,p_delete:g.role=='owner'})},
  gmem:async()=>{const g=gCur();if(!g)return;const r=await rpc('sv_members',{p_token:me.token,p_guild:g.id});if(r.status!='ok')return toast(chk(r));
    const RN={owner:'владелец',admin:'админ',member:''};
    $('pvBody').innerHTML=`<h3>Участники — ${r.members.length}</h3>`+r.members.map(m=>`<div class="rq">${av(m.nick,1)}<span class="nm">${esc(dn(m.nick))} <small>${RN[m.role]}</small></span>${m.role!='owner'&&isAdm(g)&&m.nick.toLowerCase()!=nk()?`${g.role=='owner'?`<button class="ib" title="${m.role=='admin'?'Снять админа':'Сделать админом'}" data-a="gmrole" data-n="${esc(m.nick)}|${m.role=='admin'?'member':'admin'}">★</button>`:''}<button class="ib no" title="Выгнать" data-a="gmkick" data-n="${esc(m.nick)}">✕</button>`:''}</div>`).join('');$('pv').classList.add('show')},
  gmrole:v=>{const[n,a]=v.split('|');sv('sv_member_set',{p_guild:curG,p_nick:n,p_action:a}).then(()=>$('pv').classList.remove('show'))},
  gmkick:n=>{if(confirm('Выгнать '+n+'?'))sv('sv_member_set',{p_guild:curG,p_nick:n,p_action:'kick'}).then(()=>$('pv').classList.remove('show'))}});
