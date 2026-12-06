/* ============================================================ v0.3: аккаунты */
function resetState(hang){
  if(CALL){if(!hang)CALL.nolog=1;endCall('',!!hang)}
  stopLoops();friends=[];incoming=[];outgoing=[];cur=null;offL=[];frInit=false;lastOn=Object.create(null);callAfter=-1;lastInbox=-1;
  Object.keys(msgs).forEach(k=>delete msgs[k]);Object.keys(DM).forEach(k=>delete DM[k]);DMLAST=0;DMINIT=false;BLK=[];prSig='';Object.keys(unread).forEach(k=>delete unread[k]);Object.keys(DRAFT).forEach(k=>delete DRAFT[k]);{const i=$('in');if(i)i.value=''}
}
async function switchAcc(nick){
  const a=accs.find(x=>x.nick==nick);if(!a||(me&&me.nick==a.nick))return;
  const r=await rpc('ys_state',{p_token:a.token});
  if(r&&r.status=='ok'){if(me)resetState(true);me=a;saveSess();$('set').classList.remove('show');setSide(false);await startApp();toast('Аккаунт: '+a.nick)}
  else if(r&&r.__net){toast(fail(r))}
  else{accs=accs.filter(x=>x!=a);saveAccs();toast('Сессия '+a.nick+' истекла — войдите заново');if(!me)showAuth();else renderSet()}
}
function addAccount(){
  if(accs.length>=MAX_ACC)return toast('Максимум '+MAX_ACC+' аккаунта на устройстве');
  $('set').classList.remove('show');A={mode:'in',step:'pw',email:'',pw:'',adding:1};showAuth();
}

/* ============================================================ v0.3: профиль и настройки */
function resizeImg(file,sz,cb){if(!file||file.size>12e6||!/^image\/(png|jpe?g|webp|gif|bmp)$/.test(file.type))return toast('Нужна картинка PNG, JPEG, WebP или GIF до 12 МБ');
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d'),s=Math.min(img.width,img.height);
    x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,sz,sz);URL.revokeObjectURL(u);cb(c.toDataURL('image/jpeg',.82))};
  img.onerror=()=>{URL.revokeObjectURL(u);toast('Не удалось открыть картинку')};img.src=u;
}
const profPrev=()=>`${av(me.nick)}<div style="min-width:0"><b style="font-size:16px">${esc(dn(me.nick))}</b><div class="nt" style="margin:2px 0 0">@${esc(me.nick)}</div><div class="nt" style="margin:0">${esc(PROFILE.bio||'Расскажите о себе')}</div></div>`;
function profChanged(re){saveProfile();pushProfile();if(re)renderSet();else{const p=$('pPrev');if(p)p.innerHTML=profPrev()}renderSide();renderMsgs()}
function openSet(p){setPage=p||'home';renderSet();$('set').classList.add('show')}
function renderSet(){
  const b=$('setBody');if(!b||!me)return;
  const P=setPage,bk=`<button class="btn g sm bkb" data-a="setHome">${IK('chevL',14)}Назад</button>`;
  const hd=t=>`<div class="sth">${P=='home'?'':bk}<h3>${t}</h3></div>`;
  const row=(ic,t,sub,a,n)=>`<button class="it srow" data-a="${a}" data-n="${n==null?'':n}"><span class="ico">${ic}</span><span class="nm">${t}<small>${sub}</small></span><span class="chev">${IK('chevR',16)}</span></button>`;
  const tg=(k,t,sub)=>`<button class="it" data-a="tgl" data-n="${k}"><span class="nm">${t}<small>${sub}</small></span><span class="sw2 ${SET[k]?'on':''}"></span></button>`;
  let h='';
  if(P=='home'){
    h=hd('Настройки')+`<button class="pcard" data-a="sp" data-n="profile" style="width:100%;text-align:left">${av(me.nick)}<div style="min-width:0"><b style="font-size:16px">${esc(dn(me.nick))}</b><div class="nt" style="margin:2px 0 0">@${esc(me.nick)} · ${esc(me.email)}</div><div class="nt" style="margin:0">${esc(PROFILE.status||'Задайте статус')}</div></div></button>`
    +row(IK('user'),'Профиль','Имя, фото, цвет, о себе','sp','profile')
    +row(IK('bell'),'Уведомления','Звуки, предпросмотр, кто зашёл в сеть','sp','notif')
    +row(IK('headphones'),'Звук и микрофон','Динамик, микрофон, качество звонка','sp','audio')
    +row(IK('shield'),'Конфиденциальность','Кто видит профиль и кто может писать','sp','privacy')
    +row(IK('palette'),'Оформление','Тема, акцент, фон чата, размер текста','sp','look')
    +row(IK('globe'),'Язык',(typeof langInfo=='function'?langInfo(LANG).n:'Русский'),'langOpen')
    +row(IK('lock'),'Безопасность','Облачный пароль, 2FA, устройства','sec')
    +row(IK('users'),'Аккаунты',accs.length+' из '+MAX_ACC,'sp','accs')
    +row(IK('db'),'Данные','Очистка и сброс','sp','data')
    +row(IK('info'),'О YChat','Версия '+VER+' · ранний доступ','sp','about')
    +`<div class="acts"><button class="btn" data-a="setClose">Готово</button></div>`;
  }else if(P=='profile'){
    h=hd('Профиль')+`<div class="pcard" id="pPrev">${profPrev()}</div>
    <label class="lb">Имя</label><input class="fi" id="p_name" maxlength="30" value="${esc(PROFILE.name)}" placeholder="${esc(me.nick)}" autocomplete="off">
    <label class="lb">О себе</label><input class="fi" id="p_bio" maxlength="140" value="${esc(PROFILE.bio)}" autocomplete="off">
    <label class="lb">Статус</label><input class="fi" id="p_status" maxlength="60" value="${esc(PROFILE.status)}" placeholder="например: играю в Minecraft" autocomplete="off">
    <h4>Аватар</h4><div class="sw">${['-',...EMO_AV].map(e=>`<button class="ech ${(PROFILE.emoji||'-')==e?'on':''}" data-a="pEmoji" data-n="${e}">${e=='-'?'Аа':e}</button>`).join('')}</div>
    <h4>Цвет</h4><div class="sw">${['-',...COL].map(c=>`<button class="col ${(PROFILE.color||'-')==c?'on':''}" data-a="pColor" data-n="${c}" style="background:${c=='-'?'var(--s3)':c}">${c=='-'?'∅':''}</button>`).join('')}</div>
    <h4>Фото</h4><div class="sw"><button class="btn g sm" data-a="pPhoto">${IK('camera',14)} Загрузить фото</button>${PROFILE.photo?'<button class="btn r sm" data-a="pPhotoDel">Убрать фото</button>':''}</div>${pfxUI()}
    <div class="nt" style="margin-top:14px">Профиль синхронизируется с сервером. Кто именно его видит — настраивается в «Настройки → Конфиденциальность».</div>
    <div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }else if(P=='privacy'){
    const seg=(k,t,sub,opts)=>{const lab={all:'Все',friends:k=='dm'?'Только друзья':'Друзья',none:'Никто'};
      return `<div class="prow"><div class="nm">${t}<small>${sub}</small></div><div class="seg" data-k="${k}" data-o="${opts.join(',')}" style="--n:${opts.length};--i:${Math.max(0,opts.indexOf(PRIV[k]))}"><i></i>${opts.map(o=>`<button class="${PRIV[k]==o?'on':''}" data-a="pv" data-n="${k}:${o}">${lab[o]}</button>`).join('')}</div></div>`};
    const A3=['all','friends','none'];
    h=hd('Конфиденциальность')+`<div class="nt">Пока человек не ваш друг, он видит вас как «Аноним» — если вы не выбрали «Все». Так выглядит ваш профиль:</div><div class="vpair" id="pvPrev">${privPrev()}</div>`
    +seg('v_avatar','Аватар','Фото, эмодзи и цвет',A3)+seg('v_name','Имя','Отображаемое имя',A3)+seg('v_bio','О себе','Описание профиля',A3)+seg('v_status','Статус','Например: играю в Minecraft',A3)
    +`<h4>Сообщения</h4>`+seg('dm','Кто может мне писать','Незнакомцы пишут анонимно, пока вы их не примете',['all','friends'])
    +(BLK.length?`<h4>Заблокированные</h4>`+BLK.map(k=>`<div class="sr blk">${av(k,1)}<div class="nm"><b>@${esc(k)}</b></div><button class="btn g sm" data-a="unblk" data-n="${esc(k)}">Разблокировать</button></div>`).join(''):'')
    +`<div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }else if(P=='audio'){
    if(!DEV.t||Date.now()-DEV.t>4000)loadDevices();
    const opt=(arr,cur)=>'<option value="">По умолчанию</option>'+arr.map((d,i)=>`<option value="${esc(d.deviceId)}"${d.deviceId==cur?' selected':''}>${esc(d.label||('Устройство '+(i+1)))}</option>`).join('');
    h=hd('Звук и микрофон')
    +(DEV.noLabel?`<div class="nt">Чтобы увидеть названия устройств, разрешите доступ к микрофону.</div><button class="btn g sm" data-a="devPerm">${IK('mic',14)} Разрешить микрофон</button>`:'')
    +`<label class="lb">Микрофон</label><select class="fi" id="s_mic">${opt(DEV.in,SET.mic)}</select>
    <div class="mtr"><i id="mtrBar"></i></div>
    <div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn g sm" data-a="micTest">${MT?IK('stop',14)+' Остановить проверку':IK('mic',14)+' Проверить микрофон'}</button></div>
    <label class="lb">Динамик / наушники</label>`
    +(supSink()?`<select class="fi" id="s_spk">${opt(DEV.out,SET.spk)}</select><div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn g sm" data-a="spkTest">${IK('speaker',14)} Проверить звук</button></div>`:'<div class="nt">Этот браузер не умеет выбирать динамик (работает в Chrome, Edge, Opera). Звук идёт на устройство по умолчанию.</div>')
    +`<label class="lb">Громкость собеседника</label><input type="range" id="s_vol" min="0" max="100" value="${Math.round(SET.vol*100)}">
    <h4>Качество звука</h4>`
    +tg('ec','Подавление эха','Чтобы собеседник не слышал себя из ваших колонок')
    +tg('ns','Шумоподавление','Убирает фоновый шум: клавиатуру, вентилятор')
    +tg('agc','Автоусиление микрофона','Выравнивает громкость голоса')
    +`<div class="nt" style="margin-top:8px">Звонки идут в Opus 48 кГц, около 64 кбит/с, с защитой от потерь пакетов. Переключатели выше применяются со следующего звонка, а выбор микрофона — сразу.</div><div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }else if(P=='notif'){
    h=hd('Уведомления')+tg('sound','Звуки','Сигнал при новом сообщении')+tg('notif','Системные уведомления','Когда вкладка в фоне')+tg('preview','Предпросмотр текста','Показывать начало сообщения')+tg('online','Кто зашёл в сеть','Сообщать в чате YChat, когда друг онлайн')+`<h4>Проверка звука</h4><div class="acts" style="justify-content:flex-start;margin-top:0"><button class="btn g sm" data-a="sndMsg">${IK('msg',14)} Сообщение</button><button class="btn g sm" data-a="sndRing">${IK('phone',14)} Входящий звонок</button></div>`
    +`<div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }else if(P=='look'){
    const sel=appear.theme||'',acs=['#15803d','#1bd96a','#5b8cff','#8b5cf6','#f472b6','#e11d48','#f59e0b','#14b8a6'],
      cur0=(appear.acc||'').toLowerCase(),isCust=!!cur0&&!acs.includes(cur0),custom=/^data:/.test(appear.bg||''),
      seg3=[['s','Мелкий'],['m','Обычный'],['l','Крупный']],fi=Math.max(0,seg3.findIndex(x=>x[0]==SET.font));
    h=hd('Оформление')
    +`<div class="lkprev ${appear.bg?'hasbg':''}" id="lkPrev"><div class="m">${avx('Alex',{color:colOf('Alex')},0)}<div><b style="color:${colOf('Alex')}">Alex</b><span class="t">12:30</span><p>Привет! Как тебе новое оформление?</p></div></div><div class="m"><div class="cont"><p>Выглядит отлично, акцент и фон уже видны.</p></div></div><div class="inp"><span class="ph">Написать сообщение…</span><span class="btn">${IK('send',16)}</span></div></div>`
    +`<h4>Тема</h4><div class="thg"><button class="thc ${!sel?'on':''}" data-a="theme" data-n=""><span class="thp auto"><i></i><i></i><i></i></span><span class="thn">Авто</span><span class="thk">${IK('check')}</span></button>`
    +TH.map(t=>`<button class="thc ${sel==t[0]?'on':''}" data-a="theme" data-n="${t[0]}"><span class="thp" style="--b:${t[2]};--s:${t[3]};--c:${t[4]}"><i></i><i></i><i></i></span><span class="thn">${t[1]}</span><span class="thk">${IK('check')}</span></button>`).join('')+`</div>`
    +`<h4>Акцентный цвет</h4><div class="acr">`
    +acs.map(c=>`<button class="acd ${cur0==c?'on':''}" data-a="accSet" data-n="${c}" style="background:${c}" aria-label="Цвет ${c}"></button>`).join('')
    +`<label class="acd cust ${isCust?'on':''}" title="Свой цвет"${isCust?` style="background:${appear.acc}"`:''}>${IK('plus')}<input type="color" id="acc" value="${appear.acc||'#15803d'}" aria-label="Свой цвет"></label><button class="btn g sm" data-a="accReset">Как в теме</button></div>`
    +`<h4>Фон чата</h4><div class="bgr"><button class="bgt ${!appear.bg?'on':''}" data-a="bg" data-n="" title="Без фона" aria-label="Без фона">${IK('x',16)}</button>`
    +BG.filter(x=>x).map(x=>`<button class="bgt ${appear.bg==x?'on':''}" data-a="bg" data-n="${esc(x)}" style="background-image:${x}" aria-label="Фон"></button>`).join('')
    +(custom?`<button class="bgt on" id="bgCustom" title="Ваша картинка" aria-label="Ваша картинка"></button>`:'')
    +`<button class="bgt" data-a="bgFile" title="Загрузить свою картинку" aria-label="Загрузить свою картинку">${IK('upload',18)}</button></div>`
    +`<h4>Размер текста</h4><div class="seg lkseg" data-k="font" style="--n:3;--i:${fi}"><i></i>${seg3.map(x=>`<button class="${SET.font==x[0]?'on':''}" data-a="font" data-n="${x[0]}">${x[1]}</button>`).join('')}</div>`
    +glassUI(tg)+dzUI()+turnUI(tg)+`<h4>Движение</h4>`+tg('motion','Анимации','Плавные переходы окон и списков')
    +`<div class="acts" style="justify-content:space-between"><button class="btn g" data-a="resetLook">Сбросить</button><button class="btn" data-a="setHome">Готово</button></div>`;
  }else if(P=='accs'){
    h=hd('Аккаунты')+`<div class="nt">На одном устройстве можно держать до ${MAX_ACC} аккаунтов и быстро переключаться между ними.</div>`
    +accs.map(a=>`<div class="sr">${av(a.nick,1)}<div class="nm"><b>${esc(a.nick)}${me.nick==a.nick?' <span class="tag on">текущий</span>':''}</b><small>${esc(a.email)}</small></div>${me.nick==a.nick?'':`<button class="btn g sm" data-a="swAcc" data-n="${esc(a.nick)}">Переключить</button>`}</div>`).join('')
    +(accs.length>=MAX_ACC?`<div class="nt" style="margin-top:10px">Лимит достигнут: чтобы добавить другой аккаунт, выйдите из одного из этих.</div>`:'')
    +`<div class="acts" style="justify-content:space-between"><button class="btn" data-a="addAcc" ${accs.length>=MAX_ACC?'disabled':''}>${IK('plus',14)} Добавить (${accs.length}/${MAX_ACC})</button><button class="btn r sm" data-a="logout">Выйти из текущего</button></div>`;
  }else if(P=='data'){
    h=hd('Данные')+`<div class="nt">Сообщения шифруются в браузере перед отправкой — это защита от случайного чтения в базе, но пока не полноценное сквозное шифрование. Здесь — локальные данные этого устройства.</div>`
    +tg('remember','Запоминать вход на устройстве','Выкл — вход сбрасывается при закрытии вкладки')+row(IK('bell'),'Очистить журнал YChat','Уведомления официального чата','offClear')+row(IK('palette'),'Сбросить оформление','Тема, акцент, фон, размер текста','resetLook')+row(IK('user'),'Сбросить профиль','Имя, фото, цвет, о себе','resetProf')
    +`<div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }else{
    h=hd('О YChat')+`<div class="logoBig" data-a="egg"></div><div style="text-align:center"><b style="font-size:18px">YChat</b><div class="nt">Версия ${VER} · ранний доступ</div></div>
    <div class="nt" style="margin-top:12px">⚠️ Это только первые версии YChat. Многое ещё сыро, но дальше всё будет нормально — быстрее, удобнее и красивее.</div>
    <div class="nt">📜 Раньше YChat был обычной «приглашалкой» друзей в YLauncher. Из неё вырос отдельный мессенджер: личные чаты, голосовые звонки, шифрование.</div>
    <div class="nt">🐞 Нашли баг или угрозу? Напишите в официальном чате — сообщение придёт разработчику на почту.</div>`
    +row(IK('mail'),'Написать разработчику','Официальный чат YChat','toOff')
    +`<div class="acts"><button class="btn" data-a="setHome">Готово</button></div>`;
  }
  const dirn=(P!==lastSetPage&&$('set').classList.contains('show'))?(P=='home'?'pgback':'pgin'):'';lastSetPage=P;
  b.innerHTML=`<div class="pgw ${dirn}">${h}</div>`;if(P=='look')paintPrev();
}
