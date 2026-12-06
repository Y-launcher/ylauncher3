/* ===== v0.8: собственная защита от ботов (вместо Cloudflare Turnstile) =====
   1) одноразовое задание proof-of-work (SHA-256); у IP с неудачными попытками сложность растёт;
   2) сервер принимает задание не раньше чем через 1 с после выдачи;
   3) скрытое поле-ловушка для ботов; 4) лимиты по IP и блокировки аккаунта проверяются на сервере (ychat_full.sql). */
const HP='<input id="a_hp" name="a_hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;top:0;width:1px;height:1px;opacity:0">';
let powP=null;
const lz=h=>{let z=0;for(const b of new Uint8Array(h)){if(b===0){z+=8;continue}z+=Math.clz32(b)-24;break}return z};
async function powSolve(){
  const c=await rpc('ys_challenge',{});
  const f=fail(c);if(f)throw new Error(f);
  if(!c||c.status!='ok')throw new Error(c&&c.status=='rate'?'Слишком часто, подождите немного':'Не удалось получить проверку');
  const ready=Date.now()+1200,enc=new TextEncoder(),bits=c.bits|0,B=256;
  for(let n=0;;n+=B){
    const hs=await Promise.all(Array.from({length:B},(_,i)=>crypto.subtle.digest('SHA-256',enc.encode(c.salt+':'+(n+i)))));
    for(let i=0;i<B;i++)if(lz(hs[i])>=bits)return{id:c.id,nonce:String(n+i),ready};
  }
}
function powPrep(){if(!hasCrypto||powP)return;const q=powP=powSolve();q.catch(()=>{if(powP===q)powP=null})}
async function powBody(body){
  if(!powP)powPrep();
  let p;try{p=await powP}catch(e){powPrep();p=await powP}
  powP=null;powPrep();   // следующее задание заранее (регистрация делает два запроса)
  const w=p.ready-Date.now();if(w>0)await sleep(w);
  const hp=document.getElementById('a_hp');
  return Object.assign({},body,{p_ch:p.id,p_pow:p.nonce,p_hp:hp?hp.value:''});
}
const $=id=>document.getElementById(id);
const IC={"menu": "<path d=\"M4 6h16M4 12h16M4 18h16\"/>", "phone": "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z\"/>", "hang": "<g transform=\"rotate(135 12 12)\"><path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z\"/></g>", "trash": "<path d=\"M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m4 5v6m6-6v6\"/>", "sliders": "<path d=\"M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6\"/>", "smile": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01\"/>", "send": "<path d=\"M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z\"/>", "msg": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/>", "lock": "<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>", "mail": "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"m22 7-10 6L2 7\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>", "mic": "<rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M19 10v1a7 7 0 0 1-14 0v-1M12 18v4\"/>", "micoff": "<path d=\"m2 2 20 20\"/><path d=\"M9 9v2a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6\"/><path d=\"M19 10v1a7 7 0 0 1-.78 3.22M5 10v1a7 7 0 0 0 11.3 5.5M12 18v4\"/>", "screen": "<rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M8 21h8M12 17v4\"/>", "speaker": "<path d=\"M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14\"/>", "chevD": "<path d=\"m6 9 6 6 6-6\"/>", "chevR": "<path d=\"m9 18 6-6-6-6\"/>", "chevL": "<path d=\"m15 18-6-6 6-6\"/>", "expand": "<path d=\"M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7\"/>", "user": "<path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "users": "<path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75\"/>", "bell": "<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>", "headphones": "<path d=\"M3 14v-2a9 9 0 0 1 18 0v2\"/><path d=\"M21 15a2 2 0 0 1-2 2h-1a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3zM3 15a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H3z\"/>", "shield": "<path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/>", "palette": "<circle cx=\"13.5\" cy=\"6.5\" r=\".8\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".8\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".8\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".8\"/><path d=\"M12 2a10 10 0 1 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.4a4.6 4.6 0 0 0 4.6-4.6C22 6 17.5 2 12 2z\"/>", "db": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/>", "ban": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m4.9 4.9 14.2 14.2\"/>", "eyeoff": "<path d=\"M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22\"/>", "pencil": "<path d=\"M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z\"/>", "camera": "<path d=\"M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z\"/><circle cx=\"12\" cy=\"13\" r=\"4\"/>", "upload": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12\"/>", "stop": "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"/>", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z\"/>"};
const IK=(n,z)=>IC[n]?`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${z?` style="width:${z|0}px;height:${z|0}px"`:''}>${IC[n]}</svg>`:'';
/* не трогаем DOM, если разметка не изменилась (иначе список прыгал в начало, гасло выделение и перезапускались анимации) */
function setH(el,h){if(el.__h===h)return false;el.__h=h;el.innerHTML=h;return true}
function sideSet(h){const sd=$('side');if(sd.__h===h)return;const o=sd.querySelector('.sl'),top=o?o.scrollTop:0;sd.__h=h;sd.innerHTML=h;const n=sd.querySelector('.sl');if(n)n.scrollTop=top}
function escKey(){
  for(const id of ['frm','pv','sec','set']){const e=$(id);if(e&&e.classList.contains('show')){if(id=='frm')ACT.fcancel();else e.classList.remove('show');return}}
  if($('emo').classList.contains('show')){$('emo').classList.remove('show');return}
  if(CALL&&!CALL.min&&$('ovl').classList.contains('show'))ACT.cMin();
}

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const COL=['#5865f2','#e11d48','#0ea5e9','#f59e0b','#8b5cf6','#14b8a6','#ec4899','#84cc16'];
const colOf=n=>{let h=0;for(const c of n.toLowerCase())h=(h*31+c.charCodeAt(0))>>>0;return COL[h%COL.length]};
function avx(n,p,s,st){
  const inner=p.anon?'?':p.photo?`<img src="${esc(p.photo)}" alt="">`:p.emoji?esc(p.emoji):esc(n[0]||'?').toUpperCase();
  return `<div class="av ${s?'s':''}${p.anon?' anon':''}" style="background:${p.anon?'#8a94a6':p.photo?'none':(p.color||colOf(n))}">${inner}${st?`<i class="dot ${st=='online'?'on':st=='ingame'?'ig':''}"></i>`:''}</div>`}
const av=(n,s,st)=>{
  const low=String(n).toLowerCase(),isMe=me&&low==me.nick.toLowerCase();let p;
  if(isMe)p=PROFILE;else{const q=PR[low]||{},c=CT[low]||{};p={photo:q.photo||'',emoji:c.emoji||q.emoji||'',color:q.color||'',anon:!!q.anon&&!c.emoji}}
  return avx(n,p,s,st)};
let tt;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('show'),3500)}
function setSide(open){$('side').classList.toggle('open',open);$('backdrop').classList.toggle('show',open)}
