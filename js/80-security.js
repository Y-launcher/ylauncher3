/* ============================================================
   Код безопасности (E2EE) в «Безопасность» — показ после «Я не робот»
   ============================================================ */

/* 1) ПОДКЛЮЧИТЬ КЛЮЧ: верни здесь строку с кодом, который нужен для входа
      с нового устройства. Сейчас — заглушка, т.к. файла с e2 у меня нет. */
async function e2GetCode(){
  // пример: return await e2.exportCode();
  // пример: return localStorage.getItem('ychat_e2_code')||'';
  throw new Error('e2GetCode не подключена');
}

/* 2) КАПЧА: сейчас простая заглушка. Когда дашь API — заменить тело
      на вызов провайдера и вернуть true только после успешной проверки. */
async function captchaVerify(){
  // TODO: здесь будет вызов API капчи (получить токен -> проверить на сервере)
  await new Promise(r=>setTimeout(r,700));
  return true;
}

/* 3) HTML блока — вставь в openSec рядом с ${e2SecHtml()} */
function secCodeHtml(){
  return `<h4>Код безопасности (E2EE)</h4>
  <div class="sr"><div class="nm"><b>Код для входа с нового устройства</b>
    <small>Никому не показывайте. Подтвердите, что вы не робот, чтобы увидеть код.</small></div></div>
  <div id="scBox" style="margin:8px 0">
    <label class="sr" style="cursor:pointer;gap:10px;align-items:center">
      <input type="checkbox" id="scRobot" data-sc="robot" style="width:22px;height:22px">
      <span id="scRobotT">Я не робот</span>
    </label>
    <div id="scOut" style="display:none;margin-top:10px">
      <code class="k" id="scCode" style="display:block;word-break:break-all;user-select:all"></code>
      <div class="acts" style="margin-top:8px">
        <button class="btn g sm" data-sc="copy">Копировать</button>
        <button class="btn r sm" data-sc="hide">Скрыть</button>
      </div>
      <div class="nt" id="scTimer"></div>
    </div>
  </div>`;
}

/* 4) Логика (свои обработчики — не зависят от общего диспетчера data-a) */
let scTm=null,scRaw='';
function scHide(){
  clearInterval(scTm);scRaw='';
  const o=$('scOut'),c=$('scCode'),r=$('scRobot');
  if(c)c.textContent='';if(o)o.style.display='none';
  if(r){r.checked=false;r.disabled=false}
  if($('scRobotT'))$('scRobotT').textContent='Я не робот';
}
async function scReveal(){
  const r=$('scRobot'),t=$('scRobotT');r.disabled=true;t.textContent='Проверка…';
  let ok=false;try{ok=await captchaVerify()}catch(e){}
  if(!ok){r.checked=false;r.disabled=false;t.textContent='Я не робот';return toast('Проверка не пройдена')}
  try{scRaw=String(await e2GetCode()||'')}catch(e){scRaw=''}
  if(!scRaw){r.checked=false;r.disabled=false;t.textContent='Я не робот';return toast('Код недоступен')}
  t.textContent='Проверено ✓';
  $('scCode').textContent=scRaw.replace(/(.{4})(?=.)/g,'$1 ');
  $('scOut').style.display='block';
  let left=30;const tm=$('scTimer');tm.textContent='Код скроется через '+left+' с';
  clearInterval(scTm);scTm=setInterval(()=>{left--;
    if(left<=0)return scHide();tm.textContent='Код скроется через '+left+' с'},1000);
}
async function scCopy(){
  try{await navigator.clipboard.writeText(scRaw);toast('Код скопирован')}
  catch(e){const s=getSelection(),g=document.createRange();g.selectNodeContents($('scCode'));s.removeAllRanges();s.addRange(g);toast('Выделено — скопируйте вручную')}
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-sc]');if(!b)return;
  const a=b.dataset.sc;
  if(a=='robot'){if(b.checked)scReveal();else scHide()}
  else if(a=='copy')scCopy();
  else if(a=='hide')scHide();
});

/* В openSec: после ${e2SecHtml()} добавить строку
     ${secCodeHtml()}
   и в начале openSec (и в secClose) вызвать scHide(), чтобы код не оставался в памяти. */
