/* ============================================================ безопасность */
async function openSec(){
  if(!me)return;
  $('secBody').innerHTML='<h3>Безопасность</h3><div class="nt">Загрузка…</div>';$('sec').classList.add('show');
  const [st,ss]=await Promise.all([rpc('ys_state',{p_token:me.token}),rpc('ys_sessions',{p_token:me.token})]);
  const f=fail(st);
  if(f)return $('secBody').innerHTML=`<h3>Безопасность</h3><div class="er">${esc(f)}</div><div class="acts"><button class="btn g" data-a="secClose">Закрыть</button></div>`;
  if(st.status=='auth'){$('sec').classList.remove('show');return sessionLost()}
  const sess=(ss&&ss.sessions)||[];
  const row=(t,sub,tag,btns)=>`<div class="sr"><div class="nm"><b>${t}</b><small>${sub}</small></div>${tag||''}${btns||''}</div>`;
  $('secBody').innerHTML=`<h3>Безопасность</h3>
  <div class="nt">Аккаунт: <b>${esc(st.nick)}</b> · ${esc(me.email)}</div>
  <h4>Облачный пароль</h4>
  ${row('Дополнительный пароль при входе',st.cloud?('Подсказка: '+esc(st.hint||'нет')+(st.recovery_email?' · запасная почта: '+esc(st.recovery_email):'')):'Не задан',`<span class="tag ${st.cloud?'on':''}">${st.cloud?'включён':'выкл'}</span>`,
    `<button class="btn g sm" data-a="cloudSet" data-n="${st.cloud?1:0}">${st.cloud?'Сменить':'Задать'}</button>${st.cloud?'<button class="btn r sm" data-a="cloudDel">Убрать</button>':''}`)}
  <h4>Двухфакторная защита (2FA)</h4>
  ${row('Код из приложения-аутентификатора',st.totp?('Резервных кодов осталось: '+esc(st.backup_left)):'Google Authenticator, Aegis, 2FAS и др.',`<span class="tag ${st.totp?'on':''}">${st.totp?'включена':'выкл'}</span>`,
    st.totp?'<button class="btn g sm" data-a="bkRegen">Новые коды</button><button class="btn r sm" data-a="totpOff">Отключить</button>':'<button class="btn g sm" data-a="totpOn">Включить</button>')}
  <h4>Активные устройства — ${sess.length}</h4>
  ${sess.map(s=>row(esc(s.device||'Неизвестное устройство')+(s.current?' <span class="tag on">это устройство</span>':''),'IP '+esc(s.ip||'—')+' · был(а) '+fmtT(s.seen),'',s.current?'':`<button class="btn r sm" data-a="endS" data-n="${esc(s.id)}">Завершить</button>`)).join('')}
  ${sess.length>1?'<div class="acts" style="margin-top:8px"><button class="btn g sm" data-a="endOthers">Завершить все остальные</button></div>':''}
  ${e2SecHtml()}
  <h4>Код безопасности (E2EE)</h4>
  ${row('Код для входа с нового устройства','Не показывается на экране — только копирование. Никому не передавайте.','','<button class="btn g sm" data-sc="copy">Копировать</button>')}
  <div class="acts" style="margin-top:20px"><button class="btn r" data-a="logout">Выйти</button><button class="btn" data-a="secClose">Готово</button></div>`;
}

/* ---- копирование кода безопасности E2EE (без показа) ---- */
/* ПОДКЛЮЧИТЬ: вернуть строку с кодом. Нужен код из e2SecHtml / e2-логики. */
async function e2GetCode(){
  // пример: return await e2.exportCode();
  throw new Error('e2GetCode не подключена');
}
async function secCodeCopy(){
  let code='';
  try{code=String(await e2GetCode()||'')}catch(e){}
  if(!code)return toast('Код недоступен');
  try{await navigator.clipboard.writeText(code);toast('Код скопирован')}
  catch(e){
    const t=document.createElement('textarea');t.value=code;t.style.cssText='position:fixed;opacity:0';
    document.body.appendChild(t);t.select();
    let ok=false;try{ok=document.execCommand('copy')}catch(x){}
    t.remove();toast(ok?'Код скопирован':'Не удалось скопировать');
  }
  code='';
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-sc="copy"]');if(b)secCodeCopy();
});

/* ---- остальное без изменений ---- */
function cloudSet(has){
  const fl=[];if(has)fl.push({k:'o',l:'Текущий облачный пароль',t:'password'});
  fl.push({k:'n',l:'Новый облачный пароль (минимум 6 символов)',t:'password'},{k:'n2',l:'Повторите пароль',t:'password'},{k:'h',l:'Подсказка (необязательно)',m:80},{k:'e',l:'Запасная почта (необязательно)',t:'email'});
  formM(has?'Сменить облачный пароль':'Задать облачный пароль',fl,'Сохранить',async v=>{
    if(v.n.length<6)return 'Пароль слишком короткий';if(v.n!==v.n2)return 'Пароли не совпадают';
    if(v.h&&v.h.toLowerCase().includes(v.n.toLowerCase()))return 'Подсказка не должна содержать пароль';
    const r=await rpc('ys_cloud_set',{p_token:me.token,p_old:has?await cloudHash(me.email,v.o):'',p_new:await cloudHash(me.email,v.n),p_hint:v.h.trim(),p_email:v.e.trim()});
    const e=chk(r);if(e)return e;setTimeout(openSec,50);return '';
  },'Этот пароль спрашивается при входе с нового устройства — в дополнение к паролю аккаунта. Если забудете, восстановить его нельзя.');
}
function cloudDel(){
  formM('Убрать облачный пароль',[{k:'o',l:'Текущий облачный пароль',t:'password'}],'Убрать',async v=>{
    const e=chk(await rpc('ys_cloud_remove',{p_token:me.token,p_hash:await cloudHash(me.email,v.o)}));if(e)return e;setTimeout(openSec,50);return '';
  });
}
async function totpOn(){
  const r=await rpc('ys_totp_begin',{p_token:me.token});const e=fail(r)||(r.status!='ok'?(ST[r.status]||'Ошибка'):'');if(e)return toast(e);
  formM('Включить 2FA',[{k:'c',l:'Код из приложения (6 цифр)',m:6,p:'123456'}],'Подтвердить',async v=>{
    const q=await rpc('ys_totp_confirm',{p_token:me.token,p_code:v.c.trim()});const er=fail(q)||(q.status!='ok'?(ST[q.status]||'Ошибка'):'');if(er)return er;
    setTimeout(()=>{showCodes(q.backup||[]);openSec()},60);return '';
  },`Добавьте ключ в приложение-аутентификатор вручную (тип «по времени», SHA-1, 6 цифр):<br><br><code class="k">${esc(r.secret)}</code><br>${/^otpauth:\/\//.test(String(r.uri))?`<a href="${esc(r.uri)}" style="color:var(--ac)">Открыть в приложении</a>`:''} (если оно установлено на этом устройстве). Затем введите первый код.`);
}
function totpOff(){formM('Отключить 2FA',[{k:'c',l:'Код из приложения или резервный код'}],'Отключить',async v=>{
  const e=chk(await rpc('ys_totp_disable',{p_token:me.token,p_code:v.c.trim()}));if(e)return e;setTimeout(openSec,50);return ''})}
function bkRegen(){formM('Новые резервные коды',[{k:'c',l:'Код из приложения'}],'Создать',async v=>{
  const q=await rpc('ys_backup_regen',{p_token:me.token,p_code:v.c.trim()});const er=fail(q)||(q.status!='ok'?(ST[q.status]||'Ошибка'):'');if(er)return er;
  setTimeout(()=>{showCodes(q.backup||[]);openSec()},60);return ''},'Старые коды перестанут работать.')}
async function endS(id){const e=chk(await rpc('ys_session_end',{p_token:me.token,p_id:+id}));if(e)toast(e);openSec()}
async function endOthers(){const e=chk(await rpc('ys_sessions_end_others',{p_token:me.token}));if(e)toast(e);openSec()}
