'use strict';
/* Голосовые сообщения: запись (MediaRecorder), отправка как текст, плеер в чате */
const VMX=/^🎤v1:([wmo]):(\d{1,3}):([A-Za-z0-9+\/=]+)$/,VMAX=60,VBARS=28;
const VMT={w:'audio/webm',m:'audio/mp4',o:'audio/ogg'};
let VR=null,VP=null,VMLAST='';
/* лимит длины закодированного сообщения (символов): сервер отклоняет слишком большие — «Некорректные данные». Сам подстраивается после отказа */
const VML_K='ychat.vmlim';let VML=60000;try{const v=+localStorage.getItem(VML_K);if(v>=6000&&v<=200000)VML=v}catch(e){}
const vmEst=raw=>Math.ceil(raw*4/3*4/3+120);

/* стили */
{const st=document.createElement('style');st.textContent=`
.vrb{display:none;place-items:center;width:38px;height:38px;border-radius:50%;color:var(--mu);flex:none;position:relative;transition:transform .25s var(--e),color .2s,background .2s}
.vrb:hover{color:var(--ac);background:var(--acs);transform:scale(1.08)}.vrb:active{transform:scale(.88)}
.inp.vr-mic .vrb{display:grid;animation:vrpop .3s var(--e) both}.inp.vr-mic [data-a=send]{display:none}
@keyframes vrpop{from{opacity:0;transform:scale(.5) rotate(-25deg)}}
.vrec{position:absolute;inset:0;display:none;align-items:center;gap:10px;padding:0 6px 0 4px;background:var(--s1);border-radius:inherit;z-index:3}
.vrec.on{display:flex;animation:vrin .28s var(--e) both}
@keyframes vrin{from{opacity:0;transform:translateX(30px) scale(.96)}}
.vrec .vtr{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:var(--dn);flex:none;transition:background .15s,transform .2s var(--e)}
.vrec .vtr:hover{background:var(--s2)}.vrec .vtr:active{transform:scale(.88)}
.vrd{width:11px;height:11px;border-radius:50%;background:var(--dn);flex:none;animation:vrd 1s ease-in-out infinite}
@keyframes vrd{50%{opacity:.25;transform:scale(.7)}}
.vrt{font-variant-numeric:tabular-nums;min-width:38px;font-weight:600}
.vrw{flex:1;min-width:0;height:28px;display:flex;align-items:center;gap:2px;overflow:hidden;justify-content:flex-end}
.vrw i{flex:none;width:3px;height:3px;border-radius:2px;background:var(--ac);transition:height .09s}
.vrs{position:relative;width:40px;height:40px;border-radius:50%;background:var(--ac);color:var(--on);display:grid;place-items:center;flex:none;transition:transform .2s var(--e)}
.vrs:active{transform:scale(.9)}
.vrs:before{content:"";position:absolute;inset:0;border-radius:50%;background:var(--ac);opacity:.35;transform:scale(calc(1 + var(--lv,0)*.9));transition:transform .1s;z-index:-1}
.vrs:after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--ac);animation:vrr 1.6s ease-out infinite;z-index:-1}
@keyframes vrr{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(1.9)}}
.vm{display:flex;align-items:center;gap:10px;padding:6px 12px 6px 6px;border-radius:20px;background:var(--acs);width:max-content;max-width:100%;margin:2px 0;user-select:none}
.vm-p{width:36px;height:36px;border-radius:50%;background:var(--ac);color:var(--on);display:grid;place-items:center;flex:none;transition:transform .2s var(--e)}
.vm-p:active{transform:scale(.9)}.vm-p svg{width:16px;height:16px;fill:currentColor;stroke:none}.vm-p .pa{display:none}.vm.pl .vm-p .pa{display:block}.vm.pl .vm-p .pl{display:none}
.vm-w{display:flex;align-items:center;gap:2px;height:26px}.vm-w i{width:3px;border-radius:2px;background:var(--ac);opacity:.35;transition:opacity .15s}
.vm-w i.on{opacity:1}.vm-t{font-size:12px;color:var(--mu);font-variant-numeric:tabular-nums;min-width:32px}
@media(prefers-reduced-motion:reduce){.vrd,.vrs:after{animation:none}}`;document.head.appendChild(st)}

const vmT=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
const vmKey=d=>{let h=d.length;for(let i=0;i<d.length;i+=40)h=(h*31+d.charCodeAt(i))>>>0;return h.toString(36)};
function vmHtml(m){
  const k=vmKey(m[3]);let r=parseInt(k,36)||7,bars='';
  for(let i=0;i<VBARS;i++){r=(r*1103515245+12345)>>>0;bars+=`<i style="height:${5+(r>>8)%19}px"></i>`}
  return `<span class="vm" data-k="${k}" data-v="${m[3]}" data-m="${m[1]}" data-d="${m[2]}"><button class="vm-p" data-vp aria-label="Воспроизвести"><svg class="pl" viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg><svg class="pa" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button><span class="vm-w">${bars}</span><span class="vm-t">${vmT(+m[2])}</span></span>`;
}
{const f0=fmt;fmt=function(t){const m=typeof t=='string'&&VMX.exec(t);return m?vmHtml(m):f0(t)}}
/* в тостах и системных уведомлениях вместо base64 — подпись */
const vmClean=s=>String(s).replace(/🎤v1:[A-Za-z0-9+\/=:]*/g,'🎤 Голосовое сообщение');
{const t0=toast;toast=function(t){VMLAST=String(t);return t0(typeof t=='string'?vmClean(t):t)}}
{const p0=pushNote;pushNote=function(t,b,s){return p0(t,typeof b=='string'?vmClean(b):b,s)}}

/* воспроизведение */
function vmPaint(k,cur,dur,pl){
  document.querySelectorAll('.vm[data-k="'+k+'"]').forEach(el=>{
    const n=Math.round(VBARS*(dur?cur/dur:0));
    el.classList.toggle('pl',pl);
    el.querySelectorAll('.vm-w i').forEach((b,i)=>b.classList.toggle('on',i<n));
    el.querySelector('.vm-t').textContent=vmT(pl||cur?cur:+el.dataset.d);
  });
}
function vmPlay(el){
  const k=el.dataset.k;
  if(VP&&VP.k==k){VP.a.paused?VP.a.play().catch(()=>{}):VP.a.pause();return}
  if(VP){VP.a.pause();vmPaint(VP.k,0,1,false);URL.revokeObjectURL(VP.u)}
  let u;try{const bin=atob(el.dataset.v),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
    u=URL.createObjectURL(new Blob([arr],{type:VMT[el.dataset.m]||'audio/webm'}))}catch(e){return toast('Не удалось воспроизвести')}
  const a=new Audio(u),dur=+el.dataset.d;a.volume=Math.min(1,+SET.vol||1);VP={a,k,u};
  const dd=()=>isFinite(a.duration)&&a.duration>0?a.duration:dur;
  a.ontimeupdate=()=>vmPaint(k,a.currentTime,dd(),true);
  a.onplay=()=>vmPaint(k,a.currentTime,dd(),true);
  a.onpause=()=>vmPaint(k,a.currentTime,dd(),false);
  a.onended=()=>{vmPaint(k,0,1,false);URL.revokeObjectURL(u);if(VP&&VP.a===a)VP=null};
  a.onerror=()=>{toast('Не удалось воспроизвести');if(VP&&VP.a===a)VP=null};
  a.play().catch(()=>toast('Не удалось воспроизвести'));
}
/* после перерисовки чата возвращаем состояние играющего плеера */
setInterval(()=>{if(VP&&!VP.a.paused)vmPaint(VP.k,VP.a.currentTime,isFinite(VP.a.duration)&&VP.a.duration>0?VP.a.duration:1,true)},250);

/* запись */
const vrIn=()=>$('inp');
(function build(){
  const inp=vrIn(),send=inp.querySelector('[data-a=send]');
  const b=document.createElement('button');b.className='vrb';b.dataset.vr='start';b.title='Голосовое сообщение';b.setAttribute('aria-label','Записать голосовое сообщение');
  b.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/></svg>';
  inp.insertBefore(b,send);
  const o=document.createElement('div');o.className='vrec';o.id='vrec';
  o.innerHTML='<button class="vtr" data-vr="cancel" title="Отменить" aria-label="Отменить"><svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m4 5v6m6-6v6"/></svg></button><span class="vrd"></span><span class="vrt" id="vrt">0:00</span><span class="vrw" id="vrw"></span><button class="vrs" data-vr="send" title="Отправить" aria-label="Отправить"><svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg></button>';
  inp.appendChild(o);
})();
/* кнопка микрофона вместо отправки, пока поле пустое */
setInterval(()=>{const i=$('in'),inp=vrIn();if(!i||!inp)return;
  inp.classList.toggle('vr-mic',!i.value.trim()&&!!cur&&cur!=OFF&&!EDIT&&!VR&&!!window.MediaRecorder)},250);

async function vrStart(){
  if(VR||!me)return;
  if(!window.MediaRecorder)return toast('Запись не поддерживается в этом браузере');
  const s=await mic();if(!s)return;
  if(VR){s.getTracks().forEach(t=>t.stop());return}
  const mt=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  let rec;try{rec=new MediaRecorder(s,mt?{mimeType:mt,audioBitsPerSecond:16000}:{audioBitsPerSecond:16000})}catch(e){s.getTracks().forEach(t=>t.stop());return toast('Не удалось начать запись')}
  const R=VR={s,rec,ch:[],size:0,t0:Date.now(),send:false,mt:rec.mimeType||mt,hist:[],ctx:null,iv:0};
  rec.ondataavailable=e=>{if(e.data&&e.data.size){R.ch.push(e.data);R.size+=e.data.size}};
  rec.onstop=()=>vrDone(R);
  try{R.ctx=new (window.AudioContext||window.webkitAudioContext)();const an=R.ctx.createAnalyser();an.fftSize=256;R.ctx.createMediaStreamSource(s).connect(an);R.an=an;R.buf=new Uint8Array(an.fftSize)}catch(e){}
  const w=$('vrw');w.innerHTML='';for(let i=0;i<40;i++)w.appendChild(document.createElement('i'));
  $('vrec').classList.add('on');
  R.iv=setInterval(()=>{
    const sec=(Date.now()-R.t0)/1e3;$('vrt').textContent=vmT(sec);
    let lv=0;if(R.an){R.an.getByteTimeDomainData(R.buf);let m=0;for(const v of R.buf)m=Math.max(m,Math.abs(v-128));lv=Math.min(1,m/90)}
    R.hist.push(lv);if(R.hist.length>40)R.hist.shift();
    const bs=w.children,off=40-R.hist.length;
    for(let i=0;i<40;i++){const v=i<off?0:R.hist[i-off];bs[i].style.height=(3+v*24)+'px'}
    const sb=document.querySelector('.vrs');if(sb)sb.style.setProperty('--lv',lv.toFixed(2));
    if(sec>=VMAX||vmEst(R.size)>VML*.95){if(sec<VMAX)toast('Достигнут максимум длины записи');vrStop(true)}
  },100);
  rec.start(250);
}
function vrStop(send){
  const R=VR;if(!R)return;R.send=send;clearInterval(R.iv);
  $('vrec').classList.remove('on');
  try{R.rec.state!='inactive'?R.rec.stop():vrDone(R)}catch(e){vrDone(R)}
}
async function vrDone(R){
  if(VR===R)VR=null;
  R.s.getTracks().forEach(t=>t.stop());try{R.ctx&&R.ctx.close()}catch(e){}
  const sec=Math.round((Date.now()-R.t0)/1e3);
  if(!R.send)return;
  if(sec<1||!R.ch.length)return toast('Слишком короткое сообщение');
  const blob=new Blob(R.ch,{type:R.mt||'audio/webm'});
  const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]||'');f.onerror=()=>r('');f.readAsDataURL(blob)});
  if(!data)return toast('Не удалось обработать запись');
  const est=vmEst(blob.size);
  if(est>VML)return toast('Запись слишком длинная для сервера — запишите короче');
  const code=/mp4/.test(R.mt)?'m':/ogg/.test(R.mt)?'o':'w';
  /* отправляем через обычную send(): шифрование, ЛС, незнакомцы и каналы работают как у текста */
  const inp=$('in'),old=inp.value;
  inp.value='🎤v1:'+code+':'+Math.min(999,sec)+':'+data;
  VMLAST='';let failed=false;
  try{await send();failed=!!inp.value&&inp.value.startsWith('🎤v1:')}finally{inp.value=(inp.value&&inp.value.startsWith('🎤v1:'))?old:inp.value||old}
  if(failed&&/Некоррект/.test(VMLAST)){VML=Math.max(6000,Math.floor(est*.8));try{localStorage.setItem(VML_K,String(VML))}catch(e){}toast('Запись слишком длинная для сервера — лимит снижен, запишите короче')}
}
document.addEventListener('click',e=>{
  const p=e.target.closest&&e.target.closest('[data-vp]');
  if(p){e.stopPropagation();vmPlay(p.closest('.vm'));return}
  const b=e.target.closest&&e.target.closest('[data-vr]');if(!b)return;
  const a=b.dataset.vr;
  if(a=='start')vrStart();else if(a=='cancel')vrStop(false);else if(a=='send')vrStop(true);
});
/* при смене чата запись отменяем */
{const oc=openChat;openChat=async function(){if(VR)vrStop(false);return oc.apply(this,arguments)}}
addEventListener('beforeunload',()=>{if(VR)vrStop(false)});
