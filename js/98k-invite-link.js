'use strict';
/* Приглашение на сервер по ссылке (как в Discord): https://сайт/#join=КОД&e=СРОК
   Срок действия выбирается в Настройки сервера → Приглашения и проверяется при открытии ссылки. */
const IVD=[1800,3600,21600,43200,86400,604800,0];
/* 0 сроки, 1 подсказка, 2 «срок действия», 3 «до», 4 бессрочно, 5 копировать ссылку, 6 копировать код, 7 новая ссылка, 8 ссылка скопирована, 9 код скопирован, 10 заголовок, 11 вопрос, 12 вступить, 13 истекла, 14 уже на сервере, 15 код не найден */
const IVT={
ru:[['30 минут','1 час','6 часов','12 часов','1 день','7 дней','Никогда'],'Отправьте ссылку другу — он откроет её и вступит на сервер.','Срок действия ссылки','Действует до ','Бессрочная ссылка','Скопировать ссылку','Скопировать код','Новая ссылка','Ссылка скопирована','Код скопирован','Приглашение на сервер','Вас пригласили на сервер. Вступить?','Вступить','Ссылка-приглашение истекла','Вы уже на этом сервере','Код не найден'],
uk:[['30 хвилин','1 година','6 годин','12 годин','1 день','7 днів','Ніколи'],'Надішліть посилання другові — він відкриє його й вступить на сервер.','Термін дії посилання','Діє до ','Безстрокове посилання','Копіювати посилання','Копіювати код','Нове посилання','Посилання скопійовано','Код скопійовано','Запрошення на сервер','Вас запросили на сервер. Вступити?','Вступити','Посилання-запрошення прострочене','Ви вже на цьому сервері','Код не знайдено'],
en:[['30 minutes','1 hour','6 hours','12 hours','1 day','7 days','Never'],'Send the link to a friend — they open it and join the server.','Link expires after','Valid until ','Never expires','Copy link','Copy code','New link','Link copied','Code copied','Server invitation','You’ve been invited to a server. Join?','Join','The invite link has expired','You’re already on this server','Code not found'],
pl:[['30 minut','1 godzina','6 godzin','12 godzin','1 dzień','7 dni','Nigdy'],'Wyślij link znajomemu — otworzy go i dołączy do serwera.','Ważność linku','Ważny do ','Bezterminowy link','Kopiuj link','Kopiuj kod','Nowy link','Skopiowano link','Skopiowano kod','Zaproszenie na serwer','Zaproszono Cię na serwer. Dołączyć?','Dołącz','Link z zaproszeniem wygasł','Jesteś już na tym serwerze','Nie znaleziono kodu'],
de:[['30 Minuten','1 Stunde','6 Stunden','12 Stunden','1 Tag','7 Tage','Nie'],'Schick den Link an einen Freund – er öffnet ihn und tritt dem Server bei.','Gültigkeit des Links','Gültig bis ','Unbegrenzter Link','Link kopieren','Code kopieren','Neuer Link','Link kopiert','Code kopiert','Server-Einladung','Du wurdest zu einem Server eingeladen. Beitreten?','Beitreten','Der Einladungslink ist abgelaufen','Du bist schon auf diesem Server','Code nicht gefunden'],
es:[['30 minutos','1 hora','6 horas','12 horas','1 día','7 días','Nunca'],'Envía el enlace a un amigo: lo abrirá y se unirá al servidor.','Caducidad del enlace','Válido hasta ','Enlace sin caducidad','Copiar enlace','Copiar código','Nuevo enlace','Enlace copiado','Código copiado','Invitación al servidor','Te han invitado a un servidor. ¿Unirte?','Unirse','El enlace de invitación ha caducado','Ya estás en este servidor','Código no encontrado'],
tr:[['30 dakika','1 saat','6 saat','12 saat','1 gün','7 gün','Asla'],'Bağlantıyı bir arkadaşına gönder — açıp sunucuya katılır.','Bağlantı süresi','Geçerlilik: ','Süresiz bağlantı','Bağlantıyı kopyala','Kodu kopyala','Yeni bağlantı','Bağlantı kopyalandı','Kod kopyalandı','Sunucu daveti','Bir sunucuya davet edildin. Katılmak ister misin?','Katıl','Davet bağlantısının süresi doldu','Zaten bu sunucudasın','Kod bulunamadı']};
const ivT=()=>IVT[LANG]||IVT.en;
let IVK=604800,IVG=null,ivBusy=false;
try{const v=+localStorage.getItem('ychat.ivd');if(IVD.includes(v))IVK=v}catch(e){}

/* ссылка: срок фиксируется в момент создания и не «уезжает» при перерисовке */
function ivLink(g){
  if(!IVG||IVG.c!=g.inv||IVG.d!=IVK)IVG={c:g.inv,d:IVK,e:IVK?Math.floor(Date.now()/1000)+IVK:0};
  return location.href.split('#')[0].split('?')[0]+'#join='+encodeURIComponent(g.inv)+(IVG.e?'&e='+IVG.e.toString(36):'');
}

/* вкладка «Приглашения» */
{const r0=gsRender;gsRender=function(){
  r0.apply(this,arguments);
  const g=gCur(),b=$('gsBody'),box=b&&b.querySelector('.gsb');if(!g||GST!='inv'||!box)return;
  const lk=ivLink(g),T=ivT();
  box.innerHTML=`<div class="nt">${T[1]}</div><code class="k" style="display:block;font-size:13px;text-align:center;padding:12px;word-break:break-all;user-select:all">${esc(lk)}</code>`
    +`<div class="nt" style="margin-top:10px">${IVG.e?T[3]+esc(new Date(IVG.e*1000).toLocaleString(langInfo(LANG).loc,{dateStyle:'short',timeStyle:'short'})):T[4]}</div>`
    +`<h4>${T[2]}</h4><div class="sw">${IVD.map((d,i)=>`<button class="chip2 ${d==IVK?'on':''}" data-a="ivDur" data-n="${d}">${T[0][i]}</button>`).join('')}</div>`
    +`<div class="acts"><button class="btn" data-a="ivCopy">${T[5]}</button><button class="btn g" data-a="ginv">${T[6]}</button><button class="btn g" data-a="ivNew">${T[7]}</button></div>`;
}}
Object.assign(ACT,{
  ivDur:n=>{IVK=+n;try{localStorage.setItem('ychat.ivd',String(IVK))}catch(e){}IVG=null;gsRender()},
  ivNew:()=>{IVG=null;gsRender()},
  ivCopy:()=>{const g=gCur();if(!g)return;const l=ivLink(g);
    (navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast(ivT()[8]),()=>toast(l))}
});

/* открытие ссылки: запоминаем приглашение до входа в аккаунт */
function ivTake(){try{
  const h=location.hash.replace(/^#/,'');if(!/^join=/.test(h))return;
  const p=new URLSearchParams(h),c=(p.get('join')||'').trim(),e=parseInt(p.get('e')||'0',36)||0;
  history.replaceState(null,'',location.pathname+location.search);
  if(/^[\w-]{1,16}$/.test(c))sessionStorage.setItem('ychat.pj',JSON.stringify({c,e}));
}catch(e){}}
ivTake();addEventListener('hashchange',ivTake);
setInterval(async()=>{
  if(ivBusy||!me||document.getElementById('langGate')||$('frm').classList.contains('show'))return;
  let p=null;try{p=JSON.parse(sessionStorage.getItem('ychat.pj')||'null')}catch(e){}
  if(!p)return;ivBusy=true;sessionStorage.removeItem('ychat.pj');
  try{
    const T=ivT();
    if(p.e&&Date.now()/1000>p.e)return toast(T[13]);
    await srvLoad();const have=GS.find(s=>s.inv==p.c);
    if(have){curG=have.id;curC=0;toast(T[14]);return ACT.srv()}
    formM(T[10],[],T[12],async()=>{
      const r=await rpc('sv_join',{p_token:me.token,p_code:p.c}),e=chk(r);
      if(e)return r&&r.status=='not_found'?T[15]:e;
      curG=r.id;curC=0;await ACT.srv();return '';
    },T[11]);
  }finally{ivBusy=false}
},800);
