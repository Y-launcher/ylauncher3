'use strict';
const ALLOW_FRAME=false; // true — только если YChat сознательно встраивается в iframe лаунчера
if(!ALLOW_FRAME&&window.top!==window.self){document.documentElement.innerHTML='<body style="font:16px sans-serif;padding:24px">YChat нельзя открывать во фрейме (защита от кликджекинга).</body>';throw new Error('framed')}
/* ============================================================ подключение к базе
   Проект Supabase YChat. Нужны supabase_ychat_base.sql → _security.sql → _calls.sql.
   Это ПУБЛИЧНЫЙ ключ, он безопасен в клиенте. Секретный service_role сюда класть нельзя. */
const DB_URL='https://kwseeoiudkhubugfjayr.supabase.co';
const DB_KEY='sb_publishable_1cG8MsmQggXv2tpCrWFYmQ_kABovdno';
/* Для звонков за строгим NAT нужен TURN-сервер. Добавьте свой: {urls:'turn:host:3478',username:'..',credential:'..'} */
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
try{const T=JSON.parse(localStorage.getItem('ychat.turn')||'null');if(T&&T.u)ICE.push({urls:T.u,username:T.n||'',credential:T.c||''})}catch(e){}
const HAS_TURN=ICE.some(x=>/^turns?:/i.test(String(x.urls))),RELAY_ONLY=true; // с TURN весь звук идёт через сервер и IP собеседников не раскрываются

