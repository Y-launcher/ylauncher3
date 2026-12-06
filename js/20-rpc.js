/* ------------------------------------------------------------ RPC */
async function rpc(fn,body,jwt){
  try{
    const s=JSON.stringify(body||{}),r=await fetch(`${DB_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:Object.assign({apikey:DB_KEY,'Content-Type':'application/json',Accept:'application/json'},jwt?{Authorization:'Bearer '+jwt}:{}),body:s,keepalive:s.length<60000,signal:(window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(20000):undefined)});
    const t=await r.text();
    if(!r.ok){if(r.status==404&&t.includes('PGRST202'))return{__missing:fn};return{__err:r.status}}
    return t?JSON.parse(t):null;
  }catch(e){return{__net:1}}
}
const bad=r=>!r||r.__net||r.__err||r.__missing||r.__cf;
function fail(r){
  if(!r||r.__net)return 'Нет связи с сервером';
  if(r.__missing)return 'На сервере не установлена функция '+r.__missing+'. Выполните нужный supabase_*.sql в SQL Editor.';
  if(r.__err)return (r.__err==401||r.__err==403)?'Сервер отказал в доступе ('+r.__err+'): в базе не выданы права на функцию — выполните ychat_full.sql':'Ошибка сервера ('+r.__err+')';
  return '';
}
const ST={captcha:'Проверка на бота не пройдена — повторите попытку',auth:'Сессия истекла — войдите заново',locked:'Слишком много попыток. Подождите 15 минут',bad_password:'Неверный пароль',bad_code:'Неверный код',invalid:'Некорректные данные',exists:'Уже включено',not_found:'Не найдено',rate:'Слишком часто, подождите',not_friends:'Вы не друзья',self:'Это вы сами',no_user:'Пользователь с таким ником не найден',already:'Уже в друзьях или запрос уже отправлен',error:'Ошибка'};
/* общий разбор ответа: '' = успех, иначе текст ошибки */
function chk(r){
  const f=fail(r);if(f)return f;
  const s=typeof r=='string'?r:(r&&r.status);
  if(s=='ok'||s=='accepted')return '';
  if(s=='auth')sessionLost();
  return ST[s]||('Ошибка: '+s);
}
