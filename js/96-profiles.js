/* ============================================================ v0.5: профили, приватность, незнакомцы */
function cleanPr(x){
  const o={v:+x.v||0,anon:!!x.anon};
  if(typeof x.name=='string')o.name=x.name.slice(0,30);
  if(typeof x.bio=='string')o.bio=x.bio.slice(0,140);
  if(typeof x.status=='string')o.status=x.status.slice(0,60);
  if(typeof x.emoji=='string')o.emoji=x.emoji.slice(0,8);
  if(typeof x.color=='string'&&/^#[0-9a-f]{6}$/i.test(x.color))o.color=x.color;
  if(typeof x.photo=='string'&&x.photo.length<60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.photo))o.photo=x.photo;
  return o;
}
const stOf=n=>{const q=PR[String(n).toLowerCase()]||{};return q.status?' · '+q.status:''};
const thread=k=>{k=String(k).toLowerCase();const a=DM[k]||[],b=msgs[k]||[];return a.length?a.concat(b).sort((x,y)=>x.at-y.at):b};
const DMST={no_user:'Пользователь с таким ником не найден',closed:'Этот пользователь не принимает сообщения от незнакомцев',friends:'Вы уже друзья — пишите в обычном чате',limit:'Подождите ответа: без ответа можно отправить не больше 20 сообщений',rate:'Слишком часто, подождите немного',invalid:'Некорректное сообщение'};

/* ---- приватность ---- */
function loadPriv(){
  const o=lsj('ychat.priv.'+nk(),{})||{};
  PRIV={v_name:'friends',v_bio:'friends',v_status:'friends',v_avatar:'friends',dm:'all'};
  for(const k of Object.keys(PRIV)){const v=o[k];if(k=='dm'?(v=='all'||v=='friends'):(v=='all'||v=='friends'||v=='none'))PRIV[k]=v}
}
const savePriv=()=>lss('ychat.priv.'+nk(),PRIV);
function privPrev(){
  const one=(lab,rel)=>{
    const ok=v=>v=='all'||(rel=='f'&&v=='friends'),sn=ok(PRIV.v_name),sb=ok(PRIV.v_bio),ss=ok(PRIV.v_status),sa=ok(PRIV.v_avatar);
    const p=sa?{photo:PROFILE.photo,emoji:PROFILE.emoji,color:PROFILE.color}:{anon:!sn&&rel!='f'};
    const nm=sn?((PROFILE.name||'').trim()||me.nick):(rel=='f'?me.nick:'Аноним');
    return `<div class="vcard"><div class="vlab">${lab}</div><div class="vrow">${avx(me.nick,p,0)}<div class="vtx"><b>${esc(nm)}</b>${sb&&PROFILE.bio?`<small>${esc(PROFILE.bio)}</small>`:''}${ss&&PROFILE.status?`<small>● ${esc(PROFILE.status)}</small>`:''}${!sn&&!sa&&rel!='f'?'<small>профиль скрыт</small>':''}</div></div></div>`};
  return one('Незнакомец видит','s')+one('Друг видит','f');
}

/* ---- синхронизация своего профиля ---- */
let pushT=null,warnedProf=false;
function pushProfile(){clearTimeout(pushT);lss('ychat.profts.'+nk(),nowS());pushT=setTimeout(doPush,900)}
async function doPush(){
  if(!me)return;
  const body={name:PROFILE.name,bio:PROFILE.bio,status:PROFILE.status,emoji:PROFILE.emoji,color:PROFILE.color,photo:PROFILE.photo,
    v_name:PRIV.v_name,v_bio:PRIV.v_bio,v_status:PRIV.v_status,v_avatar:PRIV.v_avatar,dm:PRIV.dm};
  const r=await rpc('ys_profile_set',{p_token:me.token,p_data:body});
  if(r&&r.status=='rate'){clearTimeout(pushT);pushT=setTimeout(doPush,2500);return}
  if(r&&r.status=='invalid'){toast('Сервер не принял профиль: проверьте имя и фото')}
  else if(r&&r.__missing&&!warnedProf){warnedProf=true;toast(fail(r))}
}
async function syncProfile(){
  if(!me)return;
  const r=await rpc('ys_profile_get',{p_token:me.token});
  if(!r||bad(r)||r.status!='ok'){if(r&&r.__missing&&!warnedProf){warnedProf=true;toast(fail(r))}return}
  const lt=lsj('ychat.profts.'+nk(),0)||0;
  if(r.empty||!(r.updated>lt)){doPush();return}
  const g=(k,m)=>typeof r[k]=='string'?r[k].slice(0,m):'';
  PROFILE={name:g('name',30),bio:g('bio',140),status:g('status_text',60),emoji:g('emoji',8),color:/^#[0-9a-f]{6}$/i.test(r.color||'')?r.color:'',
    photo:/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(r.photo||'')&&r.photo.length<60000?r.photo:''};
  for(const k of Object.keys(PRIV)){const v=r[k];if(k=='dm'?(v=='all'||v=='friends'):(v=='all'||v=='friends'||v=='none'))PRIV[k]=v}
  saveProfile();savePriv();lss('ychat.profts.'+nk(),r.updated);renderAll();
  if($('set').classList.contains('show'))renderSet();
}

/* ---- профили других людей ---- */
let prBusy=false;
function profSoon(){prTick++;const sg=friends.map(f=>f.nick).join(',')+'|'+incoming.join(',');if(sg!==prSig||prTick%4==0){prSig=sg;loadProfiles()}}
async function loadProfiles(){
  if(!me||prBusy)return;
  const set=new Set(friends.map(f=>f.nick.toLowerCase()));
  Object.keys(DM).forEach(k=>set.add(k));incoming.forEach(n=>set.add(n.toLowerCase()));
  if(cur&&cur!=OFF)set.add(cur.toLowerCase());
  const nicks=[...set].filter(n=>/^[a-z0-9_]{3,16}$/.test(n)&&n!=nk()).slice(0,60);if(!nicks.length)return;
  const known={};nicks.forEach(n=>{if(PR[n]&&PR[n].v!=null)known[n]=PR[n].v});
  prBusy=true;const tk=me.token;
  try{
    const r=await rpc('ys_profiles_get',{p_token:tk,p_nicks:nicks,p_known:known});
    if(!me||me.token!=tk||bad(r)||r.status!='ok')return;
    let ch=false;
    for(const n of nicks){const x=(r.profiles||{})[n];if(!x||x.same)continue;PR[n]=cleanPr(x);ch=true}
    if(ch){lss('ychat.pr.'+nk(),PR);renderSide();renderHead();renderMsgs()}
  }finally{prBusy=false}
}
function showProfile(n){
  if(!n||n==OFF)return;
  const k=n.toLowerCase(),q=PR[k]||{},c=CT[k]||{},f=friendOf(n),nm=(c.name||'').trim()||q.name||(q.anon?'Аноним':n);
  $('pvBody').innerHTML=`<div class="pvh">${av(n)}<b style="font-size:18px">${esc(nm)}</b><div class="nt" style="margin:0">@${esc(n)}${f?' · '+stText(f):' · не в друзьях'}</div>`
    +(q.status?`<div class="tag on">● ${esc(q.status)}</div>`:'')+(q.bio?`<div style="line-height:1.5;margin-top:4px;overflow-wrap:anywhere">${esc(q.bio)}</div>`:'')
    +(q.anon?`<div class="nt" style="margin-top:6px">🕶 Профиль скрыт: человек ограничил, кто его видит.</div>`:'')
    +`</div><div class="acts" style="justify-content:center">${f?'<button class="btn g" data-a="pvEdit">'+IK('pencil',14)+' Имя для себя</button>':''}<button class="btn" data-a="pvClose">Закрыть</button></div>`;
  $('pv').classList.add('show');
}
document.addEventListener('click',e=>{if(e.target&&e.target.id=='pv')e.target.classList.remove('show')});

/* ---- сообщения от незнакомцев ---- */
let dmBusy=false;
function strHtml(){
  const sk=Object.keys(DM).filter(k=>DM[k].length&&!friendOf(k)&&!BLK.includes(k)).sort((a,b)=>DM[b][DM[b].length-1].at-DM[a][DM[a].length-1].at);
  if(!sk.length)return '';
  return `<div class="cap">Незнакомцы — ${sk.length}</div>`+sk.map((k,i)=>{const L=DM[k],m=L[L.length-1],u=unread[k]||0;
    return `<button class="it st ${cur&&cur.toLowerCase()==k?'on':''}" style="animation-delay:${Math.min(i,8)*50}ms" data-a="chat" data-n="${esc(k)}">${av(k)}<span class="nm">${esc(dn(k))}<small>${esc((m.mine?'Вы: ':'')+m.body.replace(/\s+/g,' ').slice(0,34))}</small></span>${u?`<span class="bdg">${u}</span>`:''}</button>`}).join('');
}
async function dmPoll(wait){
  if(wait)while(dmBusy)await sleep(80);
  if(!me||dmBusy)return;dmBusy=true;const tk=me.token;
  try{
    const r=await rpc('ys_dm_poll',{p_token:tk,p_after:DMLAST});
    if(!me||me.token!=tk||bad(r)||r.status!='ok')return;
    BLK=(r.blocked||[]).filter(x=>typeof x=='string');
    let add=0,fresh=false;const list=r.messages||[];
    for(const m of list){
      DMLAST=Math.max(DMLAST,m.id);
      const mine=String(m.from).toLowerCase()==nk(),k=String(mine?m.to:m.from).toLowerCase();
      const L=DM[k]||(DM[k]=[]);if(L.some(x=>x.id==m.id))continue;
      if(!L.length)fresh=true;
      const body=await unseal(k,m.body);L.push({id:m.id,mine,body,at:m.at});add++;
      if(!mine&&DMINIT&&!friendOf(k)&&!BLK.includes(k)){
        const other=k!=(cur||'').toLowerCase(),tx=SET.preview?body.slice(0,80):'Новое сообщение';
        if(other){unread[k]=(unread[k]||0)+1;toast('✉ '+dn(k)+': '+tx)}
        if(other||document.hidden)pushNote(dn(k),tx,true);
      }
    }
    if(list.length<200)DMINIT=true;
    if(add){renderSide();renderHead();if(cur&&DM[cur.toLowerCase()])renderMsgs()}
    if(fresh)loadProfiles();
  }finally{dmBusy=false}
}
async function sendDm(to,v){
  let s;try{s=await seal(to,v)}catch(e){$('in').value=v;return toast('Не удалось зашифровать сообщение')}
  const r=await rpc('ys_dm_send',{p_token:me.token,p_to:to,p_body:s}),st=r&&r.status;
  if(st!='ok'){$('in').value=v;if(st=='friends')loadFr();return toast(DMST[st]||chk(r)||'Не удалось отправить')}
  await dmPoll(true);renderMsgs(true);renderSide();
}
function dmNew(){
  formM('Написать по нику',[{k:'n',l:'Ник',m:16},{k:'t',l:'Сообщение',m:500}],'Отправить',async v=>{
    const n=v.n.trim().replace(/^@/,''),t=v.t.trim();
    if(!/^[A-Za-z0-9_]{3,16}$/.test(n))return 'Некорректный ник';
    if(!t)return 'Введите сообщение';
    if(n.toLowerCase()==nk())return ST.self;
    const fo=friendOf(n);if(fo){await openChat(fo.nick);return ''}
    let s;try{s=await seal(n,t)}catch(e){return 'Не удалось зашифровать сообщение'}
    const r=await rpc('ys_dm_send',{p_token:me.token,p_to:n,p_body:s}),st=r&&r.status;
    if(st!='ok')return DMST[st]||chk(r)||'Не удалось отправить';
    const k=n.toLowerCase();DM[k]=DM[k]||[];
    await dmPoll(true);await openChat(k);return '';
  },'Пока вы не друзья, человек видит вас как «Аноним»: имя, фото и статус скрыты. Он сможет ответить и позвать вас в друзья.');
}
function renderBan(k){
  const b=$('stBan');
  if(!k){b.classList.remove('show');return}
  const inc=incoming.find(n=>n.toLowerCase()==k),out=outgoing.some(n=>n.toLowerCase()==k),open=PRIV.v_name=='all'||PRIV.v_avatar=='all';
  b.innerHTML=`<div class="stb-i">${IK('eyeoff',22)}</div><div class="stb-t"><b>${esc(dn(k))} — не в друзьях</b><span>${open?'Часть вашего профиля открыта всем, остальное скрыто.':'Для этого человека вы — Аноним: имя, фото и статус скрыты, пока вы не станете друзьями.'}</span></div>`
    +`<div class="stb-a">${inc?'<button class="btn sm" data-a="stAcc">'+IK('check',14)+' Принять</button>':out?'<span class="tag">запрос отправлен</span>':'<button class="btn sm" data-a="stAdd">'+IK('plus',14)+' В друзья</button>'}<button class="btn g sm" data-a="stBlk" title="Заблокировать" aria-label="Заблокировать">${IK('ban',16)}</button><button class="btn g sm" data-a="stDel" title="Удалить переписку" aria-label="Удалить переписку">${IK('trash',16)}</button></div>`;
  b.classList.add('show');
}
async function stAdd(){
  const n=cur;if(!n||!me)return;
  const r=await rpc('fr_request',{p_token:me.token,p_nick:n}),s=typeof r=='string'?r:'';
  if(s=='accepted')toast('Теперь вы друзья с '+n);
  else{const e=chk(r);if(e)return toast(e);toast('Запрос отправлен')}
  await loadFr();renderHead();
}
function stAcc(){const n=incoming.find(x=>x.toLowerCase()==(cur||'').toLowerCase());if(n)respond(n,true)}
async function stBlk(){
  const k=(cur||'').toLowerCase();if(!k||!confirm('Заблокировать @'+k+'? Он больше не сможет вам писать.'))return;
  const e=chk(await rpc('ys_block',{p_token:me.token,p_nick:k,p_on:true}));if(e)return toast(e);
  if(!BLK.includes(k))BLK.push(k);cur=null;renderAll();toast('Заблокирован: @'+k);
}
async function stDel(){
  const k=(cur||'').toLowerCase();if(!k||!confirm('Удалить переписку с @'+k+'? Она пропадёт у обоих.'))return;
  const e=chk(await rpc('ys_dm_clear',{p_token:me.token,p_nick:k}));if(e)return toast(e);
  delete DM[k];cur=null;renderAll();
}

