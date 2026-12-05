/* ============================================================ вход */
let A={mode:'in',step:'pw',email:'',pw:'',hint:''};
function showAuth(){$('auth').classList.add('show');renderAuth()}
function renderAuth(err){
  const s=A.step,t=A.mode;
  let h='';
  if(s=='pw'){
    h=`<div class="tabs"><button class="${t=='in'?'on':''}" data-a="amode" data-n="in">Вход</button><button class="${t=='up'?'on':''}" data-a="amode" data-n="up">Регистрация</button></div>
    ${t=='up'?`<label class="lb">Ник (необязательно — придумаем сами)</label><input class="fi" id="a_nick" maxlength="16" autocomplete="username">`:''}
    <label class="lb">Почта</label><input class="fi" id="a_email" type="email" spellcheck="false" autocapitalize="off" value="${esc(A.email)}" autocomplete="email">
    <label class="lb">Пароль${t=='up'?' (минимум 8 символов)':''}</label><input class="fi" id="a_pw" type="password" autocomplete="${t=='up'?'new-password':'current-password'}">`;
  }else if(s=='totp'){
    h=`<label class="lb">Код из приложения-аутентификатора (или резервный код)</label><input class="fi" id="a_code" autocomplete="one-time-code" inputmode="numeric">`;
  }else{
    h=`<label class="lb">Облачный пароль</label><input class="fi" id="a_cloud" type="password" autocomplete="off">${A.hint?`<div class="nt" style="margin-top:6px">Подсказка: ${esc(A.hint)}</div>`:''}`;
  }
  $('aBody').innerHTML=h+HP+`<div class="er" id="aErr">${esc(err||'')}</div><div class="acts">${s!='pw'?'<button class="btn g" data-a="aback">Назад</button>':(A.adding?'<button class="btn g" data-a="aCancel">Отмена</button>':'')}<button class="btn" id="aGo" data-a="ago">${s=='pw'?(t=='in'?'Войти':'Создать аккаунт'):'Продолжить'}</button></div>`;
  powPrep();if(!hasCrypto)$('aErr').textContent='Нужен защищённый контекст: откройте страницу по https:// или с localhost.';
  const f=$('aBody').querySelector('input');if(f)f.focus();
}
async function authGo(){
  const v=id=>($(id)?$(id).value:'');
  const go=$('aGo');if(!hasCrypto)return;
  try{
    if(A.step=='pw'){
      A.email=v('a_email').trim();A.pw=v('a_pw');A.code='';A.cloud='';
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(A.email)||A.email.length>254)return renderAuth('Введите корректную почту');
      if(!A.pw)return renderAuth('Введите пароль');
      if(A.mode=='up'){
        let nick=v('a_nick').trim();const auto=!nick;
        if(!auto&&!/^[A-Za-z0-9_]{3,16}$/.test(nick))return renderAuth('Ник: 3–16 символов, латиница, цифры, _');
        if(A.pw.length<8)return renderAuth('Пароль — минимум 8 символов');
        go.disabled=true;go.textContent='…';
        const hh=await acctHash(A.email,A.pw);let r,f;
        for(let i=0;i<6;i++){
          if(auto)nick=genNick(A.email,i);
          r=await rpc('launcher_register',await powBody({p_nick:nick,p_email:A.email,p_hash:hh}));
          f=fail(r);if(f)return renderAuth(f);
          if(!(auto&&r=='taken_nick'))break;
        }
        if(typeof r!='string'||!r.startsWith('ok')){
          return renderAuth({captcha:ST.captcha,locked:'Слишком много попыток регистрации, попробуйте позже',taken_nick:'Этот ник занят',taken_email:'Эта почта уже используется',invalid:'Некорректные данные'}[r]||'Не удалось создать аккаунт');
        }
        const tok=r.startsWith('ok:')?r.slice(3).split(':').pop():'';
        if(tok)rpc('launcher_logout',{p_token:tok}); // токен регистрации не нужен: входим через ys_login
      }
    }else if(A.step=='totp'){A.code=v('a_code').trim();if(!A.code)return renderAuth('Введите код')}
    else{A.cloud=v('a_cloud');if(!A.cloud)return renderAuth('Введите облачный пароль')}
    go.disabled=true;go.textContent='…';
    const r=await rpc('ys_login',await powBody({p_email:A.email,p_hash:await acctHash(A.email,A.pw),p_code:A.code||'',p_cloud:A.cloud?await cloudHash(A.email,A.cloud):'',p_device:devName()}));
    const f=fail(r);if(f)return renderAuth(f);
    const s=r.status;if(s=='captcha'){powPrep();return renderAuth(ST.captcha)}
    if(s=='ok'){const na={nick:r.nick,email:r.email||A.email,token:r.token};
      if(!upsertAcc(na)){rpc('ys_logout',{p_token:na.token});return renderAuth('Максимум '+MAX_ACC+' аккаунта на устройстве')}
      if(me)resetState(true);
      me=na;saveSess();A.pw='';A.cloud='';A.code='';A.adding=0;return startApp()}
    if(s=='need_totp'){A.step='totp';return renderAuth()}
    if(s=='need_cloud'){A.step='cloud';A.hint=r.hint||'';return renderAuth()}
    if(s=='bad_totp'){A.step='totp';return renderAuth('Неверный код')}
    if(s=='bad_cloud'){A.step='cloud';A.hint=r.hint||'';return renderAuth('Неверный облачный пароль')}
    if(s=='locked')return renderAuth(ST.locked);
    A.step='pw';A.pw='';A.cloud='';A.code='';return renderAuth(s=='not_found'||s=='bad_password'?'Неверная почта или пароль':(ST[s]||'Не удалось войти'));
  }catch(e){renderAuth('Ошибка: '+e.message)}
}
function sessionLost(){if(!me)return;toast(ST.auth);const n=me.nick;accs=accs.filter(a=>a.nick!=n);saveAccs();const nx=accs[0];dropSession(!nx);if(nx)switchAcc(nx.nick)}
function dropSession(show){
  resetState(false);me=null;saveSess();
  A={mode:'in',step:'pw',email:A.email||'',pw:''};$('sec').classList.remove('show');$('set').classList.remove('show');setSide(false);
  if(show!==false)showAuth();renderAll();
}
async function logout(){const t=me&&me.token,n=me&&me.nick;if(t)await rpc('ys_logout',{p_token:t});if(n)wipeLocal(n);accs=accs.filter(a=>a.nick!=n);saveAccs();const nx=accs[0];dropSession(!nx);if(nx)switchAcc(nx.nick)}

