/* ===== v0.7: звуки (синтез в браузере: без файлов, без внешних загрузок) ===== */
const SND={c:null,out:null};
function sndCtx(){
  const c=ringCtx=ringCtx||new (window.AudioContext||window.webkitAudioContext)();c.resume&&c.resume();
  if(SND.c!==c){SND.c=c;
    const m=c.createGain(),wet=c.createGain(),dl=c.createDelay(.5),fb=c.createGain(),lp=c.createBiquadFilter();
    m.gain.value=.9;dl.delayTime.value=.17;fb.gain.value=.3;lp.type='lowpass';lp.frequency.value=2600;wet.gain.value=.28;
    m.connect(c.destination);m.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(c.destination);SND.out=m}
  return c;
}
function bell(t,f,dur,vol){   // «колокольчик»: основной тон + гармоники, которые затухают быстрее
  const c=SND.c,m=c.createGain();
  m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(vol,t+.008);m.gain.exponentialRampToValueAtTime(.0001,t+dur);m.connect(SND.out);
  [[1,1],[2,.42],[3,.16],[4.07,.07]].forEach((p,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*p[0];
    g.gain.setValueAtTime(p[1],t);g.gain.exponentialRampToValueAtTime(.001,t+dur/(1+i*.9));o.connect(g);g.connect(m);o.start(t);o.stop(t+dur+.05)});
}
function playMsg(){try{const c=sndCtx(),t=c.currentTime+.02;bell(t,1046.5,.55,.16);bell(t+.11,1568,.8,.14)}catch(e){}}
const RING_IN=[[659.25,783.99,987.77,1318.51],[587.33,739.99,880,1174.66]];
function ringPhrase(mode){
  try{const c=sndCtx(),t=c.currentTime+.03;
    if(mode=='out'){[0,.75].forEach(d=>[523.25,659.25,783.99].forEach(f=>bell(t+d,f,1.4,.06)))}
    else RING_IN.forEach((ph,j)=>ph.forEach((f,i)=>bell(t+j*1.0+i*.13,f,1.2,.09)));
  }catch(e){}
}
function blip(){playMsg()}
function pushNote(t,b,snd){if(snd&&SET.sound)blip(880,.12);if(SET.notif&&document.hidden&&window.Notification&&Notification.permission=='granted'){try{new Notification(t,{body:b,tag:'ychat'})}catch(e){}}}
function fmtT(at){const d=new Date(at*1e3),n=new Date(),t=d.toTimeString().slice(0,5);return d.toDateString()==n.toDateString()?t:d.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})+' '+t}
function renderMsgs(force){
  const box=$('msgs'),near=box.scrollHeight-box.scrollTop-box.clientHeight<140;
  box.className='msgs'+(appear.bg?' hasbg':'');
  box.style.backgroundImage=appear.bg?(appear.bg.startsWith('lin')?appear.bg:`url("${appear.bg}")`):'';
  if(SRV){renderChan(box,force,near);return}
  if(!cur){box.__h=null;box.innerHTML='<div class="empty">Выберите друга слева или добавьте нового кнопкой ＋<br>Сообщения шифруются в браузере перед отправкой (защита от случайного чтения в базе; это пока не сквозное шифрование).</div>';return}
  if(cur==OFF){renderOffMsgs(box);if(force||near)box.scrollTop=1e9;return}
  const L=thread(cur);let p=null,pt=0,pd='';
  setH(box,L.map(m=>{const who=m.mine?me.nick:cur,dk=new Date(m.at*1e3).toDateString(),nd=dk!==pd,sys=m.body.startsWith('📞'),g=!nd&&!sys&&p===who&&m.at-pt<300;
    const sep=nd?`<div class="dsep"><span>${dayName(m.at)}</span></div>`:'';p=sys?null:who;pt=m.at;pd=dk;
    if(sys)return sep+`<div class="sysrow">${esc(m.body)}<span class="t">${fmtT(m.at)}</span></div>`;
    const q=m.rp&&(msgs[cur.toLowerCase()]||[]).find(x=>x.id==m.rp),
      qh=m.rp?`<div class="rpl">${q&&!q.del?esc((q.mine?dn(me.nick):dn(cur))+': '+q.body.slice(0,70)):'Сообщение удалено'}</div>`:'',
      rx=(m.re||[]).length?`<div class="rx">${m.re.map(x=>`<button class="${x.m?'on':''}" data-a="mrx" data-n="${m.id}|${x.e}">${x.e} ${x.n}</button>`).join('')}</div>`:'',
      ac=m.del?'':`<span class="mac"><button data-a="mrep" data-n="${m.id}" title="Ответить">↩</button><button data-a="mre" data-n="${m.id}" title="Реакция">☺</button>${m.mine?`<button data-a="med" data-n="${m.id}" title="Изменить">✎</button>`:''}${m.mine?`<button data-a="mdel" data-n="${m.id}" title="Удалить">🗑</button>`:''}</span>`,
      b=m.del?'<p class="dl">Сообщение удалено</p>':qh+`<p>${linkify(m.body)}${m.ed?' <span class="t">(изм.)</span>':''}</p>`+rx;
    return sep+(g?`<div class="m" data-id="${m.id}"><div class="cont">${b}</div>${ac}</div>`:`<div class="m" data-id="${m.id}">${av(who)}<div><b style="color:${colOf(who)}">${esc(dn(who))}</b><span class="t">${fmtT(m.at)}</span>${b}</div>${ac}</div>`)}).join('')
    ||'<div class="empty">Здесь пока пусто. Напишите первое сообщение!</div>');
  if(force||near)box.scrollTop=1e9;
}
function renderAll(){renderSide();renderHead();renderMsgs(true)}

/* ------------------------------------------------------------ форма-диалог */
function formM(title,fields,okT,fn,note){
  $('fh').textContent=title;
  $('fb').innerHTML=(note?`<p class="nt">${note}</p>`:'')+fields.map(f=>`<label class="lb">${esc(f.l)}</label><input class="fi" id="f_${f.k}" type="${f.t||'text'}" placeholder="${esc(f.p||'')}" autocomplete="off"${f.m?` maxlength="${f.m}"`:''}>`).join('');
  $('fe').textContent='';$('fo').textContent=okT||'Готово';$('frm').classList.add('show');
  $('fo').onclick=async()=>{const v={};fields.forEach(f=>v[f.k]=$('f_'+f.k).value);$('fo').disabled=true;
    let er='';try{er=await fn(v)}catch(e){er='Ошибка: '+e.message}
    $('fo').disabled=false;if(er)$('fe').textContent=er;else $('frm').classList.remove('show')};
  const f=$('fb').querySelector('input');if(f)setTimeout(()=>f.focus(),50);
}
function showCodes(codes){
  const txt=codes.join('\n');
  $('fh').textContent='Резервные коды';
  $('fb').innerHTML=`<p class="nt">Сохраните эти коды в надёжном месте — они показываются один раз. Каждым кодом можно войти один раз, если нет доступа к приложению.</p><code class="k">${codes.map(esc).join('<br>')}</code>`;
  $('fe').textContent='';$('fo').textContent='Скачать';$('frm').classList.add('show');
  $('fo').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='ychat-backup-codes.txt';a.click();$('frm').classList.remove('show')};
}

