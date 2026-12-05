'use strict';
/* v1.0: голосовые каналы (mesh WebRTC до 8 человек; нужен sql/ychat_v1_voice.sql) и TURN для скрытия IP */
Object.assign(ST,{full:'Канал заполнен (максимум 8)',gone:'Вы вышли из канала'});
const V={ch:0,stream:null,peers:{},after:0,timer:0,muted:false,busy:false,n:0};
const vChan=id=>{for(const g of GS){const c=g.chans.find(x=>x.id==id);if(c)return c}};
const vSend=(to,kind,body)=>rpc('sv_vsend',{p_token:me.token,p_chan:V.ch,p_to:to,p_kind:kind,p_body:body});
function vPeer(n){let p=V.peers[n];if(p)return p;
  const pc=new RTCPeerConnection({iceServers:ICE,iceTransportPolicy:(RELAY_ONLY&&HAS_TURN)?'relay':'all'}),a=new Audio();a.autoplay=true;a.volume=SET.vol;
  p=V.peers[n]={pc,a,q:[],rd:false};V.stream.getTracks().forEach(t=>pc.addTrack(t,V.stream));
  pc.ontrack=e=>{a.srcObject=e.streams[0];a.play().catch(()=>{})};
  pc.onicecandidate=e=>{if(e.candidate)vSend(n,'ice',JSON.stringify(e.candidate))};return p}
function vDrop(n){const p=V.peers[n];if(!p)return;try{p.pc.close()}catch(e){}p.a.srcObject=null;delete V.peers[n]}
async function vOffer(n){const p=vPeer(n),o=await p.pc.createOffer();await p.pc.setLocalDescription(o);vSend(n,'offer',JSON.stringify(p.pc.localDescription))}
async function vSig(s){if(s.kind=='offer')vDrop(s.from);const p=vPeer(s.from),flush=async()=>{p.rd=true;for(const c of p.q.splice(0))await p.pc.addIceCandidate(c)};
  try{if(s.kind=='offer'){await p.pc.setRemoteDescription(JSON.parse(s.body));await flush();const a=await p.pc.createAnswer();await p.pc.setLocalDescription(a);vSend(s.from,'answer',JSON.stringify(p.pc.localDescription))}
  else if(s.kind=='answer'){await p.pc.setRemoteDescription(JSON.parse(s.body));await flush()}
  else if(s.kind=='ice'){const c=JSON.parse(s.body);p.rd?await p.pc.addIceCandidate(c):p.q.push(c)}}catch(e){}}
async function vJoin(id){if(V.busy)return;V.busy=true;try{if(V.ch)await vLeave();
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return toast('Микрофон недоступен (нужен https)');
  try{V.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:SET.ec,noiseSuppression:SET.ns,autoGainControl:SET.agc,deviceId:SET.mic?{ideal:SET.mic}:undefined}})}catch(e){return toast('Нет доступа к микрофону')}
  const r=await rpc('sv_vjoin',{p_token:me.token,p_chan:id}),e=chk(r);if(e){V.stream.getTracks().forEach(t=>t.stop());V.stream=null;return toast(e)}
  V.ch=id;V.after=r.last;V.muted=false;V.n=r.members.length;V.prev=r.members.slice();vBeep(1);r.members.forEach(vOffer);V.timer=setInterval(vTick,1000);await srvLoad()}finally{V.busy=false}}
let vt=false;async function vTick(){if(vt||!V.ch)return;vt=true;try{const r=await rpc('sv_vpoll',{p_token:me.token,p_chan:V.ch,p_after:V.after});
  if(bad(r))return;if(r.status=='gone'){toast('Вы вышли из канала');vLeave(1);return}if(r.status!='ok')return;
  V.after=r.last;vDiff(r.members);for(const s of r.sigs)await vSig(s);for(const n of Object.keys(V.peers))if(!r.members.includes(n))vDrop(n);
  if(V.n!=r.members.length){V.n=r.members.length;renderSide()}}finally{vt=false}}
async function vLeave(silent){if(V.ch)vBeep(0);clearInterval(V.timer);const c=V.ch;V.ch=0;V.n=0;Object.keys(V.peers).forEach(vDrop);
  if(V.stream){V.stream.getTracks().forEach(t=>t.stop());V.stream=null}if(c&&!silent)await rpc('sv_vleave',{p_token:me.token,p_chan:c});if(me)srvLoad()}
function vBar(){const c=V.ch&&vChan(V.ch);if(!c)return'';
  return `<div class="vbar"><span class="vdot"></span><div class="nm"><b>🔊 ${esc(c.name)}</b><small>${V.n+1} уч. · ${HAS_TURN?'🔒 IP скрыт':'IP виден собеседникам'}</small></div><button class="ib" title="Микрофон" data-a="vmute">${V.muted?'🔇':'🎙'}</button><button class="ib no" title="Выйти" data-a="vleave">✕</button></div>`}
function turnUI(){return `<h4>Звонки: скрытие IP</h4><div class="rng" style="flex-wrap:wrap"><span style="min-width:0;flex:1">${HAS_TURN?'🔒 Звонки идут только через ваш TURN-сервер, IP собеседнику не виден.':'IP виден собеседнику. Подключите TURN-сервер, чтобы скрыть его. Голос в WebRTC шифруется всегда.'}</span><button class="btn g sm" data-a="turnCfg">TURN</button>${HAS_TURN&&localStorage.getItem('ychat.turn')?'<button class="btn g sm" data-a="turnOff">Убрать</button>':''}</div>`}
const _gch=ACT.gch;
Object.assign(ACT,{
  gch:id=>{const c=vChan(+id);c&&c.kind=='voice'?(V.ch==+id?vLeave():vJoin(+id)):_gch(id)},
  gchaddv:()=>formM('Голосовой канал',[{k:'n',l:'Название (без пробелов)',m:24}],'Создать',async v=>await sv('sv_chan_add',{p_guild:curG,p_name:v.n.trim().replace(/\s+/g,'-'),p_topic:'',p_kind:'voice'})),
  vmute:()=>{V.muted=!V.muted;if(V.stream)V.stream.getAudioTracks().forEach(t=>t.enabled=!V.muted);renderSide()},
  vleave:()=>vLeave(),
  turnCfg:()=>formM('TURN-сервер',[{k:'u',l:'Адрес: turn:host:3478 или turns:host:443',m:200},{k:'n',l:'Логин',m:100},{k:'c',l:'Пароль',m:200}],'Сохранить',v=>{if(!/^turns?:[^\s]+$/i.test((v.u||'').trim()))return 'Адрес должен начинаться с turn: или turns:';
    try{localStorage.setItem('ychat.turn',JSON.stringify({u:v.u.trim(),n:v.n||'',c:v.c||''}))}catch(e){return 'Не удалось сохранить'}location.reload()}),
  turnOff:()=>{try{localStorage.removeItem('ychat.turn')}catch(e){}location.reload()}});

/* ---- уведомления голосовых каналов: короткий звук + тост + системное уведомление ---- */
let vAC=null;function vBeep(up){if(!SET.sound)return;try{vAC=vAC||new (window.AudioContext||window.webkitAudioContext)();const o=vAC.createOscillator(),g=vAC.createGain(),t=vAC.currentTime;
  o.type='sine';o.frequency.setValueAtTime(up?520:640,t);o.frequency.exponentialRampToValueAtTime(up?780:420,t+.12);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(vAC.destination);o.start(t);o.stop(t+.2)}catch(e){}}
const vNote=(txt,up)=>{vBeep(up);toast(txt);if(document.hidden&&typeof pushNote=='function')pushNote('YChat',txt,true)};
function vDiff(m){const p=V.prev||[];m.filter(n=>!p.includes(n)).forEach(n=>vNote('🔊 '+dn(n)+' вошёл в канал',1));p.filter(n=>!m.includes(n)).forEach(n=>vNote('🔇 '+dn(n)+' вышел из канала',0));V.prev=m.slice()}
let vSeen=null;async function vRefresh(){if(!me||V.busy)return;const r=await rpc('sv_list',{p_token:me.token});if(bad(r)||r.status!='ok')return;
  const now={};r.guilds.forEach(g=>g.chans.forEach(c=>{if(c.kind=='voice')now[c.id]={g:g.name,n:c.name,m:c.vm||[]}}));
  if(vSeen)for(const id in now)if(+id!=V.ch){const o=(vSeen[id]||{m:[]}).m,add=now[id].m.filter(x=>!o.includes(x)&&x.toLowerCase()!=nk());
    if(add.length&&!o.length)vNote('🔊 '+dn(add[0])+' в голосовом «'+now[id].n+'» · '+now[id].g,1)}
  const ch=JSON.stringify(r.guilds)!=JSON.stringify(GS);vSeen=now;GS=r.guilds;if(ch&&SRV)renderSide()}
setInterval(()=>{if(me&&!document.hidden)vRefresh()},7000);
