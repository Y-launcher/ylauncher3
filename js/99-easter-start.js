Object.freeze(ACT);
/* ============================================================ v0.3: пасхалки */
function confetti(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const E=['🟩','✨','🎉','💚','🥚'];
  for(let i=0;i<44;i++){const s=document.createElement('span');s.className='cf';s.textContent=E[i%E.length];
    s.style.cssText=`left:${Math.random()*100}vw;font-size:${14+Math.random()*18}px;animation-duration:${2+Math.random()*2}s;animation-delay:${Math.random()*.6}s`;
    document.body.appendChild(s);setTimeout(()=>s.remove(),5000)}
}
function eggTap(){
  eggN++;clearTimeout(eggT);eggT=setTimeout(()=>eggN=0,1500);
  if(eggN>=7){eggN=0;confetti();toast('🥚 Пасхалка найдена!');
    if(!lsj('ychat.egg.'+nk(),0)){lss('ychat.egg.'+nk(),1);offPost('🥚 Ты нашёл(ла) пасхалку — ты внимательный(ая)! Подсказка: напиши /confetti в любом чате 😉')}}
}
/* команды: /confetti, /safety (код безопасности чата), /e2ee-reset (новый ключ шифрования) */
function cmd(v){const c=v.toLowerCase().split(/\s+/)[0];
  if(c=='/confetti'){confetti();return true}
  if(c=='/safety'){
    if(!cur||cur==OFF){toast('Откройте личный чат с человеком');return true}
    const n=cur;
    safetyNumber(n).then(t=>t?alert('Код безопасности с @'+n+':\n\n'+t+'\n\nСверьте его с собеседником по другому каналу (голос, встреча). Если коды совпали — переписка не перехвачена.'):toast('У @'+n+' ещё нет ключа шифрования'),()=>toast('Не удалось получить ключ собеседника'));
    return true}
  if(c=='/e2ee-reset'){e2eeReset();return true}
  return false}
function openLink(h){
  let u;try{u=new URL(h)}catch(e){return}
  if(u.protocol!='https:'&&u.protocol!='http:')return;
  const w=u.hostname.includes('xn--');
  if(confirm('Открыть внешнюю ссылку?\n\n'+u.hostname+(u.protocol=='http:'?'\n⚠️ Без шифрования (http)':'')+(w?'\n⚠️ Домен с необычными символами — возможна подделка':'')))window.open(u.href,'_blank','noopener,noreferrer');
}
function initBrand(){
  /* секреты (ключ 2FA, резервные коды) не остаются в DOM после закрытия окна */
  new MutationObserver(()=>{if(!$('frm').classList.contains('show'))setTimeout(()=>{if(!$('frm').classList.contains('show')){$('fb').innerHTML='';$('fe').textContent=''}},350)}).observe($('frm'),{attributes:true,attributeFilter:['class']});
  document.documentElement.style.setProperty('--logo','url("'+LOGO+'")');
  const i=$('ico');if(i)i.href=LOGO;const a=$('ati');if(a)a.href=LOGO;
  const s=tokGet('ychat.sess');if(s&&s.token&&s.nick){upsertAcc({nick:s.nick,email:s.email||'',token:s.token});tokSet('ychat.sess',{nick:s.nick})}
}

/* ============================================================ старт */
(async()=>{
  initBrand();apply();renderAll();
  let s=null;try{s=tokGet('ychat.sess');if(s&&s.nick)s=accs.find(a=>a.nick==s.nick)||null}catch(e){}
  if(s&&s.token&&s.nick){
    me=s;const r=await rpc('ys_state',{p_token:me.token});
    if(r&&r.status=='ok'){return startApp()}
    if(r&&r.__net){startApp();return}   // нет сети: оставляем сессию, попробуем позже
    accs=accs.filter(a=>a.nick!=s.nick);saveAccs();me=null;saveSess();
    if(accs[0])return switchAcc(accs[0].nick);
  }
  showAuth();
})();