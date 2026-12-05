'use strict';
const ALLOW_FRAME=false; // true — только если YChat сознательно встраивается в iframe лаунчера
if(!ALLOW_FRAME&&window.top!==window.self){document.documentElement.innerHTML='<body style="font:16px sans-serif;padding:24px">YChat нельзя открывать во фрейме (защита от кликджекинга).</body>';throw new Error('framed')}
/* ============================================================ подключение к базе
   Проект Supabase YChat. Нужны supabase_ychat_base.sql → _security.sql → _calls.sql → ychat_e2ee.sql.
   Это ПУБЛИЧНЫЙ ключ, он безопасен в клиенте. Секретный service_role сюда класть нельзя. */
const DB_URL='https://kwseeoiudkhubugfjayr.supabase.co';
const DB_KEY='sb_publishable_1cG8MsmQggXv2tpCrWFYmQ_kABovdno';

/* ============================================================ TURN (скрытие IP)
   Временные учётные данные выдаёт воркер; постоянных секретов в клиенте нет.
   Используются ТОЛЬКО turn:/turns: серверы и iceTransportPolicy:'relay' — прямого P2P нет. */
const TURN_URL='https://ychatauth.konstantinsereda05.workers.dev/turn-credentials';
const HAS_TURN=true,RELAY_ONLY=true;
let iceC=null,iceP=null;
function turnOnly(raw){
  let l=raw&&!Array.isArray(raw)&&raw.iceServers!==undefined?raw.iceServers:raw;
  if(!Array.isArray(l))l=l?[l]:[];
  const out=[];
  for(const s of l){
    if(!s||!s.username||!s.credential)continue;
    const u=(Array.isArray(s.urls)?s.urls:[s.urls||s.url]).filter(x=>typeof x=='string'&&/^turns?:/i.test(x)&&!/:53(\?|$)/.test(x));
    if(u.length)out.push({urls:u,username:String(s.username),credential:String(s.credential)});
  }
  return out;
}
async function turnFetch(method){
  return fetch(TURN_URL,{method,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'application/json'},signal:(window.AbortSignal&&AbortSignal.timeout)?AbortSignal.timeout(8000):undefined});
}
function iceWhy(e){
  const m=String(e&&e.message||e);console.warn('[TURN]',e);
  if(/^turn \d+/.test(m))return 'воркер ответил '+m.slice(5)+' (проверьте URL и что воркер развёрнут)';
  if(m=='turn empty')return 'воркер не вернул turn:/turns: серверы с username и credential';
  if(e&&(e.name=='TimeoutError'||e.name=='AbortError'))return 'воркер не ответил за 8 секунд';
  if(e&&e.name=='SyntaxError')return 'воркер вернул не JSON';
  return 'запрос заблокирован: добавьте домен воркера в connect-src (CSP) в index.html или включите CORS на воркере';
}
function getIce(force){
  if(!force&&iceC&&iceC.exp>Date.now())return Promise.resolve(iceC.s);
  if(iceP)return iceP;
  const q=iceP=(async()=>{
    let r=await turnFetch('GET');
    if(r.status==405)r=await turnFetch('POST');
    if(!r.ok)throw new Error('turn '+r.status);
    const s=turnOnly(await r.json());
    if(!s.length)throw new Error('turn empty');
    iceC={s,exp:Date.now()+5*60*1000};
    return s;
  })();
  q.then(()=>{iceP=null},()=>{iceP=null});
  return q;
}
