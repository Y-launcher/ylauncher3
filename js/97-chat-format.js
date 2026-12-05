/* ============================================================ v0.3: официальный чат */
/* ============================================================ v0.6 */
/* --- код защиты звонка: хэш DTLS-отпечатков обеих сторон. У честных собеседников коды одинаковы;
       если сигнальный сервер подменил отпечатки (MITM), коды разойдутся --- */
const SAFE=['🐶','🐱','🦊','🐼','🐸','🐵','🦁','🐯','🐮','🐷','🐰','🐻','🐨','🐙','🦋','🐢','🌵','🌲','🍀','🌸','🌻','🍎','🍋','🍇','🍓','🍉','🍕','🍔','🍩','🍪','☕','🎈','🎲','🎸','🎧','🎯','⚽','🏀','🚗','🚀','✈️','⛵','🚲','🏠','⏰','🔑','💡','📷','📚','🎁','💎','🔔','🌙','☀️','⭐','🔥','💧','❄️','🌈','⚡','🌍','🍄','🦄','🐝'];
const fpOf=d=>{const m=d&&d.sdp&&d.sdp.match(/a=fingerprint:\S+ ([0-9A-Fa-f:]+)/);return m?m[1].toUpperCase():''};
async function safetyCode(pc){
  try{const a=fpOf(pc.localDescription),b=fpOf(pc.remoteDescription);if(!a||!b||!hasCrypto)return '';
    const p=a<b?[a,b]:[b,a],h=new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('ychat-call-code|'+p[0]+'|'+p[1])));
    return [0,1,2,3,4].map(i=>SAFE[h[i]&63]).join(' ')}catch(e){return ''}
}

/* --- черновики --- */
const DRAFT=Object.create(null);
function saveDraft(){if(cur&&$('in'))DRAFT[String(cur).toLowerCase()]=$('in').value}
function loadDraft(){if($('in'))$('in').value=cur?(DRAFT[String(cur).toLowerCase()]||''):''}

/* --- форматирование: **жирный** *курсив* ~~зачёркнутый~~ `код` ||спойлер|| (всё поверх esc(), HTML из текста не проходит) --- */
function fmt(t){
  const P=[],ph=h=>'\u0000'+(P.push(h)-1)+'\u0000';
  let s=esc(t).replace(/\u0000/g,'');
  s=s.replace(/`([^`\n]{1,300}?)`/g,(m,c)=>ph('<code class="ic">'+c+'</code>'));
  s=s.replace(/(https?:\/\/[^\s<\u0000|]+)/g,u=>ph(`<a href="${u}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${u}</a>`));
  s=s.replace(/\|\|([^\n]+?)\|\|/g,'<span class="spl">$1</span>')
    .replace(/\*\*([^\s*](?:[^\n]*?[^\s*])?)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[\s(>])\*([^\s*](?:[^*\n]*?[^\s*])?)\*(?=$|[\s.,!?:;)<])/g,'$1<em>$2</em>')
    .replace(/~~([^\s~](?:[^\n]*?[^\s~])?)~~/g,'<s>$1</s>');
  return s.replace(/\u0000(\d+)\u0000/g,(m,i)=>P[+i]||'');
}
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('.spl');if(x)x.classList.toggle('on')});

function saveOff(){if(offL.length>200)offL=offL.slice(-200);lss('ychat.off.'+nk(),offL)}
function seedOff(){
  const t=nowS();
  const S=[
   ['👋 Добро пожаловать в YChat, '+((PROFILE.name||'').trim()||me.nick)+'! Это официальный чат: здесь мы пишем новости, а ещё сюда можно написать нам.'],
   ['⚠️ Важно: это только первые версии YChat. Что-то может глючить или выглядеть сыровато — но дальше всё будет нормально: быстрее, удобнее и красивее. Спасибо, что вы с нами с самого начала!'],
   ['📜 Немного истории: раньше YLauncher был обычной «приглашалкой» друзей прямо в лаунчере — позвать друга и всё. Из неё вырос отдельный мессенджер: личные чаты, голосовые звонки и шифрование.'],
   ['🐞 Нашли баг или угрозу безопасности? Выберите тип внизу (Баг / Угроза / Идея) и просто напишите сюда — сообщение уйдёт разработчику на почту. Вместе с ним отправляются ваш ник и почта аккаунта, чтобы мы могли ответить.'],
   ['🔔 Здесь же появятся уведомления: кто стал вашим другом, кто прислал запрос и кто зашёл в сеть. Включать и выключать их можно в настройках.',{l:'⚙ Открыть настройки',a:'set'}],
   ['👥 На одном устройстве можно держать до '+MAX_ACC+' аккаунтов, а профиль — оформить по-своему: имя, фото, цвет, статус.',{l:'👤 Мой профиль',a:'setP'}]
  ];
  offL=S.map((x,i)=>({id:mid(),at:t-(S.length-i),mine:false,body:x[0],act:x[1]}));
  unread[OFF]=1;saveOff();
}
function loadOff(){
  offL=lsj('ychat.off.'+nk(),[]);if(!Array.isArray(offL))offL=[];
  const okA=['set','setP','chat','mail'];
  offL=offL.filter(m=>m&&typeof m=='object'&&typeof m.body=='string').map(m=>({id:String(m.id||mid()).slice(0,40),at:+m.at||nowS(),mine:!!m.mine,body:m.body.slice(0,3000),
    act:(m.act&&typeof m.act=='object'&&okA.includes(m.act.a)&&typeof m.act.l=='string')?{l:m.act.l.slice(0,40),a:m.act.a,n:typeof m.act.n=='string'?m.act.n.slice(0,40):''}:undefined,
    mail:(m.mail&&typeof m.mail.s=='string'&&typeof m.mail.b=='string')?{s:m.mail.s.slice(0,200),b:m.mail.b.slice(0,3000)}:undefined}));
  if(!offL.length)seedOff();
}
function offPost(body,o){
  o=o||{};offL.push({id:mid(),at:nowS(),mine:false,body,act:o.act});saveOff();
  if(cur==OFF)renderMsgs(true);else{unread[OFF]=(unread[OFF]||0)+1;renderSide()}
  toast('🔔 '+body.slice(0,70));
  if(SET.sound&&!document.hidden)blip(660,.1);
  if(document.hidden)pushNote('YChat',body.slice(0,80),true);
}
function renderOffMsgs(box){
  let pd='';
  setH(box,offL.map(m=>{
    const dk=new Date(m.at*1e3).toDateString(),nd=dk!==pd;pd=dk;
    const sep=nd?`<div class="dsep"><span>${dayName(m.at)}</span></div>`:'';
    const a=m.mine?av(me.nick):`<div class="av logo"></div>`;
    const nm=m.mine?`<b style="color:${colOf(me.nick)}">${esc(dn(me.nick))}</b>`:`<b style="color:var(--ac)">YChat</b><i class="vf">✓</i>`;
    const act=m.act?`<div class="oact"><button class="btn sm g" data-a="${esc(m.act.a)}" data-n="${esc(m.act.n||'')}">${esc(m.act.l)}</button></div>`:'';
    return sep+`<div class="m">${a}<div>${nm}<span class="t">${fmtT(m.at)}</span><p>${linkify(m.body)}</p>${act}</div></div>`;
  }).join(''));
}
function offLast(){const m=offL[offL.length-1];return m?(m.mine?'Вы: ':'')+m.body.replace(/\s+/g,' ').slice(0,38):'Новости и поддержка'}
function renderCats(){$('cats').innerHTML='<span class="nt" style="align-self:center;margin:0">Тип:</span>'+Object.entries(CATS).map(([k,v])=>`<button class="chip2 ${repCat==k?'on':''}" data-a="cat" data-n="${k}">${v[0]} ${v[1]}</button>`).join('')}
async function sendReport(text){
  const rt=Date.now(),reps=(lsj('ychat.reps',[])||[]).filter(t=>rt-t<864e5);
  if(rt-(reps[reps.length-1]||0)<15000){$('in').value=text;return toast('Подождите несколько секунд перед следующим сообщением')}
  if(reps.length>=10){$('in').value=text;return toast('Лимит: не больше 10 сообщений в сутки')}
  reps.push(rt);lss('ychat.reps',reps);
  const c=CATS[repCat],tag=c[0]+' '+c[1];
  offL.push({id:mid(),at:nowS(),mine:true,body:tag+': '+text});
  const pend={id:mid(),at:nowS(),mine:false,body:'⏳ Отправляю разработчику…'};
  offL.push(pend);saveOff();renderMsgs(true);
  const subj=(repCat=='threat'?'🚨 ':'')+'[YChat] '+c[1]+' от '+me.nick;
  const info='Ник: '+me.nick+'\nПочта: '+me.email+'\nВерсия YChat: '+VER+'\nУстройство: '+navigator.userAgent;
  let ok=false;
  try{const r=await rpc('ys_report',{p_token:me.token,p_cat:repCat,p_text:text,p_meta:{ver:VER,ua:navigator.userAgent.slice(0,200)}});ok=!!r&&r.status=='ok'}catch(e){}
  if(ok)pend.body='✅ Сообщение отправлено разработчику на почту. Спасибо, что помогаете сделать YChat лучше!';
  else{pend.body='⚠️ Не удалось отправить автоматически. Нажмите кнопку ниже — откроется ваша почта с готовым письмом.';pend.mail={s:subj,b:text+'\n\n—\n'+info};pend.act={l:'✉️ Отправить из почты',a:'mail',n:pend.id}}
  saveOff();if(cur==OFF)renderMsgs(true);
}
function mailReport(id){const m=offL.find(x=>x.id==id);if(m&&m.mail)location.href='mailto:'+REPORT_EMAIL+'?subject='+encodeURIComponent(m.mail.s)+'&body='+encodeURIComponent(m.mail.b)}

/* уведомления: кто стал другом, кто написал запрос, кто зашёл в сеть */
function friendEvents(prev){
  if(!me)return;
  const kk='ychat.known.'+nk(),rk='ychat.req.'+nk(),kn=lsj(kk,null),sn=lsj(rk,null);
  if(kn)friends.forEach(f=>{if(!kn.includes(f.nick.toLowerCase()))offPost('🎉 '+f.nick+' теперь ваш друг в YChat. Напишите ему!',{act:{l:'💬 Открыть чат',a:'chat',n:f.nick}})});
  if(sn)incoming.forEach(n=>{if(!sn.includes(n.toLowerCase()))offPost('👋 '+n+' хочет добавить вас в друзья. Принять можно в списке слева.')});
  lss(kk,friends.map(f=>f.nick.toLowerCase()));lss(rk,incoming.map(n=>n.toLowerCase()));
  if(frInit&&SET.online)friends.forEach(f=>{const k=f.nick.toLowerCase();
    if(prev.get(k)==='offline'&&f.status!=='offline'&&Date.now()-(lastOn[k]||0)>6e5){lastOn[k]=Date.now();offPost('🟢 '+dn(f.nick)+' зашёл в сеть',{act:{l:'💬 Написать',a:'chat',n:f.nick}})}});
  frInit=true;
}
function friendProfile(n){
  const f=friendOf(n);if(!f)return;const k=f.nick.toLowerCase();
  formM('Контакт @'+f.nick,[{k:'n',l:'Имя (видно только вам)',p:f.nick,m:30},{k:'e',l:'Эмодзи вместо буквы (необязательно)',m:4}],'Сохранить',async v=>{
    const c={name:v.n.trim(),emoji:v.e.trim()};if(c.name||c.emoji)CT[k]=c;else delete CT[k];
    lss('ychat.ct.'+nk(),CT);renderAll();return '';
  },'Статус: '+stText(f)+'. Имя и эмодзи видны только на этом устройстве.');
  $('f_n').value=(CT[k]||{}).name||'';$('f_e').value=(CT[k]||{}).emoji||'';
}

