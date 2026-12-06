'use strict';
/* v1.2: расширенная кастомизация профиля (баннер, цвет карточки, форма и рамка аватара, эффект имени)
   и интерфейса («Оформление → Свой дизайн»). Профильные расширения синхронизируются через ys_pfx_* (sql/ychat_v2_ext.sql);
   без них видны только вам. */
const GRADS={g1:['#667eea','#764ba2'],g2:['#11998e','#38ef7d'],g3:['#f093fb','#f5576c'],g4:['#0f2027','#2c5364'],g5:['#ff9966','#ff5e62'],g6:['#1e3c72','#2a5298'],g7:['#f2994a','#f2c94c'],g8:['#8e2de2','#4a00e0']};
const PFXD={bn:'',bg:'g1',ac:'',sh:'c',fr:'',fx:''};
let PFX=Object.assign({},PFXD),PFXR=Object.create(null),pfxT=null,pfxWarn=false,pfxMissing=false;
function cleanPfx(x){const o=Object.assign({},PFXD);if(!x||typeof x!='object')return o;
  if(okJpg(x.bn))o.bn=x.bn;
  if(typeof x.bg=='string'&&(GRADS[x.bg]||okHex(x.bg)))o.bg=x.bg;
  if(okHex(x.ac))o.ac=x.ac;
  if(['c','q','s'].includes(x.sh))o.sh=x.sh;
  if(['','glow','ring','neon'].includes(x.fr))o.fr=x.fr;
  if(['','grad','glow'].includes(x.fx))o.fx=x.fx;
  return o}
const pBg=v=>GRADS[v]?`linear-gradient(135deg,${GRADS[v][0]},${GRADS[v][1]})`:okHex(v)?`linear-gradient(135deg,${v},color-mix(in srgb,${v} 55%,#000))`:'var(--ac)';
{const _lp=loadProfile;loadProfile=function(){_lp();PFX=cleanPfx(lsj('ychat.pfx.'+nk(),{}));PFXR=Object.create(null)}}
const savePfx=()=>lss('ychat.pfx.'+nk(),PFX);
function pfxPush(){clearTimeout(pfxT);pfxT=setTimeout(async()=>{if(!me)return;const r=await rpc('ys_pfx_set',{p_token:me.token,p_data:PFX});
  if(r&&r.__missing){pfxMissing=true;if(!pfxWarn){pfxWarn=true;toast('Баннер и стиль пока видны только вам: на сервере нет ys_pfx_set')}}
  else if(r&&r.status=='rate'){pfxPush()}},900)}
async function pfxFetch(nicks){if(!me)return false;nicks=nicks.filter(n=>/^[a-z0-9_]{3,16}$/.test(n)&&n!=nk()).slice(0,60);if(!nicks.length||pfxMissing)return false;
  const r=await rpc('ys_pfx_get',{p_token:me.token,p_nicks:nicks});if(r&&r.__missing){pfxMissing=true;return false}
  if(!r||r.status!='ok')return false;let ch=false;
  for(const n of nicks){const o=cleanPfx((r.items||{})[n]),old=PFXR[n];if(!old||JSON.stringify(old)!=JSON.stringify(o)){PFXR[n]=o;ch=true}}
  return ch}
async function pfxTick(){if(!me||document.hidden)return;const s=new Set(friends.map(f=>f.nick.toLowerCase()));Object.keys(DM).forEach(k=>s.add(k));if(cur&&cur!=OFF)s.add(cur.toLowerCase());
  if(await pfxFetch([...s])){renderSide();renderHead();renderMsgs()}}
setInterval(pfxTick,30000);setTimeout(pfxTick,3500);
{const _sp=syncProfile;syncProfile=async function(){await _sp();if(!me)return;
  if(!localStorage.getItem('ychat.pfx.'+nk())&&!pfxMissing){const r=await rpc('ys_pfx_get',{p_token:me.token,p_nicks:[nk()]});
    if(r&&r.status=='ok'&&(r.items||{})[nk()]){PFX=cleanPfx(r.items[nk()]);savePfx();renderAll()}}}}

/* форма и рамка аватара */
{const _avx=avx;avx=function(n,p,s,st){const h=_avx(n,p,s,st);if(p&&p.anon)return h;const low=String(n).toLowerCase(),x=(me&&low==nk())?PFX:PFXR[low];if(!x)return h;
  const c=(x.sh!='c'?' sh-'+x.sh:'')+(x.fr?' fr-'+x.fr:'');return c?h.replace('class="av ','class="av'+c+' '):h}}

/* карточка профиля */
function pcard(n,o){const x=o.x||PFXD,k=n.toLowerCase(),big=av(n);
  return `<div class="pcz" style="--pa:${x.ac||'var(--ac)'}"><div class="pbn" style="background:${x.bn?`url('${x.bn}') center/cover`:pBg(x.bg)}"></div><div class="pav">${big}</div>
  <div class="pbd"><b class="pnm fx-${x.fx||'n'}">${esc(o.name)}</b><div class="psb">@${esc(n)}${o.sub?' · '+esc(o.sub):''}</div>${o.status?`<div class="tag on" style="margin-top:6px">● ${esc(o.status)}</div>`:''}${o.bio?`<div class="pbio">${esc(o.bio)}</div>`:''}${o.extra||''}</div></div>`}
showProfile=function(n){
  if(!n||n==OFF)return;
  const k=n.toLowerCase(),q=PR[k]||{},c=CT[k]||{},f=friendOf(n),nm=(c.name||'').trim()||q.name||(q.anon?'Аноним':n);
  const x=k==nk()?PFX:q.anon?PFXD:PFXR[k];
  $('pvBody').innerHTML=pcard(n,{name:nm,sub:f?stText(f):'не в друзьях',status:q.status,bio:q.bio,x,extra:q.anon?`<div class="nt" style="margin-top:6px">🕶 Профиль скрыт: человек ограничил, кто его видит.</div>`:''})
    +`<div class="acts" style="justify-content:center">${f?'<button class="btn g" data-a="pvEdit">'+IK('pencil',14)+' Имя для себя</button>':''}<button class="btn" data-a="pvClose">Закрыть</button></div>`;
  $('pvBody').dataset.k=k;$('pv').classList.add('show');
  if(!x&&!q.anon)pfxFetch([k]).then(ch=>{if(ch&&$('pv').classList.contains('show')&&$('pvBody').dataset.k==k)showProfile(n)});
};

/* ---- интерфейс: профиль ---- */
const bnf=document.createElement('input');bnf.type='file';bnf.accept='image/*';bnf.hidden=true;document.body.appendChild(bnf);
bnf.addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;resizeRect(f,480,160,u=>{PFX.bn=u;pfxChanged(1)})});
function pfxChanged(re){PFX=cleanPfx(PFX);savePfx();pfxPush();if(re)renderSet();renderSide();renderMsgs()}
function pfxUI(){
  const nm=(PROFILE.name||'').trim()||me.nick,gk=Object.keys(GRADS),acs=['#5865f2','#15803d','#e11d48','#f59e0b','#0ea5e9','#8b5cf6','#ec4899','#14b8a6'],
    seg=(key,opts)=>`<div class="sw">${opts.map(o=>`<button class="chip2 ${PFX[key]==o[0]?'on':''}" data-a="pfx" data-n="${key}:${o[0]}">${o[1]}</button>`).join('')}</div>`;
  return `<h4>Карточка профиля</h4><div id="pcPrev">${pcard(me.nick,{name:nm,sub:'так вас видят',status:PROFILE.status,bio:PROFILE.bio,x:PFX})}</div>
  <h4>Баннер</h4><div class="sw"><button class="btn g sm" data-a="pfxBn">${IK('upload',14)} Загрузить баннер</button>${PFX.bn?'<button class="btn r sm" data-a="pfxBnDel">Убрать</button>':''}</div>
  <label class="lb">Или градиент / цвет фона</label><div class="acr">${gk.map(g=>`<button class="acd ${!PFX.bn&&PFX.bg==g?'on':''}" data-a="pfx" data-n="bg:${g}" style="background:${pBg(g)}" aria-label="Градиент"></button>`).join('')}<label class="acd cust ${okHex(PFX.bg)?'on':''}" title="Свой цвет">${IK('plus')}<input type="color" id="pf_bg" value="${okHex(PFX.bg)?PFX.bg:'#5865f2'}"></label></div>
  <h4>Цвет карточки</h4><div class="acr">${acs.map(c=>`<button class="acd ${(PFX.ac||'').toLowerCase()==c?'on':''}" data-a="pfx" data-n="ac:${c}" style="background:${c}" aria-label="Цвет"></button>`).join('')}<label class="acd cust ${PFX.ac&&!acs.includes(PFX.ac.toLowerCase())?'on':''}" title="Свой цвет">${IK('plus')}<input type="color" id="pf_ac" value="${PFX.ac||'#5865f2'}"></label><button class="btn g sm" data-a="pfx" data-n="ac:">Как в теме</button></div>
  <h4>Форма аватара</h4>${seg('sh',[['c','Круг'],['q','Скруглённый'],['s','Квадрат']])}
  <h4>Рамка аватара</h4>${seg('fr',[['','Нет'],['ring','Кольцо'],['glow','Свечение'],['neon','Неон']])}
  <h4>Эффект имени</h4>${seg('fx',[['','Обычный'],['grad','Градиент'],['glow','Свечение']])}
  <div class="acts" style="justify-content:flex-start"><button class="btn g sm" data-a="pfxReset">Сбросить стиль</button></div>`}
Object.assign(ACT,{
  pfx:v=>{const i=String(v).indexOf(':'),k=v.slice(0,i),val=v.slice(i+1);if(!(k in PFXD))return;PFX[k]=val;if(k=='bg')PFX.bn='';pfxChanged(1)},
  pfxBn:()=>bnf.click(),pfxBnDel:()=>{PFX.bn='';pfxChanged(1)},pfxReset:()=>{PFX=Object.assign({},PFXD);pfxChanged(1)}});

/* ---- свой дизайн интерфейса ---- */
const DZD={bg:'',s1:'',tx:'',rad:20,ff:'',bub:false,den:'n'};
let DZ=Object.assign({},DZD,lsj('ychat.dz',{})||{});
const FFS={'':'Системный',round:'Округлый',serif:'С засечками',mono:'Моно'},FFV={round:'ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'ui-monospace,"SF Mono",Consolas,monospace'};
function cleanDz(){const o=Object.assign({},DZD);if(okHex(DZ.bg))o.bg=DZ.bg;if(okHex(DZ.s1))o.s1=DZ.s1;if(okHex(DZ.tx))o.tx=DZ.tx;o.rad=Math.max(0,Math.min(34,+DZ.rad||0));if(DZ.rad===0)o.rad=0;
  if(FFS[DZ.ff]!=null)o.ff=DZ.ff;o.bub=!!DZ.bub;if(['c','n','l'].includes(DZ.den))o.den=DZ.den;DZ=o}
function applyDz(){cleanDz();const r=document.documentElement,s=r.style,set=(k,v)=>v?s.setProperty(k,v):s.removeProperty(k);
  set('--bg',DZ.bg);set('--s1',DZ.s1);set('--tx',DZ.tx);
  if(DZ.s1){s.setProperty('--s2','color-mix(in srgb,var(--s1) 90%,var(--tx))');s.setProperty('--s3','color-mix(in srgb,var(--s1) 80%,var(--tx))');s.setProperty('--bd','color-mix(in srgb,var(--s1) 76%,var(--tx))')}else['--s2','--s3','--bd'].forEach(k=>s.removeProperty(k));
  if(DZ.tx)s.setProperty('--mu','color-mix(in srgb,var(--tx) 62%,var(--s1))');else s.removeProperty('--mu');
  s.setProperty('--rad',DZ.rad+'px');document.body.style.fontFamily=FFV[DZ.ff]||'';
  r.classList.toggle('bub',DZ.bub);r.classList.toggle('den-c',DZ.den=='c');r.classList.toggle('den-l',DZ.den=='l')}
const saveDz=()=>lss('ychat.dz',DZ);
{const _at=applyTheme;applyTheme=function(){_at();applyDz()}}
function dzUI(){
  const cl=(k,t,def)=>`<div class="rng"><span>${t}</span><input type="color" id="dz_${k}" value="${DZ[k]||def}" style="width:44px;height:30px;padding:0;border:0;background:none"><button class="btn g sm" data-a="dzClr" data-n="${k}">Авто</button></div>`;
  return `<h4>Свой дизайн</h4><div class="nt">Меняйте цвета, скругления, шрифт и вид сообщений — интерфейс можно превратить во что угодно.</div>`
  +cl('bg','Фон приложения','#16181c')+cl('s1','Панели и окна','#1d1f23')+cl('tx','Цвет текста','#ecf0f4')
  +`<div class="rng"><span>Скругление</span><input type="range" id="dz_rad" min="0" max="34" value="${DZ.rad}"><b>${DZ.rad}px</b></div>`
  +`<label class="lb">Шрифт</label><div class="sw">${Object.keys(FFS).map(k=>`<button class="chip2 ${DZ.ff==k?'on':''}" data-a="dz" data-n="ff:${k}" style="${FFV[k]?'font-family:'+FFV[k]:''}">${FFS[k]}</button>`).join('')}</div>`
  +`<label class="lb">Плотность сообщений</label><div class="sw">${[['c','Компактно'],['n','Обычно'],['l','Просторно']].map(o=>`<button class="chip2 ${DZ.den==o[0]?'on':''}" data-a="dz" data-n="den:${o[0]}">${o[1]}</button>`).join('')}</div>`
  +`<button class="it" data-a="dz" data-n="bub:${DZ.bub?'':'1'}"><span class="nm">Сообщения-«пузырьки»<small>Каждое сообщение в отдельной подложке</small></span><span class="sw2 ${DZ.bub?'on':''}"></span></button>`}
addEventListener('input',e=>{const t=e.target,id=t.id||'';
  if(id=='pf_bg'&&okHex(t.value)){PFX.bg=t.value.toLowerCase();PFX.bn='';PFX=cleanPfx(PFX);savePfx();pfxPush();const p=$('pcPrev');if(p)p.querySelector('.pbn').style.background=pBg(PFX.bg);renderSide()}
  else if(id=='pf_ac'&&okHex(t.value)){PFX.ac=t.value.toLowerCase();savePfx();pfxPush();const p=$('pcPrev');if(p)p.querySelector('.pcz').style.setProperty('--pa',PFX.ac)}
  else if(id.startsWith('dz_')){const k=id.slice(3);if(k=='rad'){DZ.rad=+t.value;const b=t.nextElementSibling;if(b)b.textContent=DZ.rad+'px'}else if(okHex(t.value))DZ[k]=t.value.toLowerCase();else return;saveDz();applyDz()}});
Object.assign(ACT,{
  dz:v=>{const i=String(v).indexOf(':'),k=v.slice(0,i),val=v.slice(i+1);if(!(k in DZD))return;DZ[k]=k=='bub'?!!val:val;saveDz();applyDz();renderSet()},
  dzClr:k=>{if(!(k in DZD))return;DZ[k]='';saveDz();applyDz();renderSet()},
  resetLook:(()=>{const f=ACT.resetLook;return()=>{DZ=Object.assign({},DZD);saveDz();f();applyDz()}})()});
