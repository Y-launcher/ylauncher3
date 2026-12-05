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
function e2eeCreateFlow(tk,gen){
  const nick=nk(),live=()=>gen===E2.gen&&me&&me.token==tk;
  return ask('Включить сквозное шифрование',[{k:'p',l:'Пароль шифрования (минимум 10 символов)',t:'password'},{k:'p2',l:'Повторите пароль',t:'password'}],'Включить',async v=>{
    if(v.p.length<10)return 'Пароль слишком короткий (минимум 10 символов)';
    if(v.p!==v.p2)return 'Пароли не совпадают';
    const k=await e2eeNewKey(v.p,nick);
    const rr=await rpc('ys_pubkey_set',{p_token:tk,p_pub:k.pub,p_wrapped:k.wrapped});
    if(!rr||rr.status!='ok')return svErr(rr);
    try{await idbPut({nick,priv:k.priv,pub:k.pub,kid:k.kid})}catch(x){}
    if(live()){E2.me={priv:k.priv,pub:k.pub,kid:k.kid};E2.mode='on';E2.keys=Object.create(null);E2.peers=Object.create(null)}
    return '';
  },'Ключ создаётся на этом устройстве. На сервер уходит только публичный ключ и приватный, зашифрованный этим паролем. Пароль нужен для входа с нового устройства; <b>восстановить его нельзя</b>.');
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
    await ask('Разблокировать шифрование',[{k:'p',l:'Пароль шифрования',t:'password'}],'Разблокировать',async v=>{
      let pk8,priv;
      try{pk8=await unwrapKey(v.p,nick,r.wrapped)}catch(e){return 'Неверный пароль шифрования'}
      try{priv=await crypto.subtle.importKey('pkcs8',pk8,ECDH,false,['deriveBits'])}catch(e){return 'Ключ повреждён'}
      new Uint8Array(pk8).fill(0);
      const k={priv,pub:r.pub,kid:await kidOf(unb64(r.pub))};
      try{await idbPut({nick,priv:k.priv,pub:k.pub,kid:k.kid})}catch(e){}
      if(live()){E2.me=k;E2.mode='on'}
      return '';
    },'Введите пароль шифрования, заданный при включении E2EE. Ключ расшифруется только на этом устройстве.');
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