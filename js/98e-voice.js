'use strict';
/* v1.0: голосовые каналы (mesh WebRTC до 8 человек; нужен sql/ychat_v1_voice.sql) и TURN для скрытия IP */
Object.assign(ST,{full:'Канал заполнен (максимум 8)',gone:'Вы вышли из канала'});
const VS=d=>`<svg class="vi" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const VI={mic:VS('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),micOff:VS('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M3 3l18 18"/>'),
 spk:VS('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),leave:VS('<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>'),lock:VS('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')};
const V={ch:0,stream:null,peers:{},after:0,timer:0,muted:false,busy:false,n:0};
const vChan=id=>{for(const g of GS){const c=g.chans.find(x=>x.id==id);if(c)return c}};
const vSend=(to,kind,body)=>rpc('sv_vsend',{p_token:me.token,p_chan:V.ch,p_to:to,p_kind:kind,p_body:body});
function vPeer(n){let p=V.peers[n];if(p)return p;
  const pc=new RTCPeerConnection({iceServers:ICE,iceTransportPolicy:(RELAY_ONLY&&HAS_TURN)?'relay':'all'}),a=new Audio();a.autoplay=true;a.volume=SET.vol;
  p=V.peers[n]={pc,a,q:[],rd:false};V.stream.getTracks().forEach(t=>pc.addTrack(t,V.stream));
  pc.ontrack=e=>{a.srcObject=e.streams[0];a.play().catch(()=>{});p.an=vAn(e.streams[0])};
  pc.onicecandidate=e=>{if(e.candidate&&(!SET.hideip||/ typ relay/.test(e.candidate.candidate)))vSend(n,'ice',JSON.stringify(e.candidate))};return p}
function vDrop(n){const p=V.peers[n];if(!p)return;try{p.pc.close()}catch(e){}p.a.srcObject=null;delete V.peers[n]}
async function vOffer(n){const p=vPeer(n),o=await p.pc.createOffer();await p.pc.setLocalDescription(o);vSend(n,'offer',JSON.stringify(p.pc.localDescription))}
async function vSig(s){if(s.kind=='offer')vDrop(s.from);const p=vPeer(s.from),flush=async()=>{p.rd=true;for(const c of p.q.splice(0))await p.pc.addIceCandidate(c)};
  try{if(s.kind=='offer'){await p.pc.setRemoteDescription(JSON.parse(s.body));await flush();const a=await p.pc.createAnswer();await p.pc.setLocalDescription(a);vSend(s.from,'answer',JSON.stringify(p.pc.localDescription))}
  else if(s.kind=='answer'){await p.pc.setRemoteDescription(JSON.parse(s.body));await flush()}
  else if(s.kind=='ice'){const c=JSON.parse(s.body);p.rd?await p.pc.addIceCandidate(c):p.q.push(c)}}catch(e){}}
const vBlock=()=>{if(SET.hideip&&!HAS_TURN){toast('Скрытие IP включено, но TURN-сервер не подключён (Настройки → Оформление)');return true}return false};
async function vJoin(id){if(V.busy||vBlock())return;V.busy=true;try{if(V.ch)await vLeave();
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return toast('Микрофон недоступен (нужен https)');
  try{V.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:SET.ec,noiseSuppression:SET.ns,autoGainControl:SET.agc,deviceId:SET.mic?{ideal:SET.mic}:undefined}})}catch(e){return toast('Нет доступа к микрофону')}
  const r=await rpc('sv_vjoin',{p_token:me.token,p_chan:id}),e=chk(r);if(e){V.stream.getTracks().forEach(t=>t.stop());V.stream=null;return toast(e)}
  V.ch=id;V.after=r.last;V.muted=false;V.n=r.members.length;V.prev=r.members.slice();V.me=vAn(V.stream);vBeep(1);r.members.forEach(vOffer);V.timer=setInterval(vTick,1000);await srvLoad()}finally{V.busy=false}}
let vt=false;async function vTick(){if(vt||!V.ch)return;vt=true;try{const r=await rpc('sv_vpoll',{p_token:me.token,p_chan:V.ch,p_after:V.after});
  if(bad(r))return;if(r.status=='gone'){toast('Вы вышли из канала');vLeave(1);return}if(r.status!='ok')return;
  V.after=r.last;vDiff(r.members);for(const s of r.sigs)await vSig(s);for(const n of Object.keys(V.peers))if(!r.members.includes(n))vDrop(n);
  if(V.n!=r.members.length){V.n=r.members.length;vPaint()}}finally{vt=false}}
async function vLeave(silent){if(V.ch)vBeep(0);clearInterval(V.timer);const c=V.ch;V.ch=0;V.n=0;Object.keys(V.peers).forEach(vDrop);
  if(V.stream){V.stream.getTracks().forEach(t=>t.stop());V.stream=null}if(c&&!silent)await rpc('sv_vleave',{p_token:me.token,p_chan:c});V.me=null;V.prev=[];const cc=cCur();if(cc&&cc.kind=='voice'){const g=gCur(),t=g&&g.chans.find(x=>x.kind!='voice');curC=t?t.id:0}if(me)srvLoad()}
function vBar(){const c=V.ch&&vChan(V.ch);if(!c)return'';
  return `<div class="vbar"><span class="vdot"></span><button class="nm vgo" data-a="vgo"><b>${VI.spk} ${esc(c.name)}</b><small>${V.n+1} уч. · ${HAS_TURN?VI.lock+' IP скрыт':'IP виден'}</small></button><button class="ib" title="Микрофон" data-a="vmute">${V.muted?VI.micOff:VI.mic}</button><button class="ib no" title="Выйти" data-a="vleave">${VI.leave}</button></div>`}
function turnUI(tg){return `<h4>Звонки: скрытие IP</h4>${tg('hideip','Скрывать IP','Не звонить, пока не подключён TURN-сервер')}<div class="rng" style="flex-wrap:wrap"><span style="min-width:0;flex:1">${HAS_TURN?VI.lock+' Звонки идут только через ваш TURN-сервер, IP собеседнику не виден.':'IP виден собеседнику. Подключите TURN-сервер, чтобы скрыть его. Голос в WebRTC шифруется всегда.'}</span><button class="btn g sm" data-a="turnCfg">TURN</button>${HAS_TURN&&localStorage.getItem('ychat.turn')?'<button class="btn g sm" data-a="turnOff">Убрать</button>':''}</div>`}
const vPaint=()=>{renderSide();if(SRV&&curC==V.ch)renderMsgs()};
function vAn(st){try{vAC=vAC||new (window.AudioContext||window.webkitAudioContext)();const a=vAC.createAnalyser();a.fftSize=256;vAC.createMediaStreamSource(st).connect(a);return a}catch(e){return null}}
function vLvl(a){if(!a)return 0;const d=new Uint8Array(a.fftSize);a.getByteTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x-128));return m}
setInterval(()=>{if(!V.ch)return;const on=(n,a)=>{const t=document.querySelector(`.vt[data-vn="${CSS.escape(n.toLowerCase())}"]`);if(t)t.classList.toggle('sp',!(a===V.me&&V.muted)&&vLvl(a)>14)};
  on(nk(),V.me);for(const n in V.peers)on(n,V.peers[n].an)},180);
function vRoom(c){const mem=[nk()].concat((V.ch==c.id?V.prev:c.vm||[]).map(x=>x.toLowerCase()).filter(x=>x!=nk())),inn=V.ch==c.id;
  return `<div class="vroom"><div class="vgrid">${mem.map(n=>`<div class="vt" data-vn="${esc(n)}">${av(n)}<b>${esc(dn(n==nk()?me.nick:n))}${n==nk()&&V.muted?' '+VI.micOff:''}</b></div>`).join('')}</div>`+
  (inn?`<div class="vctl"><button class="vcb ${V.muted?'off':''}" data-a="vmute" title="${V.muted?'Включить микрофон':'Выключить микрофон'}">${V.muted?VI.micOff:VI.mic}</button><button class="vcb end" data-a="vleave" title="Выйти из канала">${VI.leave}</button></div>`:
  `<div class="vctl"><button class="btn" data-a="vjoin" data-n="${c.id}">Присоединиться</button></div>`)+'</div>'}
const _gch=ACT.gch,_call=ACT.call,_acc=ACT.cAccept;
Object.assign(ACT,{
  call:(...a)=>vBlock()||_call(...a),cAccept:(...a)=>vBlock()||_acc(...a),
  gch:id=>{const c=vChan(+id);if(c&&c.kind=='voice'){curC=+id;setSide(false);renderAll();if(V.ch!=+id)vJoin(+id)}else _gch(id)},
  vgo:()=>{if(V.ch){curC=V.ch;setSide(false);renderAll()}},vjoin:id=>vJoin(+id),
  gchaddv:()=>formM('Голосовой канал',[{k:'n',l:'Название (без пробелов)',m:24}],'Создать',async v=>await sv('sv_chan_add',{p_guild:curG,p_name:v.n.trim().replace(/\s+/g,'-'),p_topic:'',p_kind:'voice'})),
  vmute:()=>{V.muted=!V.muted;if(V.stream)V.stream.getAudioTracks().forEach(t=>t.enabled=!V.muted);vPaint()},
  vleave:()=>vLeave(),
  turnCfg:()=>formM('TURN-сервер',[{k:'u',l:'Адрес: turn:host:3478 или turns:host:443',m:200},{k:'n',l:'Логин',m:100},{k:'c',l:'Пароль',m:200}],'Сохранить',v=>{if(!/^turns?:[^\s]+$/i.test((v.u||'').trim()))return 'Адрес должен начинаться с turn: или turns:';
    try{localStorage.setItem('ychat.turn',JSON.stringify({u:v.u.trim(),n:v.n||'',c:v.c||''}))}catch(e){return 'Не удалось сохранить'}location.reload()}),
  turnOff:()=>{try{localStorage.removeItem('ychat.turn')}catch(e){}location.reload()}});

/* ---- уведомления голосовых каналов: короткий звук + тост + системное уведомление ---- */
let vAC=null;function vBeep(up){if(!SET.sound)return;try{vAC=vAC||new (window.AudioContext||window.webkitAudioContext)();const o=vAC.createOscillator(),g=vAC.createGain(),t=vAC.currentTime;
  o.type='sine';o.frequency.setValueAtTime(up?520:640,t);o.frequency.exponentialRampToValueAtTime(up?780:420,t+.12);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(vAC.destination);o.start(t);o.stop(t+.2)}catch(e){}}
const vNote=(txt,up)=>{vBeep(up);toast(txt);if(document.hidden&&typeof pushNote=='function')pushNote('YChat',txt,true)};
function vDiff(m){const p=V.prev||[];m.filter(n=>!p.includes(n)).forEach(n=>vNote(dn(n)+' вошёл в канал',1));p.filter(n=>!m.includes(n)).forEach(n=>vNote(dn(n)+' вышел из канала',0));V.prev=m.slice()}
let vSeen=null;async function vRefresh(){if(!me||V.busy)return;const r=await rpc('sv_list',{p_token:me.token});if(bad(r)||r.status!='ok')return;
  const now={};r.guilds.forEach(g=>g.chans.forEach(c=>{if(c.kind=='voice')now[c.id]={g:g.name,n:c.name,m:c.vm||[]}}));
  if(vSeen)for(const id in now)if(+id!=V.ch){const o=(vSeen[id]||{m:[]}).m,add=now[id].m.filter(x=>!o.includes(x)&&x.toLowerCase()!=nk());
    if(add.length&&!o.length)vNote(dn(add[0])+' в голосовом «'+now[id].n+'» · '+now[id].g,1)}
  const ch=JSON.stringify(r.guilds)!=JSON.stringify(GS);vSeen=now;GS=r.guilds;if(ch&&SRV)renderSide()}
setInterval(()=>{if(me&&!document.hidden)vRefresh()},7000);
