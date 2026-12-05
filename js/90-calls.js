/* ============================================================ голосовые звонки (только аудио, WebRTC)
   Скрытие IP: только TURN (turn:/turns:) и iceTransportPolicy:'relay'; наружу уходят лишь relay-кандидаты
   без raddr/rport; входящие не-relay кандидаты отбрасываются. Сигналинг шифруется (enc2). */
const inviteAt=Object.create(null),okSdp=(d,t)=>!!(d&&d.sdp&&d.sdp.type===t&&typeof d.sdp.sdp=='string'&&d.sdp.sdp.length<30000),
  okIce=c=>!!(c&&typeof c.candidate=='string'&&c.candidate.length<600&&/ typ relay/.test(c.candidate));
const hideRaddr=s=>String(s).replace(/ raddr \S+ rport \d+/g,' raddr 0.0.0.0 rport 0');
const cleanSdp=s=>String(s).split(/\r?\n/).filter(l=>!/^a=candidate:/.test(l)||/ typ relay/.test(l)).join('\r\n');
const outSdp=pc=>({type:pc.localDescription.type,sdp:hideRaddr(pc.localDescription.sdp)});
const inSdp=s=>({type:s.type,sdp:cleanSdp(s.sdp)});
let CALL=null,callAfter=-1,ringT=null,ringCtx=null,callTimer=null,pollBusy=false;
const sig=async(to,kind,obj)=>{
  try{return await rpc('ys_call_send',{p_token:me.token,p_to:to,p_kind:kind,p_body:obj?await seal(to,JSON.stringify(obj)):''})}
  catch(e){return 'error'}
};

function ring(on,mode){
  clearInterval(ringT);ringT=null;
  if(!on)return;
  const go=()=>ringPhrase(mode);go();ringT=setInterval(go,mode=='out'?3600:3400);
}
function callUI(){
  const o=$('ovl'),v=$('rvid'),bar=$('cbar');
  if(!CALL){o.classList.remove('show','sharing');bar.classList.remove('show');bar.__h=null;v.srcObject=null;clearInterval(callTimer);return}
  const mn=!!CALL.min;
  o.classList.toggle('show',!mn);bar.classList.toggle('show',mn);
  const sh=!!CALL.rsOn;
  o.classList.toggle('sharing',sh);
  if(!sh){if(v.srcObject)v.srcObject=null}
  else if(CALL.rs&&v.srcObject!==CALL.rs){v.srcObject=CALL.rs;v.play().catch(()=>{})}
  const sm={out:'Звоним…',in:'Входящий звонок',conn:'Соединение…',live:'00:00'};
  $('cName').textContent=dn(CALL.peer);
  $('cState').textContent={out:'Звоним…',in:'Входящий голосовой звонок',conn:'Соединение…',live:'00:00'}[CALL.st];
  $('cQ').innerHTML=CALL.st=='live'?'<i></i>HD-звук · Opus 48 кГц · '+IK('lock',12)+' IP скрыт'+(CALL.safe?' · '+CALL.safe:''):'';
  $('shbar').innerHTML=(CALL.share?`<div class="shbar">${IK('screen',16)} Вы показываете экран · 720p<button class="btn r sm" data-a="cShare">Остановить</button></div>`:'')+(sh?`<div class="shbar">${IK('screen',16)} ${esc(dn(CALL.peer))} показывает экран<button class="btn g sm" data-a="vfull">На весь экран</button></div>`:'');
  $('grid').innerHTML=[me.nick,CALL.peer].map(n=>`<div class="tile ${n!=me.nick&&(CALL.st=='out'||CALL.st=='in')?'ringing':''}" data-u="${esc(n)}">${av(n)}<span>${esc(dn(n))}${n==me.nick&&CALL.muted?' '+IK('micoff',14):''}</span><div class="eq"><b></b><b></b><b></b><b></b><b></b></div></div>`).join('');
  const cw=(a,ic,lb,cls,dis)=>`<div class="cw"><button class="cb ${cls||''}" title="${lb}" aria-label="${lb}" data-a="${a}"${dis?' disabled':''}>${ic}</button><small>${lb}</small></div>`;
  const canShare=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
  if(CALL.st=='in')$('cctl').innerHTML=cw('cAccept',IK('phone'),'Принять','go',CALL.acc)+cw('cHang',IK('hang'),'Отклонить','off');
  else $('cctl').innerHTML=cw('cMute',IK(CALL.muted?'micoff':'mic'),CALL.muted?'Включить':'Микрофон',CALL.muted?'off':'')
    +(canShare?cw('cShare',IK('screen'),CALL.share?'Стоп':'Экран',CALL.share?'go':'',CALL.st!='live'):'')
    +`<div class="cw vol"><input type="range" id="cvol" min="0" max="100" value="${Math.round(SET.vol*100)}" aria-label="Громкость"><small>Громкость</small></div>`
    +cw('cAudio',IK('sliders'),'Звук')+cw('cMin',IK('chevD'),'Свернуть')+cw('cHang',IK('hang'),'Завершить','off');
  /* свёрнутый звонок: полоса под шапкой, чаты и ввод остаются доступны */
  setH(bar,`<button class="cbm" data-a="cMax" title="Развернуть звонок" aria-label="Развернуть звонок">${av(CALL.peer,1)}<span class="cbt"><b>${esc(dn(CALL.peer))}</b><small id="cbT"></small></span></button>`
    +(CALL.st=='in'
      ?`<button class="cbb go" data-a="cAccept" title="Принять" aria-label="Принять"${CALL.acc?' disabled':''}>${IK('phone')}</button><button class="cbb off" data-a="cHang" title="Отклонить" aria-label="Отклонить">${IK('hang')}</button>`
      :`<button class="cbb ${CALL.muted?'off':''}" data-a="cMute" title="${CALL.muted?'Включить микрофон':'Выключить микрофон'}" aria-label="Микрофон">${IK(CALL.muted?'micoff':'mic')}</button><button class="cbb" data-a="cMax" title="Развернуть" aria-label="Развернуть">${IK('expand')}</button><button class="cbb off" data-a="cHang" title="Завершить звонок" aria-label="Завершить звонок">${IK('hang')}</button>`));
  const bt=$('cbT');if(bt)bt.textContent=sm[CALL.st];
  clearInterval(callTimer);
  if(CALL.st=='live'){const f=()=>{if(!CALL)return;const t=dur(Date.now()-CALL.t0);$('cState').textContent=t;const b=$('cbT');if(b)b.textContent=t};f();callTimer=setInterval(f,500)}
}
/* ---- звук: устройства, качество ---- */
const supSink=()=>!!(window.HTMLMediaElement&&HTMLMediaElement.prototype.setSinkId);
const DEV={in:[],out:[],t:0,noLabel:false};let MT=null;
async function applySink(){
  const r=$('remote');r.volume=Math.min(1,Math.max(0,+SET.vol||0));
  if(supSink()){try{await r.setSinkId(SET.spk||'')}catch(e){if(SET.spk){SET.spk='';saveSet();toast('Выбранный динамик недоступен — используем стандартный')}}}
}
async function mic(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Микрофон недоступен: нужен https:// или localhost');return null}
  const a={echoCancellation:SET.ec,noiseSuppression:SET.ns,autoGainControl:SET.agc,channelCount:1,sampleRate:48000,sampleSize:16};
  try{return await navigator.mediaDevices.getUserMedia({audio:SET.mic?{...a,deviceId:{exact:SET.mic}}:a,video:false})}
  catch(e){
    if(SET.mic&&(e.name=='OverconstrainedError'||e.name=='NotFoundError')){
      try{const s=await navigator.mediaDevices.getUserMedia({audio:a,video:false});SET.mic='';saveSet();toast('Выбранный микрофон не найден — взят стандартный');return s}catch(e2){}
    }
    toast('Нет доступа к микрофону — разрешите его в браузере');return null}
}
/* Opus: моно голос 48 кГц, ~64 кбит/с, FEC (восстановление потерь), без DTX */
function opusTune(sdp){
  const m=sdp.match(/a=rtpmap:(\d+) opus\/48000\/2/);if(!m)return sdp;
  const pt=m[1],add=['minptime=10','useinbandfec=1','stereo=0','sprop-stereo=0','maxaveragebitrate=64000','maxplaybackrate=48000','usedtx=0','cbr=0'],
    re=new RegExp('a=fmtp:'+pt+' ([^\\r\\n]*)');
  if(re.test(sdp))return sdp.replace(re,(all,p)=>'a=fmtp:'+pt+' '+p.split(';').filter(x=>x&&!/^(minptime|useinbandfec|stereo|sprop-stereo|maxaveragebitrate|maxplaybackrate|usedtx|cbr)=/.test(x)).concat(add).join(';'));
  return sdp.replace(new RegExp('(a=rtpmap:'+pt+' opus/48000/2\\r?\\n)'),'$1a=fmtp:'+pt+' '+add.join(';')+'\r\n');
}
function tuneAudio(pc){
  try{pc.getSenders().forEach(s=>{if(s.track&&s.track.kind=='audio'){try{s.track.contentHint='speech'}catch(e){}
    const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];p.encodings[0].maxBitrate=64000;p.encodings[0].priority='high';p.encodings[0].networkPriority='high';s.setParameters(p).catch(()=>{})}})}catch(e){}
}
async function applyMic(){
  if(!CALL||!CALL.pc||!CALL.stream)return;
  const s=await mic();if(!s)return;
  const nt=s.getAudioTracks()[0],snd=CALL&&CALL.pc?CALL.pc.getSenders().find(x=>x.track&&x.track.kind=='audio'):null;
  if(!snd||!nt){s.getTracks().forEach(t=>t.stop());return}
  try{nt.enabled=!CALL.muted;try{nt.contentHint='speech'}catch(e){}await snd.replaceTrack(nt);
    CALL.stream.getTracks().forEach(t=>t.stop());CALL.stream=s;tuneAudio(CALL.pc);watch(s,me.nick);toast('Микрофон переключён')}
  catch(e){s.getTracks().forEach(t=>t.stop())}
}
async function loadDevices(){
  DEV.t=Date.now();
  if(!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices)return;
  try{const l=await navigator.mediaDevices.enumerateDevices(),real=d=>d.deviceId&&d.deviceId!='default'&&d.deviceId!='communications';
    DEV.in=l.filter(d=>d.kind=='audioinput'&&real(d));DEV.out=l.filter(d=>d.kind=='audiooutput'&&real(d));
    DEV.noLabel=l.some(d=>d.kind=='audioinput')&&!l.some(d=>d.kind=='audioinput'&&d.label)}catch(e){}
  if(setPage=='audio'&&$('set').classList.contains('show'))renderSet();
}
if(navigator.mediaDevices)navigator.mediaDevices.ondevicechange=()=>{DEV.t=0;loadDevices()};
async function startMicTest(re){
  stopMicTest();const s=await mic();if(!s)return;
  const c=new (window.AudioContext||window.webkitAudioContext)(),an=c.createAnalyser();an.fftSize=512;c.createMediaStreamSource(s).connect(an);
  const buf=new Uint8Array(an.fftSize);MT={s,c,r:0};
  const loop=()=>{if(!MT||MT.c!==c)return;const bar=$('mtrBar');if(!bar||!$('set').classList.contains('show'))return stopMicTest(true);
    an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));
    bar.style.width=Math.min(100,m/128*160)+'%';MT.r=requestAnimationFrame(loop)};
  loop();if(!re)renderSet();
}
function stopMicTest(rr){
  if(!MT)return;const m=MT;MT=null;cancelAnimationFrame(m.r);
  m.s.getTracks().forEach(t=>t.stop());try{m.c.close()}catch(e){}
  if(rr&&setPage=='audio'&&$('set').classList.contains('show'))renderSet();
}
function chimeUrl(){
  const sr=22050,n=sr*.9|0,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,t)=>{for(let i=0;i<t.length;i++)b.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);
  b.setUint32(24,sr,true);b.setUint32(28,sr*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const t=i/sr,f=t<.4?660:880,u=t<.4?t:t-.4,env=Math.min(1,u*60)*Math.exp(-u*6);b.setInt16(44+i*2,Math.sin(2*Math.PI*f*t)*env*.5*32767,true)}
  return URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'}));
}
async function spkTest(){
  const a=new Audio(chimeUrl());a.volume=Math.min(1,+SET.vol||1);
  if(supSink()&&SET.spk){try{await a.setSinkId(SET.spk)}catch(e){}}
  a.onended=()=>URL.revokeObjectURL(a.src);a.play().catch(()=>toast('Не удалось воспроизвести звук'));
}
document.addEventListener('change',e=>{const id=e.target.id;
  if(id=='s_mic'){SET.mic=e.target.value;saveSet();applyMic();if(MT)startMicTest(true)}
  else if(id=='s_spk'){SET.spk=e.target.value;saveSet();applySink()}
});
document.addEventListener('input',e=>{const id=e.target.id;
  if(id=='s_vol'||id=='cvol'){SET.vol=Math.min(1,Math.max(0,+e.target.value/100));saveSet();$('remote').volume=SET.vol;
    if(typeof V!='undefined')for(const n in V.peers)V.peers[n].a.volume=SET.vol}
});

async function makePc(){
  const c=CALL,ice=await getIce();   // только turn:/turns: с временными учётными данными
  if(CALL!==c)throw new Error('ended');
  const pc=new RTCPeerConnection({iceServers:ice,iceTransportPolicy:'relay',bundlePolicy:'max-bundle',rtcpMuxPolicy:'require'});
  c.pc=pc;c.q=c.q||[];c.negOK=false;c.making=false;   // очередь кандидатов не сбрасываем: они могли прийти раньше
  c.stream.getTracks().forEach(t=>{try{t.contentHint='speech'}catch(e){}pc.addTrack(t,c.stream)});
  pc.onicecandidate=e=>{
    const k=e.candidate;
    if(!k||!CALL||CALL.pc!==pc||!/ typ relay/.test(k.candidate))return;   // host/srflx наружу не отправляем
    const j=k.toJSON();j.candidate=hideRaddr(j.candidate);
    sig(CALL.peer,'ice',{c:j});
  };
  pc.ontrack=e=>{
    if(!CALL)return;
    if(e.track.kind=='video'){CALL.rs=e.streams[0]||new MediaStream([e.track]);callUI();return}
    $('remote').srcObject=e.streams[0];watch(e.streams[0],CALL.peer);applySink();$('remote').play().catch(()=>{});
  };
  /* пересогласование (показ экрана): оффер может слать любая сторона; при встречных офферах «вежливой» считается принявшая звонок */
  pc.onnegotiationneeded=async()=>{
    if(!CALL||CALL.pc!==pc||!CALL.negOK)return;
    try{CALL.making=true;const o=await pc.createOffer();if(pc.signalingState!='stable')return;
      o.sdp=opusTune(o.sdp);await pc.setLocalDescription(o);
      await sig(CALL.peer,'offer',{sdp:outSdp(pc),scr:!!CALL.share})}
    catch(e){}
    finally{if(CALL&&CALL.pc===pc)CALL.making=false}
  };
  pc.onconnectionstatechange=()=>{
    if(!CALL||CALL.pc!==pc)return;
    const s=pc.connectionState;
    if(s=='connected'&&CALL.st!='live'){CALL.st='live';CALL.t0=Date.now();tuneAudio(pc);callUI();safetyCode(pc).then(x=>{if(CALL&&CALL.pc===pc&&x){CALL.safe=x;callUI()}})}
    if(s=='failed'||s=='closed')endCall('Соединение потеряно',true);
    if(s=='disconnected'){
      if(CALL.out){try{pc.restartIce()}catch(e){}}
      setTimeout(()=>{if(CALL&&CALL.pc===pc&&pc.connectionState=='disconnected')endCall('Соединение потеряно',true)},8000);
    }
  };
  applySink();
}
/* подсветка говорящего: кольцо вокруг аватара пульсирует в такт громкости */
function watch(stream,who){
  try{const c=ringCtx=ringCtx||new (window.AudioContext||window.webkitAudioContext)(),src=c.createMediaStreamSource(stream),an=c.createAnalyser();an.fftSize=256;an.smoothingTimeConstant=.6;src.connect(an);
    const buf=new Uint8Array(an.frequencyBinCount);
    CALL.wi=CALL.wi||{};clearInterval(CALL.wi[who]);
    const iv=CALL.wi[who]=setInterval(()=>{if(!CALL){clearInterval(iv);return}an.getByteFrequencyData(buf);
      const lvl=buf.reduce((a,b)=>a+b,0)/buf.length,mm=who==me.nick&&CALL.muted,t=document.querySelector(`.tile[data-u="${CSS.escape(who)}"]`);
      if(t){t.classList.toggle('sp',lvl>14&&!mm);t.style.setProperty('--lv',mm?0:Math.min(1,lvl/55).toFixed(2))}},100)}catch(e){}
}
/* трансляция экрана 1280x720 @30 fps */
async function toggleShare(){
  if(!CALL||CALL.st!='live')return toast('Сначала дождитесь соединения');
  if(CALL.share)return stopShare();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia)return toast('Трансляция экрана недоступна в этом браузере (нужен компьютер)');
  let s;
  try{s=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1280,max:1280},height:{ideal:720,max:720},frameRate:{ideal:30,max:30}},audio:false})}
  catch(e){return e&&e.name=='NotAllowedError'?0:toast('Не удалось начать трансляцию')}
  if(!CALL||CALL.st!='live'||!CALL.pc){s.getTracks().forEach(t=>t.stop());return}
  const tr=s.getVideoTracks()[0];
  try{tr.contentHint='detail'}catch(e){}
  await tr.applyConstraints({width:{max:1280},height:{max:720},frameRate:{max:30}}).catch(()=>{});
  if(!CALL||!CALL.pc){s.getTracks().forEach(t=>t.stop());return}
  tr.onended=()=>{if(CALL&&CALL.shareTr===tr)stopShare()};
  CALL.share=true;CALL.shareTr=tr;
  CALL.vs=CALL.pc.addTrack(tr,s);
  try{const tc=CALL.pc.getTransceivers().find(x=>x.sender===CALL.vs),caps=RTCRtpSender.getCapabilities('video');
    if(tc&&tc.setCodecPreferences&&caps){const pref=caps.codecs.filter(c=>/^video\/(VP8|rtx)$/i.test(c.mimeType));if(pref.length)tc.setCodecPreferences(pref)}}catch(e){}
  tuneShare();callUI();
}
function tuneShare(){
  const c=CALL;if(!c||!c.vs)return;
  const go=()=>{try{const p=c.vs.getParameters(),st=c.shareTr&&c.shareTr.getSettings?c.shareTr.getSettings():{};
    if(!p.encodings||!p.encodings.length)p.encodings=[{}];
    p.encodings[0].maxBitrate=2500000;p.encodings[0].maxFramerate=30;
    p.encodings[0].scaleResolutionDownBy=(st.height||0)>720?st.height/720:1;
    p.degradationPreference='maintain-resolution';c.vs.setParameters(p).catch(()=>{})}catch(e){}};
  go();setTimeout(go,1200);setTimeout(go,4000);
}
function stopShare(){
  const c=CALL;if(!c||!c.share)return;
  c.share=false;
  try{c.shareTr.onended=null;c.shareTr.stop()}catch(e){}
  try{c.pc&&c.vs&&c.pc.removeTrack(c.vs)}catch(e){}
  c.vs=null;c.shareTr=null;callUI();
}

async function startCall(){
  if(!cur||!me)return;
  if(CALL){CALL.min=false;callUI();return}
  const peer=cur,f=friendOf(peer);if(f&&f.status=='offline'&&!confirm(f.nick+' сейчас не в сети. Всё равно позвонить?'))return;
  try{await getIce()}catch(e){return toast('Не удалось получить TURN-серверы ('+iceWhy(e)+') — звонок отменён, чтобы не раскрывать IP')}
  const s=await mic();if(!s)return;
  if(CALL||!me){s.getTracks().forEach(t=>t.stop());return}   // за время запроса микрофона мог прийти другой звонок
  CALL={peer,st:'out',stream:s,muted:false,out:true};
  const e=chk(await sig(peer,'invite'));
  if(e){toast(e);if(CALL)CALL.nolog=1;return endCall('',false)}
  if(!CALL)return;
  ring(true,'out');callUI();watch(s,me.nick);
  CALL.to=setTimeout(()=>{if(CALL&&CALL.st=='out')endCall('Нет ответа',true)},45000);
  setPoll();
}
async function acceptCall(){
  if(!CALL||CALL.st!='in'||CALL.acc)return;
  const c=CALL;c.acc=true;callUI();
  ring(false);clearTimeout(c.to);
  const s=await mic();
  if(CALL!==c){if(s)s.getTracks().forEach(t=>t.stop());return}
  if(!s)return endCall('',true,'decline');
  c.stream=s;c.st='conn';c.muted=false;
  try{await makePc()}catch(e){if(CALL===c)endCall('Не удалось получить TURN-серверы: '+iceWhy(e),true,'decline');return}
  if(CALL!==c)return;
  watch(s,me.nick);callUI();
  await sig(c.peer,'accept');
}
function logCall(c){const tk=me.token,t=c.t0?'📞 Звонок · '+dur(Date.now()-c.t0):'📞 Пропущенный звонок';
  seal(c.peer,t).then(b=>rpc('chat_send',{p_token:tk,p_to:c.peer,p_body:b})).then(()=>{if(me&&cur&&cur.toLowerCase()==c.peer.toLowerCase())fetchChat(cur)}).catch(()=>{})}
function endCall(msg,notify,kind){
  const c=CALL;if(!c)return;
  CALL=null;ring(false);clearTimeout(c.to);clearInterval(callTimer);
  Object.values(c.wi||{}).forEach(clearInterval);
  if(notify&&me)sig(c.peer,kind||(c.st=='in'?'decline':'hangup'));
  if(c.out&&me&&!c.nolog)logCall(c);
  try{c.shareTr&&c.shareTr.stop()}catch(e){}
  try{c.pc&&c.pc.close()}catch(e){}
  try{c.stream&&c.stream.getTracks().forEach(t=>t.stop())}catch(e){}
  $('remote').srcObject=null;callUI();setPoll();
  if(msg)toast(msg);
}
let pollI=null;
function setPoll(){clearInterval(pollI);pollI=null;if(!me)return;pollI=setInterval(pollCalls,CALL?800:1500)}
async function pollCalls(){
  if(!me||pollBusy)return;pollBusy=true;
  try{
    const r=await rpc('ys_call_poll',{p_token:me.token,p_after:callAfter});
    if(!r||bad(r)||r.status!='ok'){if(r&&r.status=='auth')sessionLost();return}
    if(callAfter<0){callAfter=r.last||0;return}
    for(const m of r.messages||[]){callAfter=Math.max(callAfter,m.id);await onSig(m)}
  }finally{pollBusy=false}
}
async function onSig(m){
  const from=(friendOf(m.from)||{nick:m.from}).nick;
  let d=null;
  if(m.body){try{d=JSON.parse(await unseal(from,m.body))}catch(e){}}
  if(m.kind=='invite'){
    if(!friendOf(m.from))return; // звонить могут только друзья
    const fk=from.toLowerCase(),tn=Date.now();if(tn-(inviteAt[fk]||0)<8000)return;inviteAt[fk]=tn; // не чаще раза в 8 с
    if(CALL)return sig(from,'busy');
    CALL={peer:from,st:'in',muted:false};ring(true);callUI();pushNote('📞 '+from,'Входящий голосовой звонок');
    CALL.to=setTimeout(()=>{if(CALL&&CALL.st=='in')endCall('Пропущенный звонок',true,'decline')},45000);
    return;
  }
  if(!CALL||CALL.peer.toLowerCase()!=from.toLowerCase())return;
  if(m.body&&m.body.length>30000)return;
  const pc=CALL.pc;
  try{
    if(m.kind=='accept'&&CALL.st=='out'&&!CALL.pc){
      ring(false);clearTimeout(CALL.to);CALL.st='conn';await makePc();callUI();
      const p=CALL.pc,o=await p.createOffer();o.sdp=opusTune(o.sdp);await p.setLocalDescription(o);
      await sig(from,'offer',{sdp:outSdp(p)});
    }else if(m.kind=='offer'&&pc&&okSdp(d,'offer')&&(CALL.st=='conn'||CALL.st=='live')){
      const polite=!CALL.out,coll=CALL.making||pc.signalingState!='stable';
      if(coll&&!polite)return;
      if(coll)await pc.setLocalDescription({type:'rollback'});
      CALL.rsOn=!!d.scr;
      await pc.setRemoteDescription(inSdp(d.sdp));await flush();
      const a=await pc.createAnswer();a.sdp=opusTune(a.sdp);await pc.setLocalDescription(a);
      await sig(from,'answer',{sdp:outSdp(pc)});
      if(CALL)CALL.negOK=true;callUI();
    }else if(m.kind=='answer'&&pc&&okSdp(d,'answer')&&pc.signalingState=='have-local-offer'){await pc.setRemoteDescription(inSdp(d.sdp));await flush();if(CALL)CALL.negOK=true}
    else if(m.kind=='ice'&&d&&okIce(d.c)){
      if(pc&&pc.remoteDescription)await pc.addIceCandidate(d.c).catch(()=>{});else if(CALL&&(CALL.q=CALL.q||[]).length<100)CALL.q.push(d.c);
    }else if(m.kind=='hangup')endCall(CALL.st=='in'?'Пропущенный звонок':'Звонок завершён',false);
    else if(m.kind=='decline')endCall(from+' отклонил(а) звонок',false);
    else if(m.kind=='busy')endCall(from+' сейчас занят(а)',false);
  }catch(e){endCall('Ошибка звонка',true)}
}
async function flush(){const c=CALL;if(!c||!c.pc)return;for(const x of c.q||[])await c.pc.addIceCandidate(x).catch(()=>{});c.q=[]}
function muteToggle(){if(!CALL||!CALL.stream)return;CALL.muted=!CALL.muted;CALL.stream.getAudioTracks().forEach(t=>t.enabled=!CALL.muted);callUI()}
