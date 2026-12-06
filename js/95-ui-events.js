/* ============================================================ оформление */
const TH=[['light','Светлая','#f2f4f8','#ffffff','#15803d'],['sand','Песок','#f6f1e7','#fffdf8','#b45309'],['dark','Тёмная','#16181c','#1d1f23','#1bd96a'],['midnight','Полночь','#0b1020','#11172b','#5b8cff'],['forest','Лес','#0d1511','#121c17','#4ade80'],['rose','Роза','#17101a','#1f1624','#f472b6']],
 BG=['','linear-gradient(135deg,#667eea,#764ba2)','linear-gradient(135deg,#11998e,#38ef7d)','linear-gradient(135deg,#f093fb,#f5576c)','linear-gradient(135deg,#0f2027,#2c5364)','linear-gradient(135deg,#232526,#414345)','linear-gradient(135deg,#1e3c72,#2a5298)','linear-gradient(135deg,#ff9966,#ff5e62)'];
function onCol(h){const n=parseInt(h.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return (.299*r+.587*g+.114*b)>165?'#0b1410':'#fff'}
function applyTheme(){
  const r=document.documentElement;appear.theme?r.dataset.theme=appear.theme:delete r.dataset.theme;
  if(appear.acc){r.style.setProperty('--ac',appear.acc);r.style.setProperty('--acs',appear.acc+'26');r.style.setProperty('--on',onCol(appear.acc))}else['--ac','--acs','--on'].forEach(v=>r.style.removeProperty(v));
  r.classList.toggle('nomo',!SET.motion);typeof applyGlass=='function'&&applyGlass();
  document.body.style.fontSize={s:'13px',m:'14px',l:'16px'}[SET.font]||'14px';
  renderMsgs();
}
function paintPrev(){const b=appear.bg||'',css=b?(b.startsWith('lin')?b:`url("${b}")`):'',p=$('lkPrev'),c=$('bgCustom');if(p)p.style.backgroundImage=css;if(c)c.style.backgroundImage=css}
function apply(){applyTheme();if($('set').classList.contains('show')&&setPage=='look')renderSet()}

/* ============================================================ события */
const EM=['😊','😂','😍','🔥','👍','🎮','❤️','😎','🤔','😭','🙏','🎉','👀','💀','✨','🫡'];
$('emo').innerHTML=EM.map(e=>`<button data-a="em" data-n="${e}">${e}</button>`).join('');
const ACT={
  burger:()=>setSide(!$('side').classList.contains('open')),
  chats:()=>setSide(!$('side').classList.contains('open')),
  closeSide:()=>setSide(false),
  chat:n=>openChat(n),addf:(...a)=>addFriend(...a),acc:n=>respond(n,true),rej:n=>respond(n,false),
  call:(...a)=>startCall(...a),rmf:(...a)=>removeFriend(...a),send,
  emo:()=>$('emo').classList.toggle('show'),em:n=>{$('in').value+=n;$('emo').classList.remove('show');$('in').focus()},
  sec:(...a)=>openSec(...a),secClose:()=>$('sec').classList.remove('show'),
  cloudSet:n=>cloudSet(n=='1'),cloudDel,totpOn,totpOff,bkRegen,endS,endOthers,
  logout:()=>{if(confirm('Выйти из аккаунта на этом устройстве?'))logout()},
  fcancel:()=>$('frm').classList.remove('show'),langOpen:()=>langPick(true),
  amode:n=>{A.mode=n;A.step='pw';renderAuth()},aback:()=>{A.step='pw';renderAuth()},ago:(...a)=>authGo(...a),
  set:()=>openSet('home'),setClose:()=>$('set').classList.remove('show'),setHome:()=>{setPage='home';renderSet()},setP:()=>openSet('profile'),sp:n=>{setPage=n;renderSet()},
  theme:n=>{if(n&&!TH.some(t=>t[0]==n))return;appear.theme=n||null;saveAp();apply()},bg:n=>{appear.bg=okBg(n);saveAp();apply()},
  accReset:()=>{appear.acc='';saveAp();apply()},bgFile:()=>$('file').click(),
  cAccept:(...a)=>acceptCall(...a),cHang:()=>endCall('',true),cMute:(...a)=>muteToggle(...a),
  hprof:()=>{if(cur&&cur!=OFF)showProfile(cur)},
  cat:n=>{repCat=n;renderCats()},mail:id=>mailReport(id),toOff:()=>{$('set').classList.remove('show');openChat(OFF)},
  tgl:n=>{if(!Object.prototype.hasOwnProperty.call(SET,n)||typeof SET[n]!='boolean')return;SET[n]=!SET[n];if(n=='motion')applyTheme();if(n=='notif'&&SET.notif&&window.Notification&&Notification.permission=='default')Notification.requestPermission();saveSet();if(n=='remember'){saveAccs();saveSess()}renderSet()},
  font:n=>{const o=['s','m','l'],k=o.indexOf(n);if(k<0)return;SET.font=n;saveSet();applyTheme();const sg=document.querySelector('.seg[data-k="font"]');if(sg){sg.style.setProperty('--i',k);sg.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',j==k))}},
  pEmoji:n=>{PROFILE.emoji=n=='-'?'':n;profChanged(1)},pColor:n=>{PROFILE.color=n=='-'?'':n;profChanged(1)},
  pPhoto:()=>$('pfile').click(),pPhotoDel:()=>{PROFILE.photo='';profChanged(1)},
  swAcc:(...a)=>switchAcc(...a),addAcc:(...a)=>addAccount(...a),aCancel:()=>{A.adding=0;$('auth').classList.remove('show')},
  offClear:()=>{if(confirm('Очистить журнал YChat?')){offL=[];seedOff();renderAll()}},
  resetLook:()=>{appear={theme:null,acc:'',bg:''};SET.font='m';SET.motion=true;SET.glass=false;SET.gop=45;SET.gbl=22;saveAp();saveSet();apply();renderSet()},
  resetProf:()=>{if(confirm('Сбросить профиль?')){PROFILE=Object.assign({},PDEF);profChanged(1)}},
  egg:(...a)=>eggTap(...a),
  pv:n=>{const [k,v]=String(n).split(':');if(!Object.prototype.hasOwnProperty.call(PRIV,k))return;
    if(k=='dm'?!(v=='all'||v=='friends'):!(v=='all'||v=='friends'||v=='none'))return;
    PRIV[k]=v;savePriv();pushProfile();
    const sg=document.querySelector('.seg[data-k="'+k+'"]');
    if(sg){const o=sg.dataset.o.split(',');sg.style.setProperty('--i',o.indexOf(v));sg.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',o[j]==v))}
    const pp=$('pvPrev');if(pp)pp.innerHTML=privPrev()},
  unblk:async n=>{const e=chk(await rpc('ys_block',{p_token:me.token,p_nick:n,p_on:false}));if(e)return toast(e);BLK=BLK.filter(x=>x!=n);renderSet();renderSide()},
  dmNew:(...a)=>dmNew(...a),stAdd:(...a)=>stAdd(...a),stAcc:(...a)=>stAcc(...a),stBlk:(...a)=>stBlk(...a),stDel:(...a)=>stDel(...a),
  pvClose:()=>$('pv').classList.remove('show'),pvEdit:()=>{$('pv').classList.remove('show');if(cur&&friendOf(cur))friendProfile(cur)},
  cShare:(...a)=>toggleShare(...a),cMin:()=>{if(CALL){CALL.min=true;callUI()}},cMax:()=>{if(CALL){CALL.min=false;callUI()}},accSet:n=>{if(/^#[0-9a-f]{6}$/i.test(n)){appear.acc=n.toLowerCase();saveAp();apply()}},cAudio:()=>openSet('audio'),safeInfo:()=>toast('Сверьте эти эмодзи с собеседником голосом: если совпали — звонок не перехвачен, если нет — завершите его.'+(HAS_TURN?'':' TURN не настроен: ваш IP виден собеседнику.')),
  vfull:()=>{const v=$('rvid');if(document.fullscreenElement)document.exitFullscreen();else if(v.requestFullscreen)v.requestFullscreen().catch(()=>{})},
  micTest:()=>MT?stopMicTest(true):startMicTest(),spkTest,sndMsg:()=>playMsg(),sndRing:()=>ringPhrase('in'),
  devPerm:async()=>{const s=await mic();if(s){s.getTracks().forEach(t=>t.stop());DEV.t=0;loadDevices()}},
};
document.addEventListener('auxclick',e=>{if(e.target.closest&&e.target.closest('.m a'))e.preventDefault()});
document.addEventListener('click',e=>{
  const el=e.target;
  if(el.classList&&el.classList.contains('modal')&&(el.id=='sec'||el.id=='set'))el.classList.remove('show');
  const lk=el.closest&&el.closest('.m a');
  if(lk){e.preventDefault();openLink(lk.getAttribute('href'));return}
  if(me&&SET.notif&&window.Notification&&Notification.permission=='default')Notification.requestPermission();
  const t=e.target.closest('[data-a]');
  if(!$('emo').contains(e.target)&&!e.target.closest('[data-a=emo]'))$('emo').classList.remove('show');
  if(t&&Object.prototype.hasOwnProperty.call(ACT,t.dataset.a))ACT[t.dataset.a](t.dataset.n);
});
document.addEventListener('keydown',e=>{
  if(e.key=='Escape'){escKey();return}
  if(e.key!='Enter')return;
  if(e.target===$('in')){if(!e.isComposing)send()}
  else if($('auth').classList.contains('show')&&e.target.closest('#aBody'))authGo();
  else if($('frm').classList.contains('show')&&e.target.closest('#fb'))$('fo').click();
});
document.addEventListener('input',e=>{const t=e.target,id=t.id;
  if(id=='acc'){if(/^#[0-9a-f]{6}$/i.test(t.value)){appear.acc=t.value.toLowerCase();saveAp();applyTheme();const cu=t.closest('.acd');if(cu){cu.style.background=appear.acc;cu.classList.add('on');document.querySelectorAll('.acr .acd.on').forEach(x=>{if(x!==cu)x.classList.remove('on')})}}}
  else if(id=='p_name'||id=='p_bio'||id=='p_status'){PROFILE[id.slice(2)]=t.value;profChanged(0)}
});
$('pfile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;resizeImg(f,128,u=>{PROFILE.photo=u;profChanged(1)})});
$('file').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const b=okBg(r.result);if(!b)return toast('Нужна картинка PNG, JPEG, WebP или GIF');appear.bg=b;saveAp();apply()};if(f.size>2e6)return toast('Файл больше 2 МБ');r.readAsDataURL(f)});
addEventListener('beforeunload',()=>{if(CALL&&me){try{sig(CALL.peer,'hangup')}catch(e){}}});
if(window.visualViewport){
  const onVv=()=>{if(cur)$('msgs').scrollTop=1e9};
  visualViewport.addEventListener('resize',onVv);
}
let tx0=0,ty0=0;
document.addEventListener('touchstart',e=>{const t=e.touches[0];tx0=t.clientX;ty0=t.clientY},{passive:true});
document.addEventListener('touchend',e=>{
  if(window.innerWidth>700)return;
  const t=e.changedTouches[0],dx=t.clientX-tx0,dy=Math.abs(t.clientY-ty0);
  if(Math.abs(dx)<60||dy>50)return;
  if(dx>0&&tx0<36)setSide(true);
  else if(dx<0&&$('side').classList.contains('open'))setSide(false);
},{passive:true});
