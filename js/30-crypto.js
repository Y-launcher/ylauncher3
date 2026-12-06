/* ------------------------------------------------------------ криптография
   enc2 (сквозное): ECDH P-256 + HKDF + AES-GCM. Приватный ключ — non-extractable в IndexedDB;
   на сервере только публичный ключ и приватный, завёрнутый паролем шифрования (PBKDF2 600k + AES-GCM).
   enc1 (старое, ключ из константы в коде) оставлено только для чтения старых сообщений и как явный запасной вариант. */
const hasCrypto=!!(window.crypto&&crypto.subtle);
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{u=u instanceof Uint8Array?u:new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function derive(pw,salt){
  const k=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode(salt),iterations:120000},k,256));
}
const acctHash=(email,pw)=>derive(pw,'ylauncher-account:'+email.toLowerCase());   // как derive() в лаунчере
const cloudHash=(email,pw)=>derive(pw,'ylauncher-cloud:'+email.toLowerCase());

/* ---- enc1 (устаревшее, слабое) ---- */
const APP=te.encode('YLauncher|chat|v1|8d2f6b1c-5a97-4e0b-b3a4-71c9e2d04f58'),KEYS=Object.create(null);
async function pairKey(a,b){
  a=a.toLowerCase();b=b.toLowerCase();const p=a<=b?a+'|'+b:b+'|'+a;
  if(!KEYS[p]){
    const h=await crypto.subtle.importKey('raw',APP,{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const raw=await crypto.subtle.sign('HMAC',h,te.encode('pair|'+p));
    KEYS[p]=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  }
  return KEYS[p];
}
async function sealV1(other,text){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},await pairKey(me.nick,other),te.encode(text)));
  const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return 'enc1:'+b64(all);
}
async function unsealV1(other,body){
  try{const all=unb64(body.slice(5));
    return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12),tagLength:128},await pairKey(me.nick,other),all.slice(12)))}
  catch(e){return '🔒'}
}

/* ---- enc2: состояние и хранилище ключей ---- */
const E2={mode:'off',nick:'',me:null,gen:0,ready:Promise.resolve(),peers:Object.create(null),keys:Object.create(null),warn:Object.create(null)};
const ECDH={name:'ECDH',namedCurve:'P-256'};
const kidOf=async raw=>hex((await crypto.subtle.digest('SHA-256',raw)).slice(0,8));
const idbOpen=()=>new Promise((ok,no)=>{const r=indexedDB.open('ychat-e2ee',1);r.onupgradeneeded=()=>r.result.createObjectStore('k',{keyPath:'nick'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function idbRun(mode,fn){
  const d=await idbOpen();
  try{return await new Promise((ok,no)=>{const t=d.transaction('k',mode),q=fn(t.objectStore('k'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})}
  finally{d.close()}
}
const idbGet=k=>idbRun('readonly',s=>s.get(k)),idbPut=v=>idbRun('readwrite',s=>s.put(v)),idbDel=k=>idbRun('readwrite',s=>s.delete(k));

/* ---- обёртка приватного ключа паролем ---- */
const wrapAad=n=>te.encode('ychat-e2ee-wrap|'+n);
async function wrapKdf(pass,salt,use){
  const base=await crypto.subtle.importKey('raw',te.encode(String(pass).normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,[use]);
}
async function wrapKey(pass,nick,pk8){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await wrapKdf(pass,salt,'encrypt');
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:wrapAad(nick)},k,pk8));
  const o=new Uint8Array(28+ct.length);o.set(salt);o.set(iv,16);o.set(ct,28);return b64(o);
}
async function unwrapKey(pass,nick,w){
  const a=unb64(w),k=await wrapKdf(pass,a.slice(0,16),'decrypt');
  return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(16,28),additionalData:wrapAad(nick)},k,a.slice(28));
}
async function e2eeNewKey(pass,nick){
  const kp=await crypto.subtle.generateKey(ECDH,true,['deriveBits']);
  const pk8=new Uint8Array(await crypto.subtle.exportKey('pkcs8',kp.privateKey)),pub=new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey));
  const wrapped=await wrapKey(pass,nick,pk8);
  const priv=await crypto.subtle.importKey('pkcs8',pk8,ECDH,false,['deriveBits']);
  pk8.fill(0);
  return{priv,pub:b64(pub),kid:await kidOf(pub),wrapped};
}

/* текст ошибки из ответа сервера (чтобы 400 не был «немым») */
function svErr(r){
  if(!r)return 'Нет ответа сервера';
  if(r.__net)return 'Нет сети';
  if(r.__missing)return 'На сервере нет функций E2EE: выполните sql/ychat_e2ee.sql';
  if(r.status=='auth')return 'Сессия недействительна — войдите заново';
  if(r.status=='invalid')return 'Сервер отклонил ключ (неверный формат)';
  if(r.status=='nonick')return 'Сервер не нашёл ник в ответе ys_state (поля: '+(r.keys||[]).join(', ')+')';
  if(r.status=='error')return 'Ошибка сервера: '+(r.msg||r.code||'?');
  let t='';try{t=JSON.stringify(r)}catch(e){t=String(r)}
  return 'Ошибка: '+t.slice(0,240);
}

/* форма, которая возвращает Promise: true — успех, null — окно закрыли */
function ask(title,fields,okT,fn,note){
  return new Promise(res=>{
    let fin=false,mo;
    const done=v=>{if(fin)return;fin=true;mo.disconnect();res(v)};
    mo=new MutationObserver(()=>{if(!$('frm').classList.contains('show'))done(null)});
    formM(title,fields,okT,async v=>{const er=await fn(v);if(!er)done(true);return er},note);
    mo.observe($('frm'),{attributes:true,attributeFilter:['class']});
  });
}
/* ---- пароль шифрования: генерация, хранение на устройстве, окна ---- */
const PWA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genPw(){const u=crypto.getRandomValues(new Uint8Array(20));let s='';for(let i=0;i<20;i++){s+=PWA[u[i]&31];if(i%4==3&&i<19)s+='-'}return s}
function pwVariants(p){const o=[p],c=p.replace(/[\s-]/g,'').toUpperCase();
  if(c.length==20&&[...c].every(x=>PWA.includes(x))){const f=c.match(/.{4}/g).join('-');if(f!==p)o.push(f)}return o}
const pwKey=n=>n+'#pw';
const getSavedPw=async n=>{try{const r=await idbGet(pwKey(n));return r&&r.pass||null}catch(e){return null}};
const savePw=async(n,p)=>{try{await idbPut({nick:pwKey(n),pass:p})}catch(e){}};

const E2DET=`<div class="e2in">
<h4>Зачем нужен пароль</h4>
<p>Ваши сообщения шифруются ключом, который создаётся на этом устройстве и не покидает его в открытом виде. Чтобы читать переписку и с другого устройства, копия ключа хранится на сервере — только в зашифрованном виде. Пароль шифрования — это то, чем закрыта эта копия.</p>
<h4>Почему это безопасно</h4>
<p>Пароль не отправляется на сервер: ключ шифруется прямо в браузере (PBKDF2, 600&nbsp;000 итераций + AES-256-GCM). Сервер, его администратор или тот, кто получил доступ к базе, видит лишь набор случайных байтов и не может прочитать сообщения.</p>
<p>Созданный автоматически пароль — 20 случайных символов (около 100 бит), подобрать его практически невозможно. Он не связан с паролем аккаунта: утечка одного не раскрывает другое.</p>
<h4>Что важно знать</h4>
<p>Пароль сохраняется на этом устройстве, и его можно посмотреть в разделе «Безопасность», чтобы войти на другом устройстве. Тот, кто получит доступ к вашему открытому браузеру, сможет его увидеть — не оставляйте устройство без присмотра.</p>
<p>Если пароль потерян на всех устройствах, восстановить его нельзя: останется создать новый ключ командой /e2ee-reset, но старые сообщения станут нечитаемыми.</p>
</div>`;
const E2SHORT=`<p>Он закрывает копию вашего ключа шифрования, которая хранится на сервере. Благодаря ей вы сможете читать переписку и на другом устройстве.</p>
<p>Сервер пароль не видит: ключ шифруется в вашем браузере, а без пароля это просто случайные байты.</p>
<p><b>Где его найти:</b> «Безопасность» → «Пароль шифрования» → «Показать пароль». Оттуда его можно скопировать и ввести на новом устройстве.</p>
<p>Если пароль потерян на всех устройствах, восстановить его нельзя — останется создать новый ключ (/e2ee-reset), и старые сообщения станут нечитаемыми.</p>`;
const E2CSS=`
.e2m .e2c{width:min(440px,100%);max-height:92vh;overflow:auto}
.e2m.show .e2c{animation:e2in .32s cubic-bezier(.2,.9,.3,1) both}
.e2m.e2out .e2c{animation:e2out .2s ease-in both}
.e2m.e2out{transition:opacity .2s;opacity:0}
.e2c.e2sk{animation:e2sk .36s both!important}
@keyframes e2in{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
@keyframes e2out{to{opacity:0;transform:translateY(8px) scale(.98)}}
@keyframes e2sk{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes e2up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.e2row{display:flex;gap:6px;align-items:center}.e2row .fi{flex:1;min-width:0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.3px}
.e2row .btn{padding:8px 10px;white-space:nowrap}
.e2more{display:inline-flex;align-items:center;gap:6px;margin:12px 0 0;padding:4px 2px;background:none;border:0;color:inherit;opacity:.8;cursor:pointer;font:inherit;font-size:13px}.e2more:hover{opacity:1}
.e2more svg{width:14px;height:14px;transition:transform .35s cubic-bezier(.2,.9,.3,1)}.e2more.open svg{transform:rotate(180deg)}
.e2det{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .4s cubic-bezier(.2,.9,.3,1),opacity .3s,margin .4s}
.e2det.open{grid-template-rows:1fr;opacity:1;margin-top:8px}
.e2det>.e2in{overflow:hidden;min-height:0;font-size:13px;line-height:1.55}
.e2in h4{margin:10px 0 4px;font-size:13px}.e2in p{margin:0 0 6px;opacity:.88}
.e2det.open .e2in>*{animation:e2up .45s both}
.e2det.open .e2in>*:nth-child(2){animation-delay:.04s}.e2det.open .e2in>*:nth-child(3){animation-delay:.08s}.e2det.open .e2in>*:nth-child(4){animation-delay:.12s}
.e2det.open .e2in>*:nth-child(5){animation-delay:.16s}.e2det.open .e2in>*:nth-child(6){animation-delay:.2s}.e2det.open .e2in>*:nth-child(7){animation-delay:.24s}
.e2vp{overflow:hidden;transition:height .4s cubic-bezier(.2,.9,.3,1)}
.e2track{display:flex;align-items:flex-start;transition:transform .42s cubic-bezier(.2,.9,.3,1)}
.e2track.d{transform:translateX(-100%)}
.e2v{flex:0 0 100%;min-width:0;transition:opacity .3s}.e2v[inert]{opacity:0}
.e2back{background:none;border:0;color:inherit;opacity:.8;cursor:pointer;font:inherit;font-size:13px;padding:2px 0;margin-bottom:6px}.e2back:hover{opacity:1}
.e2s p{margin:0 0 10px;font-size:14px;line-height:1.55;opacity:.92}
.e2track.d .e2s>*{animation:e2up .45s both}
.e2track.d .e2s>*:nth-child(3){animation-delay:.05s}.e2track.d .e2s>*:nth-child(4){animation-delay:.1s}.e2track.d .e2s>*:nth-child(5){animation-delay:.15s}.e2track.d .e2s>*:nth-child(6){animation-delay:.2s}
.e2blk{margin-top:16px;padding-top:14px;border-top:1px solid rgba(127,127,127,.25)}
.e2val{display:grid;grid-template-rows:0fr;opacity:0;filter:blur(8px);transition:grid-template-rows .35s cubic-bezier(.2,.9,.3,1),opacity .3s,filter .35s,margin .35s}
.e2val.open{grid-template-rows:1fr;opacity:1;filter:none;margin:10px 0}
.e2val>div{overflow:hidden;min-height:0}.e2val code{display:block;padding:10px 12px;border-radius:10px;background:rgba(127,127,127,.15);font:14px ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-all;user-select:all}
.e2bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
@media (prefers-reduced-motion:reduce){.e2m *,.e2blk *{animation:none!important;transition:none!important}}`;
const E2CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function e2css(){if(document.getElementById('e2css'))return;const st=document.createElement('style');st.id='e2css';st.textContent=E2CSS;document.head.appendChild(st)}
function e2Toggle(btn,det){const o=!det.classList.contains('open');det.classList.toggle('open',o);btn.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);if(o)setTimeout(()=>{const c=btn.closest('.e2c');if(c)c.scrollTo({top:c.scrollHeight,behavior:'smooth'})},120)}
/* окно: Promise true — успех, null — закрыли. «Подробнее» плавно переключает на второй экран */
function e2Dialog(o){
  e2css();
  return new Promise(res=>{
    const m=document.createElement('div');m.className='modal e2m';
    m.innerHTML=`<div class="card e2c" role="dialog" aria-modal="true"><div class="e2vp"><div class="e2track">
      <div class="e2v" id="e2v1">
        <h3>${o.title}</h3><div class="nt">${o.intro}</div>
        <label class="lb" for="e2p">${o.label}</label>
        <div class="e2row"><input class="fi" id="e2p" type="${o.create?'text':'password'}" autocomplete="off" spellcheck="false" autocapitalize="off" value="${esc(o.value||'')}">
          ${o.create?'<button class="btn g" type="button" data-e2="gen" title="Создать новый пароль">Новый</button><button class="btn g" type="button" data-e2="cp">Копировать</button>':'<button class="btn g" type="button" data-e2="eye">Показать</button>'}</div>
        <button class="e2more" type="button" data-e2="more"><span>Подробнее</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(-90deg)"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="er"></div>
        <div class="acts"><button class="btn g" type="button" data-e2="cancel">${o.cancelT||'Отмена'}</button><button class="btn" type="button" data-e2="ok">${o.okT}</button></div>
      </div>
      <div class="e2v e2s" id="e2v2" inert>
        <button class="e2back" type="button" data-e2="back">‹ Назад</button>
        <h3>Зачем нужен пароль шифрования</h3>
        ${E2SHORT}
        <div class="acts"><button class="btn" type="button" data-e2="back">Понятно</button></div>
      </div></div></div></div>`;
    document.body.appendChild(m);
    const q=s=>m.querySelector(s),inp=q('#e2p'),card=q('.e2c'),vp=q('.e2vp'),tr=q('.e2track'),v1=q('#e2v1'),v2=q('#e2v2');
    let fin=false,mo,det=false;
    const setH=()=>{vp.style.height=(det?v2:v1).scrollHeight+'px'};
    const ro=window.ResizeObserver?new ResizeObserver(setH):null;if(ro){ro.observe(v1);ro.observe(v2)}
    const view=d=>{det=d;tr.classList.toggle('d',d);v1.inert=d;v2.inert=!d;setH();setTimeout(()=>{(d?q('.e2s [data-e2=back]'):inp).focus({preventScroll:true})},260)};
    const kd=e=>{if(e.key=='Escape'){e.preventDefault();e.stopPropagation();det?view(false):close(null)}};
    const close=v=>{if(fin)return;fin=true;if(mo)mo.disconnect();if(ro)ro.disconnect();document.removeEventListener('keydown',kd,true);m.classList.add('e2out');setTimeout(()=>{m.classList.remove('show');m.remove()},220);res(v)};
    const go=async()=>{const b=q('[data-e2=ok]'),er=q('.er');er.textContent='';b.disabled=true;let e='';
      try{e=await o.onOk(inp.value.trim())}catch(x){e='Ошибка: '+x.message}
      b.disabled=false;
      if(e){er.textContent=e;card.classList.remove('e2sk');void card.offsetWidth;card.classList.add('e2sk')}else close(true)};
    m.addEventListener('click',e=>{const t=e.target.closest('[data-e2]');if(!t)return;const a=t.dataset.e2;
      if(a=='more')view(true);else if(a=='back')view(false);
      else if(a=='gen'){inp.value=genPw();q('.er').textContent=''}
      else if(a=='cp'){navigator.clipboard.writeText(inp.value).then(()=>{t.textContent='Скопировано';setTimeout(()=>t.textContent='Копировать',1300)}).catch(()=>{})}
      else if(a=='eye'){const h=inp.type=='password';inp.type=h?'text':'password';t.textContent=h?'Скрыть':'Показать'}
      else if(a=='ok')go();else if(a=='cancel')close(null)});
    inp.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();go()}});
    document.addEventListener('keydown',kd,true);
    requestAnimationFrame(()=>{m.classList.add('show');setH();mo=new MutationObserver(()=>{if(!m.classList.contains('show')&&!fin)close(null)});mo.observe(m,{attributes:true,attributeFilter:['class']});inp.focus({preventScroll:true});if(o.create)inp.select()});
  });
}
async function e2eeCreateWith(tk,gen,pass,nick){
  const live=()=>gen===E2.gen&&me&&me.token==tk;
  const k=await e2eeNewKey(pass,nick);
  const rr=await rpc('ys_pubkey_set',{p_token:tk,p_pub:k.pub,p_wrapped:k.wrapped});
  if(!rr||rr.status!='ok')return svErr(rr);
  try{await idbPut({nick,priv:k.priv,pub:k.pub,kid:k.kid})}catch(x){}
  await savePw(nick,pass);
  if(live()){E2.me={priv:k.priv,pub:k.pub,kid:k.kid};E2.mode='on';E2.keys=Object.create(null);E2.peers=Object.create(null)}
  return '';
}
function e2eeCreateFlow(tk,gen){
  const nick=nk();
  return e2Dialog({create:1,title:'Включить сквозное шифрование',
    intro:'Чтобы читать переписку на других устройствах, ключ шифрования хранится на сервере под этим паролем. Мы создали надёжный пароль за вас — его можно заменить своим. Позже он всегда доступен в разделе «Безопасность».',
    label:'Пароль шифрования',value:genPw(),okT:'Включить',cancelT:'Позже',
    onOk:async p=>{if(p.length<10)return 'Пароль слишком короткий (минимум 10 символов)';return e2eeCreateWith(tk,gen,p,nick)}});
}
async function e2eeRun(tk,gen){
  const live=()=>gen===E2.gen&&me&&me.token==tk,nick=nk();
  if(!hasCrypto||!window.indexedDB){E2.mode='legacy';return}
  let rec=null;try{rec=await idbGet(nick)}catch(e){}
  let r;
  for(let i=0;i<4;i++){r=await rpc('ys_pubkey_get',{p_token:tk,p_nick:me.nick});if(!r||!r.__net)break;await sleep(1500*(i+1));if(!live())return}
  if(!live())return;
  if(r&&r.__missing){E2.mode='legacy';toast('Сервер без поддержки E2EE: выполните sql/ychat_e2ee.sql');return}
  if(r&&r.status=='auth')return;
  if(r&&!r.__net&&!['ok','none'].includes(r.status)){toast(svErr(r));return}
  const has=!!(r&&r.status=='ok'&&r.pub),none=!!(r&&r.status=='none');
  if(!has&&!none){if(rec){E2.me={priv:rec.priv,pub:rec.pub,kid:rec.kid};E2.mode='on'}return}
  if(has&&rec&&rec.pub===r.pub){E2.me={priv:rec.priv,pub:rec.pub,kid:rec.kid};E2.mode='on';return}
  if(rec)idbDel(nick).catch(()=>{});
  if(has&&r.wrapped){
    const open=async pass=>{   // '' — успех, иначе текст ошибки
      let pk8,priv,used;
      for(const v of pwVariants(pass)){try{pk8=await unwrapKey(v,nick,r.wrapped);used=v;break}catch(e){}}
      if(!pk8)return 'Неверный пароль шифрования';
      try{priv=await crypto.subtle.importKey('pkcs8',pk8,ECDH,false,['deriveBits'])}catch(e){return 'Ключ повреждён'}
      new Uint8Array(pk8).fill(0);
      const k={priv,pub:r.pub,kid:await kidOf(unb64(r.pub))};
      try{await idbPut({nick,priv:k.priv,pub:k.pub,kid:k.kid})}catch(e){}
      await savePw(nick,used);
      if(live()){E2.me=k;E2.mode='on'}
      return '';
    };
    const sp=await getSavedPw(nick);
    const silent=sp?(await open(sp))==='':false;   // пароль уже сохранён на этом устройстве — окно не нужно
    if(!silent)await e2Dialog({title:'Разблокировать шифрование',
      intro:'Введите пароль шифрования, заданный при включении E2EE. Если вы входите с нового устройства — откройте «Безопасность → Пароль шифрования» на старом и скопируйте его оттуда.',
      label:'Пароль шифрования',okT:'Разблокировать',cancelT:'Позже',onOk:p=>open(p)});
  }else await e2eeCreateFlow(tk,gen);
  if(live()&&E2.mode!='on')toast('Шифрование не разблокировано: новые сообщения пойдут по слабой схеме. Перезагрузите страницу, чтобы повторить.');
}
function e2eeInit(){
  let done;E2.ready=new Promise(r=>done=r);
  const gen=++E2.gen;
  E2.nick=nk();E2.mode='init';E2.me=null;E2.peers=Object.create(null);E2.keys=Object.create(null);E2.warn=Object.create(null);
  if(!me)return done();
  e2eeRun(me.token,gen).catch(()=>{}).finally(()=>{if(gen===E2.gen&&E2.mode=='init')E2.mode='locked';done()});
}
async function e2eeReset(){
  if(!me||!hasCrypto)return;
  if(!confirm('Создать новые ключи шифрования? Старые сообщения станут нечитаемыми.'))return;
  await E2.ready;
  if(await e2eeCreateFlow(me.token,E2.gen)){toast('Новый ключ создан');setTimeout(()=>location.reload(),800)}
}

/* ---- ключи собеседников: закрепление (TOFU) ---- */
async function peerKey(n,interactive){
  const k=String(n).toLowerCase(),c=E2.peers[k];
  if(c&&Date.now()-c.t<60000&&(!c.bad||!interactive))return c;
  const r=await rpc('ys_pubkey_get',{p_token:me.token,p_nick:n});
  if(!r||bad(r)||(r.status!='ok'&&r.status!='none')){if(c&&!c.bad)return c;throw new Error('net')}
  const pins=lsj('ychat.pins.'+nk(),{})||{};
  if(r.status=='none'||!r.pub){
    if(pins[k])throw new Error('keymissing');   // раньше ключ был — не даём тихо понизить защиту
    return E2.peers[k]={none:true,t:Date.now()};
  }
  let raw;try{raw=unb64(r.pub)}catch(e){throw new Error('badkey')}
  if(raw.length!=65||raw[0]!=4)throw new Error('badkey');
  const kid=await kidOf(raw);
  if(pins[k]&&pins[k]!==kid){
    if(!interactive)return E2.peers[k]={bad:true,kid,t:Date.now()};
    if(!confirm('Ключ шифрования @'+n+' изменился (новое устройство или подмена на сервере).\nСверьте код командой /safety другим каналом.\n\nДоверять новому ключу?'))throw new Error('keychg');
  }
  pins[k]=kid;lss('ychat.pins.'+nk(),pins);
  const pub=await crypto.subtle.importKey('raw',raw,ECDH,false,[]);
  return E2.peers[k]={pub,kid,raw:r.pub,t:Date.now()};
}
async function shared(pk){
  const id=E2.me.kid+'|'+pk.kid;
  if(E2.keys[id])return E2.keys[id];
  const bits=await crypto.subtle.deriveBits({name:'ECDH',public:pk.pub},E2.me.priv,256);
  const hk=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
  return E2.keys[id]=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:te.encode('ychat-e2ee-v2'),info:te.encode('msg|'+[E2.me.kid,pk.kid].sort().join('|'))},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function safetyNumber(n){
  await E2.ready;
  if(!E2.me)return '';
  const pk=await peerKey(n,true);if(!pk||pk.none)return '';
  const p=[E2.me.pub,pk.raw].sort(),h=new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('ychat-safety|'+p[0]+'|'+p[1])));
  return [0,1,2,3,4,5].map(i=>String(((h[i*2]<<8)|h[i*2+1])%100000).padStart(5,'0')).join(' ');
}

/* ---- публичный интерфейс ---- */
async function seal(other,text){
  await E2.ready;
  const k=String(other).toLowerCase();let none=false;
  if(E2.mode=='on'&&E2.me&&E2.nick==nk()){
    let pk;
    try{pk=await peerKey(other,true)}catch(e){
      toast(e.message=='keychg'?'Отправка отменена: ключ собеседника не подтверждён':e.message=='keymissing'?'У собеседника пропал ключ шифрования — отправка отменена (возможна подмена на сервере)':'Не удалось получить ключ шифрования собеседника');
      throw e;
    }
    if(pk&&pk.pub&&!pk.bad){
      const iv=crypto.getRandomValues(new Uint8Array(12)),aad=te.encode(`ychat2|${nk()}|${k}|${E2.me.kid}|${pk.kid}`);
      const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128,additionalData:aad},await shared(pk),te.encode(text)));
      const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);
      return `enc2:${E2.me.kid}:${pk.kid}:${b64(all)}`;
    }
    none=true;
  }
  if(!E2.warn[k]){E2.warn[k]=1;toast(none?'@'+other+' ещё не включил(а) сквозное шифрование — сообщения защищены слабее':'Сквозное шифрование не активно на этом устройстве — защита слабая')}
  return sealV1(other,text);
}
async function unseal2(other,body){
  try{
    await E2.ready;
    if(!E2.me||E2.nick!=nk())return '🔒';
    const q=body.split(':'),skid=q[1],rkid=q[2],ct=q[3];
    if(!skid||!rkid||!ct)return '🔒';
    const mineS=skid===E2.me.kid,mineR=rkid===E2.me.kid;
    if(!mineS&&!mineR)return '🔒';
    const pk=await peerKey(other,false);
    if(pk&&pk.bad){const w='c'+String(other).toLowerCase();if(!E2.warn[w]){E2.warn[w]=1;toast('Ключ @'+other+' изменился — отправьте сообщение, чтобы подтвердить его')}return '🔒⚠'}
    if(!pk||!pk.pub||pk.kid!==(mineS?rkid:skid))return '🔒';
    const a=unb64(ct),o=String(other).toLowerCase(),snd=mineS?nk():o,rcp=mineS?o:nk();
    return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),tagLength:128,additionalData:te.encode(`ychat2|${snd}|${rcp}|${skid}|${rkid}`)},await shared(pk),a.slice(12)));
  }catch(e){return '🔒'}
}
async function unseal(other,body){
  if(body==null)return '';
  if(body.startsWith('enc2:'))return unseal2(other,body);
  if(body.startsWith('enc1:'))return unsealV1(other,body);
  return body;
}

/* ---- «Безопасность → Пароль шифрования»: HTML вставляется шаблоном в 80-security.js, события — здесь ---- */
let e2Timer=0;
function e2SecHtml(){
  e2css();
  return `<div class="e2blk" id="e2pwBlk"><h4>Пароль шифрования</h4>
    <div class="nt">Нужен, чтобы читать переписку на другом устройстве: войдите в аккаунт там и введите этот пароль.</div>
    <div class="e2val"><div><code id="e2pv"></code></div></div>
    <div class="e2bt"><button class="btn g sm" type="button" data-e2s="show">Показать пароль</button><button class="btn g sm" type="button" data-e2s="cp" style="display:none">Копировать</button></div>
    <button class="e2more" type="button" data-e2s="more" aria-expanded="false"><span>Подробнее</span>${E2CHEV}</button>
    <div class="e2det">${E2DET}</div></div>`;
}
function e2SecHide(){clearTimeout(e2Timer);const v=document.querySelector('#e2pwBlk .e2val'),s=document.querySelector('#e2pwBlk [data-e2s=show]'),c=document.querySelector('#e2pwBlk [data-e2s=cp]');
  if(v)v.classList.remove('open');if(s)s.textContent='Показать пароль';if(c)c.style.display='none';
  setTimeout(()=>{const p=document.getElementById('e2pv');if(p)p.textContent=''},350)}
(function e2SecInit(){
  const sec=document.getElementById('sec'),body=document.getElementById('secBody');if(!sec||!body)return;
  new MutationObserver(()=>{if(!sec.classList.contains('show'))e2SecHide()}).observe(sec,{attributes:true,attributeFilter:['class']});
  body.addEventListener('click',async e=>{const t=e.target.closest('[data-e2s]');if(!t)return;const a=t.dataset.e2s,blk=t.closest('#e2pwBlk');if(!blk)return;
    if(a=='more'){e2Toggle(t,blk.querySelector('.e2det'));return}
    const v=blk.querySelector('.e2val'),p=blk.querySelector('#e2pv'),cp=blk.querySelector('[data-e2s=cp]'),sh=blk.querySelector('[data-e2s=show]');
    if(a=='cp'){try{await navigator.clipboard.writeText(p.textContent);cp.textContent='Скопировано';setTimeout(()=>cp.textContent='Копировать',1300)}catch(x){}return}
    if(v.classList.contains('open')){e2SecHide();return}
    if(!me||E2.mode!='on'){toast('Шифрование не включено или не разблокировано на этом устройстве');return}
    const pw=await getSavedPw(nk());
    p.textContent=pw||'Пароль на этом устройстве не сохранён (ключ создан до обновления). Это пароль, который вы вводили при включении шифрования; если его нет — создайте новый ключ командой /e2ee-reset.';
    v.classList.add('open');sh.textContent='Скрыть';cp.style.display=pw?'':'none';
    clearTimeout(e2Timer);e2Timer=setTimeout(e2SecHide,30000);
  });
})();
