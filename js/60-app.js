/* ============================================================ приложение */
let loops=[];
function stopLoops(){loops.forEach(clearInterval);loops=[];clearInterval(pollI);pollI=null}
async function startApp(){
  $('auth').classList.remove('show');lastInbox=-1;callAfter=-1;frInit=false;
  loadProfile();loadPriv();loadOff();
  e2eeInit();getIce().catch(()=>{});   // ключи шифрования и временные TURN-данные; не блокируют интерфейс
  await loadFr();renderAll();syncProfile();dmPoll();
  if(window.innerWidth<=700&&!cur)setSide(true);
  stopLoops();presence();tick();pollCalls();
  loops.push(setInterval(tick,2500),setInterval(loadFr,8000),setInterval(presence,60000));setPoll();
}
function presence(){if(me)rpc('fr_presence_set',{p_token:me.token,p_status:'online',p_player:'',p_build:'',p_world:'',p_server:'',p_join:''})}
async function loadFr(){
  if(!me)return;
  const tk=me.token,r=await rpc('fr_list',{p_token:tk});if(!me||me.token!=tk)return;
  if(bad(r)){return}
  if(r.error){if(r.error=='auth')sessionLost();return}
  const prev=new Map(friends.map(f=>[f.nick.toLowerCase(),f.status]));
  friends=(r.friends||[]).map(f=>({nick:f.nick,status:f.status||'offline'}));
  incoming=r.incoming||[];outgoing=r.outgoing||[];
  if(cur&&cur!=OFF&&!friendOf(cur)&&!DM[cur.toLowerCase()]){cur=null}
  friendEvents(prev);profSoon();
  renderSide();renderHead();
}
let busy=false;
async function tick(){
  if(!me||busy)return;busy=true;
  try{
    const r=await rpc('chat_inbox',{p_token:me.token,p_after:lastInbox});
    if(r&&!bad(r)&&!r.error){
      if(lastInbox>=0)for(const m of r.messages||[]){
        {const k=m.from.toLowerCase(),nm=dn((friendOf(m.from)||{nick:m.from}).nick),tx=SET.preview?(await unseal(m.from,m.body)).slice(0,80):'Новое сообщение',other=k!=(cur||'').toLowerCase();
          if(other){unread[k]=(unread[k]||0)+1;toast('💬 '+nm+': '+tx)}
          if(other||document.hidden)pushNote(nm,tx,true)}
      }
      lastInbox=Math.max(lastInbox,r.last||0);
      renderSide();
    }
    dmPoll();if(SRV)srvTick();if(cur&&cur!=OFF&&friendOf(cur)){await fetchChat(cur);await syncState(cur)}
  }finally{busy=false}
}
async function fetchChat(n){if(!friendOf(n))return;
  const L=msgs[n.toLowerCase()]||(msgs[n.toLowerCase()]=[]);
  const after=L.length?L[L.length-1].id:0;
  const r=await rpc('chat_fetch',{p_token:me.token,p_with:n,p_after:after});
  if(bad(r)||r.error)return;
  let add=0;
  for(const m of r.messages||[]){
    if(L.some(x=>x.id==m.id))continue;
    const body=m.del?'':await unseal(n,m.body);
    if(L.some(x=>x.id==m.id))continue;   // пока шла расшифровка, параллельный запрос мог добавить это же сообщение
    L.push({id:m.id,mine:m.mine,body,at:m.at,rp:m.rp||0,ed:m.ed||0,del:!!m.del,re:[]});add++;
  }
  if(add&&cur&&cur.toLowerCase()==n.toLowerCase())renderMsgs();
}
async function openChat(n){saveDraft();endCompose();
  if(n==OFF){cur=OFF;unread[OFF]=0;setSide(false);loadDraft();renderAll();return}
  cur=n;unread[n.toLowerCase()]=0;setSide(false);loadDraft();
  renderAll();await fetchChat(n);renderMsgs(true);
  if(window.innerWidth>700)$('in').focus();
}
async function send(){
  if(SRV)return sendChan();
  const v=$('in').value.trim();if(!v||!cur||!me)return;
  $('in').value='';
  if(v[0]=='/'&&cmd(v))return;
  if(cur==OFF)return sendReport(v);
  if(!friendOf(cur))return sendDm(cur,v);
  let s;try{s=await seal(cur,v)}catch(e){$('in').value=v;return toast('Не удалось зашифровать сообщение')}
  if(EDIT){const r0=await rpc('chat_edit',{p_token:me.token,p_id:EDIT,p_body:s}),e0=chk(r0);
    if(e0){$('in').value=v;return toast(e0)}endCompose();await syncState(cur);renderMsgs();return}
  const r=await rpc('chat_send2',{p_token:me.token,p_to:cur,p_body:s,p_reply:REPLY});
  const e=chk(r);if(e){$('in').value=v;return toast(e)}
  endCompose();await fetchChat(cur);renderMsgs(true);
}
async function addFriend(){
  formM('Добавить друга',[{k:'n',l:'Ник друга',m:16}],'Отправить',async v=>{
    const n=v.n.trim();if(!/^[A-Za-z0-9_]{3,16}$/.test(n))return 'Некорректный ник';
    const r=await rpc('fr_request',{p_token:me.token,p_nick:n});
    const s=typeof r=='string'?r:'';
    if(s=='accepted'){toast('Теперь вы друзья с '+n);loadFr();return ''}
    const e=chk(r);if(e)return e;toast('Запрос отправлен');loadFr();return '';
  });
}
async function respond(n,ok){const e=chk(await rpc('fr_respond',{p_token:me.token,p_nick:n,p_accept:ok}));if(e)toast(e);loadFr()}
async function removeFriend(){
  if(!cur||!confirm('Удалить '+cur+' из друзей?'))return;
  const e=chk(await rpc('fr_remove',{p_token:me.token,p_nick:cur}));if(e)return toast(e);
  cur=null;await loadFr();renderAll();
}

/* ------------------------------------------------------------ отрисовка */
function renderSide(){
  if(!me){$('side').__h=null;$('side').innerHTML='';return}
  updTitle();
  if(SRV){sideSet(srvSide());return}
  const uo=unread[OFF]||0;
  let h=`<div class="sh"><span class="logo"></span><span class="gt" style="margin-left:8px">YChat</span><button class="ib" title="Написать по нику" data-a="dmNew" aria-label="Написать по нику">${IK('mail')}</button><button class="ib ok" title="Добавить друга" data-a="addf" aria-label="Добавить друга">${IK('plus')}</button></div><div class="sl">`;
  h+=`<button class="it ${cur==OFF?'on':''}" data-a="chat" data-n="${OFF}"><div class="av logo"></div><span class="nm">YChat<i class="vf">✓</i><small>${esc(offLast())}</small></span>${uo?`<span class="bdg">${uo}</span>`:''}</button>`;
  if(incoming.length)h+=`<div class="cap">Запросы в друзья</div>`+incoming.map(n=>`<div class="rq">${av(n,1)}<span class="nm">${esc(n)}</span><button class="ib ok" title="Принять" aria-label="Принять" data-a="acc" data-n="${esc(n)}">${IK('check')}</button><button class="ib no" title="Отклонить" aria-label="Отклонить" data-a="rej" data-n="${esc(n)}">${IK('x')}</button></div>`).join('');
  h+=strHtml();h+=`<div class="cap">Друзья — ${friends.length}</div>`;
  const fs=[...friends].sort((a,b)=>(b.status!='offline')-(a.status!='offline')||a.nick.localeCompare(b.nick));
  h+=fs.map(f=>{const u=unread[f.nick.toLowerCase()]||0;return `<button class="it ${cur&&cur.toLowerCase()==f.nick.toLowerCase()?'on':''}" data-a="chat" data-n="${esc(f.nick)}">${av(f.nick,0,f.status)}<span class="nm">${esc(dn(f.nick))}<small>${stText(f)}${stOf(f.nick)}</small></span>${u?`<span class="bdg">${u}</span>`:''}</button>`}).join('')||'<div class="empty" style="padding:20px 8px">Пока никого. Нажмите ＋ и введите ник друга.</div>';
  if(outgoing.length)h+=`<div class="cap">Ожидают ответа</div>`+outgoing.map(n=>`<div class="rq" style="color:var(--mu)">${av(n,1)}<span class="nm">${esc(n)}</span></div>`).join('');
  sideSet(h+`</div><div class="me"><button class="avb" data-a="setP">${av(me.nick,0,'online')}</button><div style="flex:1;min-width:0"><b>${esc(dn(me.nick))}</b><small>${esc(PROFILE.status||'в сети')}</small></div><button class="ib" title="Безопасность" aria-label="Безопасность" data-a="sec">${IK('lock')}</button><button class="ib" title="Настройки" aria-label="Настройки" data-a="set">${IK('sliders')}</button></div>`);
}
function renderHead(){
  if(SRV){srvHead();return}
  const o=cur==OFF,f=!o&&cur&&friendOf(cur),st=!o&&!f&&cur&&DM[cur.toLowerCase()];
  $('title').innerHTML=o?`YChat<i class="vf">✓</i><small>официальный чат</small>`:f?`@ ${esc(dn(f.nick))}<small>${stText(f)}${stOf(f.nick)}</small>`:st?`${esc(dn(cur))}<small>@${esc(cur)} · не в друзьях</small>`:'YChat';
  $('callBtn').style.display=f?'':'none';$('rmBtn').style.display=f?'':'none';
  $('inp').style.display=(f||o||st)?'':'none';
  $('cats').style.display=o?'flex':'none';if(o)renderCats();
  $('in').placeholder=o?'Опишите баг, угрозу или идею…':'Написать сообщение…';
  renderBan(st?cur.toLowerCase():null);
}
const linkify=t=>fmt(t);
const dayName=at=>{const d=new Date(at*1e3);return d.toDateString()==new Date().toDateString()?'Сегодня':d.toDateString()==new Date(Date.now()-864e5).toDateString()?'Вчера':d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})};
const dur=ms=>{const s=ms/1e3|0;return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function updTitle(){const u=Object.values(unread).reduce((a,b)=>a+b,0);document.title=(u?'('+u+') ':'')+'YChat'}