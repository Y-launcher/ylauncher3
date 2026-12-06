'use strict';
/* Голосовые уведомления о сообщениях: звук (Web Audio) + озвучка (speechSynthesis) */
const VN_KEY='ychat.vn';
const VN=Object.assign({snd:true,voice:false,text:false,vol:80,dnd:false},lsj(VN_KEY,{})||{});
const vnSave=()=>lss(VN_KEY,VN);
let vnCtx=null,vnQ=Object.create(null),vnTimer=0,vnSpeaking=0,vnLastEnd=0,vnLastSnd=0;

/* AudioContext создаём и возобновляем по первому клику/клавише */
function vnUnlock(){
  try{
    if(!vnCtx)vnCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(vnCtx.state=='suspended')vnCtx.resume();
  }catch(e){}
}
['click','keydown','touchstart'].forEach(ev=>addEventListener(ev,vnUnlock,{passive:true}));

/* два коротких тона на OscillatorNode */
function vnBeep(){
  vnUnlock();if(!vnCtx||vnCtx.state!='running')return;
  const v=Math.max(0,Math.min(1,VN.vol/100)),t=vnCtx.currentTime+.02;
  [[880,0],[1175,.13]].forEach(([f,d])=>{
    const o=vnCtx.createOscillator(),g=vnCtx.createGain();
    o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(.0001,t+d);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,.25*v),t+d+.02);
    g.gain.exponentialRampToValueAtTime(.0001,t+d+.22);
    o.connect(g);g.connect(vnCtx.destination);o.start(t+d);o.stop(t+d+.25);
  });
}
const vnLang=s=>/[\u0400-\u04FF]/.test(s)?'ru-RU':'en-US';
function vnPlural(n){
  const a=n%10,b=n%100;
  if(a==1&&b!=11)return n+' новое сообщение';
  if(a>=2&&a<=4&&(b<10||b>=20))return n+' новых сообщения';
  return n+' новых сообщений';
}
function vnSay(text,lang){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const u=new SpeechSynthesisUtterance(text);
  u.lang=lang;u.volume=Math.max(0,Math.min(1,VN.vol/100));
  vnSpeaking++;
  const done=()=>{vnSpeaking=Math.max(0,vnSpeaking-1);vnLastEnd=Date.now()};
  u.onend=done;u.onerror=done;
  speechSynthesis.speak(u);   // очередь браузера не даёт голосам накладываться
}
function vnFlush(){
  vnTimer=0;
  const names=Object.keys(vnQ);if(!names.length)return;
  /* пауза минимум 2 секунды и ждём конца текущей озвучки */
  const wait=Math.max(0,2000-(Date.now()-Math.max(vnLastEnd,vnLastSnd)));
  if(vnSpeaking||wait>0){vnTimer=setTimeout(vnFlush,vnSpeaking?500:wait);return}
  const q=vnQ;vnQ=Object.create(null);vnLastSnd=Date.now();
  if(VN.snd)vnBeep();
  if(!VN.voice)return;
  names.forEach(n=>{
    const it=q[n];let s;
    if(it.count>1)s=vnPlural(it.count)+' от '+n;
    else{
      s='Новое сообщение от '+n;
      if(VN.text&&it.text&&it.text!='Новое сообщение')s+='. '+it.text.slice(0,100);
    }
    vnSay(s,vnLang(s));
  });
}
function vnPush(name,text){
  if(VN.dnd||(!VN.snd&&!VN.voice))return;
  const it=vnQ[name]||(vnQ[name]={count:0,text:''});
  it.count++;it.text=String(text||'');
  if(!vnTimer)vnTimer=setTimeout(vnFlush,300);
}

/* вход: pushNote(имя,текст,true) вызывается только для чужих сообщений,
   когда вкладка скрыта или чат не открыт; системные события идут с заголовком «YChat» */
{
  const orig=pushNote;
  pushNote=function(t,b,snd){
    if(snd===true&&t!=='YChat'){
      if(VN.dnd)return;
      vnPush(t,b);
      return orig(t,b,false);   // системное уведомление оставляем, звук — наш
    }
    if(VN.dnd&&snd)return;
    return orig(t,b,snd);
  };
}

/* настройки: блок в разделе «Уведомления» */
function vnHtml(){
  const tg=(k,t,sub)=>`<button class="it" data-a="vnTgl" data-n="${k}"><span class="nm">${t}<small>${sub}</small></span><span class="sw2 ${VN[k]?'on':''}"></span></button>`;
  const perm=window.Notification?Notification.permission:'denied';
  return `<div id="vnBox"><h4>Голосовые уведомления</h4>`
   +tg('snd','Звук','Сигнал при новом сообщении в фоне')
   +tg('voice','Голос','Озвучивать «Новое сообщение от …»')
   +tg('text','Читать текст','Озвучивать первые 100 символов')
   +tg('dnd','Не беспокоить','Отключить звук, голос и уведомления')
   +`<div class="rng"><span>Громкость</span><input type="range" id="vn_vol" min="0" max="100" value="${VN.vol}"><b>${VN.vol}%</b></div>`
   +`<div class="acts" style="justify-content:flex-start;margin-top:0"><button class="btn g sm" data-a="vnTest">${IK('speaker',14)} Проверить звук</button>`
   +(window.Notification&&perm=='default'?`<button class="btn g sm" data-a="vnPerm">${IK('bell',14)} Разрешить уведомления</button>`:'')+`</div>`
   +(window.Notification&&perm=='denied'?`<div class="nt">Системные уведомления заблокированы в браузере.</div>`:'')+`</div>`;
}
{
  const rs=renderSet;
  renderSet=function(){
    rs.apply(this,arguments);
    if(setPage!='notif')return;
    const w=document.querySelector('#setBody .pgw'),a=w&&w.querySelector(':scope > .acts');
    if(w&&!w.querySelector('#vnBox')){
      const d=document.createElement('div');d.innerHTML=vnHtml();
      w.insertBefore(d.firstChild,a||null);
    }
  };
}
Object.assign(ACT,{
  vnTgl:k=>{if(!['snd','voice','text','dnd'].includes(k))return;VN[k]=!VN[k];vnSave();vnUnlock();renderSet()},
  vnTest:()=>{
    vnUnlock();vnBeep();
    if(VN.voice){const s='Новое сообщение от Алекс'+(VN.text?'. Привет, это проверка голоса':'');vnSay(s,'ru-RU')}
  },
  vnPerm:()=>{if(window.Notification)Notification.requestPermission().then(()=>renderSet())}
});
addEventListener('input',e=>{
  if(!e.target||e.target.id!='vn_vol')return;
  VN.vol=Math.max(0,Math.min(100,+e.target.value||0));vnSave();
  const b=e.target.nextElementSibling;if(b)b.textContent=VN.vol+'%';
});