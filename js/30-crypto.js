/* ------------------------------------------------------------ криптография (совместима с лаунчером) */
const hasCrypto=!!(window.crypto&&crypto.subtle);
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>btoa(String.fromCharCode(...u)),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function derive(pw,salt){
  const k=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode(salt),iterations:120000},k,256));
}
const acctHash=(email,pw)=>derive(pw,'ylauncher-account:'+email.toLowerCase());   // как derive() в лаунчере
const cloudHash=(email,pw)=>derive(pw,'ylauncher-cloud:'+email.toLowerCase());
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
async function seal(other,text){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},await pairKey(me.nick,other),te.encode(text)));
  const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return 'enc1:'+b64(all);
}
async function unseal(other,body){
  if(body==null)return '';if(!body.startsWith('enc1:'))return body;
  try{const all=unb64(body.slice(5));
    return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12),tagLength:128},await pairKey(me.nick,other),all.slice(12)))}
  catch(e){return '🔒'}
}

