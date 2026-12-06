'use strict';
/* ============================================================ v1.3: языки интерфейса
   • при первом запуске показывается обязательный выбор языка (без выбора дальше не пустит);
     сверху — языки, подходящие по региону/часовому поясу/языку браузера;
   • язык хранится в localStorage ('ychat.lang'), меняется в Настройки → Язык и на экране входа;
   • исходный язык кода — русский, перевод накладывается на лету (тексты, подсказки, уведомления, диалоги, даты);
   • ru, uk, en переведены полностью; pl, de, es, tr — основные экраны и голосовые функции, остальное показывается по-английски. */

const LANGS=[
  {c:'ru',n:'Русский',e:'Russian',loc:'ru-RU',i:0},
  {c:'uk',n:'Українська',e:'Ukrainian',loc:'uk-UA',i:1},
  {c:'en',n:'English',e:'English',loc:'en-GB',i:2},
  {c:'pl',n:'Polski',e:'Polish',loc:'pl-PL',i:3},
  {c:'de',n:'Deutsch',e:'German',loc:'de-DE',i:4},
  {c:'es',n:'Español',e:'Spanish',loc:'es-ES',i:5},
  {c:'tr',n:'Türkçe',e:'Turkish',loc:'tr-TR',i:6}
];
/* тексты самого экрана выбора языка */
const LGT={
  ru:{t:'Выберите язык',s:'Его можно сменить позже в настройках',go:'Продолжить',rec:'Для вашего региона',all:'Все языки',no:'Отмена'},
  uk:{t:'Оберіть мову',s:'Її можна змінити пізніше в налаштуваннях',go:'Продовжити',rec:'Для вашого регіону',all:'Усі мови',no:'Скасувати'},
  en:{t:'Choose your language',s:'You can change it later in Settings',go:'Continue',rec:'For your region',all:'All languages',no:'Cancel'},
  pl:{t:'Wybierz język',s:'Możesz to zmienić później w ustawieniach',go:'Dalej',rec:'Dla Twojego regionu',all:'Wszystkie języki',no:'Anuluj'},
  de:{t:'Sprache wählen',s:'Du kannst sie später in den Einstellungen ändern',go:'Weiter',rec:'Für deine Region',all:'Alle Sprachen',no:'Abbrechen'},
  es:{t:'Elige tu idioma',s:'Puedes cambiarlo más tarde en Ajustes',go:'Continuar',rec:'Para tu región',all:'Todos los idiomas',no:'Cancelar'},
  tr:{t:'Dilini seç',s:'Daha sonra Ayarlar’dan değiştirebilirsin',go:'Devam',rec:'Bölgen için',all:'Tüm diller',no:'İptal'}
};
/* страна → язык (для подсказки «для вашего региона») */
const REG2LANG={UA:'uk',RU:'ru',BY:'ru',KZ:'ru',KG:'ru',MD:'ru',AM:'ru',AZ:'ru',UZ:'ru',TJ:'ru',PL:'pl',DE:'de',AT:'de',CH:'de',LI:'de',LU:'de',
  ES:'es',MX:'es',AR:'es',CO:'es',CL:'es',PE:'es',VE:'es',EC:'es',UY:'es',PY:'es',BO:'es',CR:'es',PA:'es',DO:'es',GT:'es',CU:'es',TR:'tr',CY:'tr',
  US:'en',GB:'en',IE:'en',CA:'en',AU:'en',NZ:'en',IN:'en',ZA:'en',SG:'en',PH:'en'};
const TZ2REG={'Europe/Kiev':'UA','Europe/Kyiv':'UA','Europe/Uzhgorod':'UA','Europe/Zaporozhye':'UA','Europe/Simferopol':'UA',
  'Europe/Moscow':'RU','Europe/Kaliningrad':'RU','Europe/Samara':'RU','Asia/Yekaterinburg':'RU','Asia/Omsk':'RU','Asia/Novosibirsk':'RU','Asia/Krasnoyarsk':'RU','Asia/Irkutsk':'RU','Asia/Yakutsk':'RU','Asia/Vladivostok':'RU','Asia/Magadan':'RU','Asia/Kamchatka':'RU',
  'Europe/Minsk':'BY','Asia/Almaty':'KZ','Asia/Aqtau':'KZ','Asia/Aqtobe':'KZ','Asia/Bishkek':'KG','Europe/Chisinau':'MD','Asia/Yerevan':'AM','Asia/Baku':'AZ','Asia/Tashkent':'UZ',
  'Europe/Warsaw':'PL','Europe/Berlin':'DE','Europe/Vienna':'AT','Europe/Zurich':'CH','Europe/Madrid':'ES','Atlantic/Canary':'ES','Europe/Istanbul':'TR','Asia/Istanbul':'TR',
  'America/Mexico_City':'MX','America/Argentina/Buenos_Aires':'AR','America/Bogota':'CO','America/Santiago':'CL','America/Lima':'PE','America/Caracas':'VE',
  'Europe/London':'GB','Europe/Dublin':'IE','America/New_York':'US','America/Chicago':'US','America/Denver':'US','America/Los_Angeles':'US','America/Toronto':'CA','Australia/Sydney':'AU','Pacific/Auckland':'NZ','Asia/Kolkata':'IN'};

const LS_LANG='ychat.lang';
let LANG='ru';
const langOk=c=>LANGS.some(l=>l.c==c);
function langStored(){try{const v=localStorage.getItem(LS_LANG);return langOk(v)?v:null}catch(e){return null}}
function langSave(c){try{localStorage.setItem(LS_LANG,c)}catch(e){}}
const langInfo=c=>LANGS.find(l=>l.c==c)||LANGS[0];
LANG=langStored()||'ru';

/*TR-START*/
/* ---------- словарь: [ru, uk, en, pl, de, es, tr]; если языка нет — берётся английский ---------- */
const DICT=[
/* --- основное меню, шапка, вход --- */
["Чаты","Чати","Chats","Czaty","Chats","Chats","Sohbetler"],
["Серверы","Сервери","Servers","Serwery","Server","Servidores","Sunucular"],
["Безопасность","Безпека","Security","Bezpieczeństwo","Sicherheit","Seguridad","Güvenlik"],
["Настройки","Налаштування","Settings","Ustawienia","Einstellungen","Ajustes","Ayarlar"],
["Отмена","Скасувати","Cancel","Anuluj","Abbrechen","Cancelar","İptal"],
["Готово","Готово","Done","Gotowe","Fertig","Listo","Tamam"],
["Назад","Назад","Back","Wstecz","Zurück","Atrás","Geri"],
["‹ Назад","‹ Назад","‹ Back","‹ Wstecz","‹ Zurück","‹ Atrás","‹ Geri"],
["Вход","Вхід","Sign in","Logowanie","Anmelden","Entrar","Giriş"],
["Регистрация","Реєстрація","Sign up","Rejestracja","Registrieren","Registro","Kayıt"],
["Почта","Пошта","Email","E-mail","E-Mail","Correo","E-posta"],
["Пароль","Пароль","Password","Hasło","Passwort","Contraseña","Şifre"],
["Пароль (минимум 8 символов)","Пароль (мінімум 8 символів)","Password (at least 8 characters)","Hasło (min. 8 znaków)","Passwort (mindestens 8 Zeichen)","Contraseña (mínimo 8 caracteres)","Şifre (en az 8 karakter)"],
["Войти","Увійти","Sign in","Zaloguj się","Anmelden","Entrar","Giriş yap"],
["Создать аккаунт","Створити акаунт","Create account","Utwórz konto","Konto erstellen","Crear cuenta","Hesap oluştur"],
["Продолжить","Продовжити","Continue","Dalej","Weiter","Continuar","Devam"],
["ранняя версия","рання версія","early version","wczesna wersja","frühe Version","versión temprana","erken sürüm"],
["Войдите аккаунтом YLauncher или создайте новый — нужна только почта и пароль, без номера телефона.","Увійдіть акаунтом YLauncher або створіть новий — потрібні лише пошта й пароль, без номера телефону.","Sign in with your YLauncher account or create a new one — only an email and password are needed, no phone number.","Zaloguj się kontem YLauncher lub utwórz nowe — potrzebny jest tylko e-mail i hasło, bez numeru telefonu.","Melde dich mit deinem YLauncher-Konto an oder erstelle ein neues – nur E-Mail und Passwort nötig, keine Telefonnummer.","Inicia sesión con tu cuenta de YLauncher o crea una nueva: solo necesitas correo y contraseña, sin número de teléfono.","YLauncher hesabınla giriş yap veya yeni bir hesap oluştur — yalnızca e-posta ve şifre yeterli, telefon numarası gerekmez."],
["Ник (необязательно — придумаем сами)","Нікнейм (необов’язково — вигадаємо самі)","Nickname (optional — we’ll make one up)","Pseudonim (opcjonalnie — wymyślimy sami)","Spitzname (optional – wir denken uns einen aus)","Apodo (opcional: lo inventamos nosotros)","Takma ad (isteğe bağlı — biz uydururuz)"],
["Код из приложения-аутентификатора (или резервный код)","Код із застосунку-автентифікатора (або резервний код)","Code from your authenticator app (or a backup code)"],
["Облачный пароль","Хмарний пароль","Cloud password"],
["Подсказка:","Підказка:","Hint:"],
["Нужен защищённый контекст: откройте страницу по https:// или с localhost.","Потрібен захищений контекст: відкрийте сторінку через https:// або з localhost.","A secure context is required: open the page over https:// or from localhost."],
["Введите корректную почту","Введіть коректну пошту","Enter a valid email"],
["Введите пароль","Введіть пароль","Enter your password"],
["Ник: 3–16 символов, латиница, цифры, _","Нікнейм: 3–16 символів, латиниця, цифри, _","Nickname: 3–16 characters, Latin letters, digits, _"],
["Пароль — минимум 8 символов","Пароль — мінімум 8 символів","Password — at least 8 characters"],
["Слишком много попыток регистрации, попробуйте позже","Забагато спроб реєстрації, спробуйте пізніше","Too many sign-up attempts, try again later"],
["Этот ник занят","Цей нікнейм зайнятий","This nickname is taken"],
["Эта почта уже используется","Ця пошта вже використовується","This email is already in use"],
["Не удалось создать аккаунт","Не вдалося створити акаунт","Couldn’t create the account"],
["Введите код","Введіть код","Enter the code"],
["Введите облачный пароль","Введіть хмарний пароль","Enter your cloud password"],
["Неверный облачный пароль","Невірний хмарний пароль","Wrong cloud password"],
["Неверная почта или пароль","Невірна пошта або пароль","Wrong email or password"],
["Не удалось войти","Не вдалося увійти","Couldn’t sign in"],
/* --- ошибки сервера / сеть --- */
["Слишком часто, подождите немного","Занадто часто, зачекайте трохи","Too many requests, please wait a moment"],
["Не удалось получить проверку","Не вдалося отримати перевірку","Couldn’t get the verification challenge"],
["Нет связи с сервером","Немає зв’язку із сервером","No connection to the server"],
["На сервере не установлена функция","На сервері не встановлено функцію","The function is not installed on the server"],
["Выполните нужный supabase_*.sql в SQL Editor.","Виконайте потрібний supabase_*.sql у SQL Editor.","Run the required supabase_*.sql in the SQL Editor."],
["Сервер отказал в доступе","Сервер відмовив у доступі","The server denied access"],
["в базе не выданы права на функцию — выполните ychat_full.sql","у базі не видано прав на функцію — виконайте ychat_full.sql","the database has no permission for the function — run ychat_full.sql"],
["Ошибка сервера","Помилка сервера","Server error"],
["Проверка на бота не пройдена — повторите попытку","Перевірку на бота не пройдено — повторіть спробу","Bot check failed — please try again"],
["Сессия истекла — войдите заново","Сесія завершилась — увійдіть знову","Session expired — please sign in again"],
["Слишком много попыток. Подождите 15 минут","Забагато спроб. Зачекайте 15 хвилин","Too many attempts. Wait 15 minutes"],
["Неверный пароль","Невірний пароль","Wrong password"],
["Неверный код","Невірний код","Wrong code"],
["Некорректные данные","Некоректні дані","Invalid data"],
["Уже включено","Уже ввімкнено","Already enabled"],
["Не найдено","Не знайдено","Not found"],
["Слишком часто, подождите","Занадто часто, зачекайте","Too often, please wait"],
["Вы не друзья","Ви не друзі","You are not friends"],
["Это вы сами","Це ви самі","That’s you"],
["Пользователь с таким ником не найден","Користувача з таким нікнеймом не знайдено","No user with that nickname found"],
["Уже в друзьях или запрос уже отправлен","Уже в друзях або запит уже надіслано","Already friends or a request has already been sent"],
["Ошибка","Помилка","Error"],
["Нет ответа сервера","Немає відповіді сервера","No response from the server"],
["Нет сети","Немає мережі","No network"],
["На сервере нет функций E2EE: выполните sql/ychat_e2ee.sql","На сервері немає функцій E2EE: виконайте sql/ychat_e2ee.sql","The server has no E2EE functions: run sql/ychat_e2ee.sql"],
["Сессия недействительна — войдите заново","Сесія недійсна — увійдіть знову","Session is invalid — please sign in again"],
["Сервер отклонил ключ (неверный формат)","Сервер відхилив ключ (невірний формат)","The server rejected the key (wrong format)"],
["Сервер не нашёл ник в ответе ys_state (поля:","Сервер не знайшов нікнейм у відповіді ys_state (поля:","The server found no nickname in the ys_state reply (fields:"],
["воркер ответил","воркер відповів","the worker replied"],
["(проверьте URL и что воркер развёрнут)","(перевірте URL і що воркер розгорнуто)","(check the URL and that the worker is deployed)"],
["воркер не вернул turn:/turns: серверы с username и credential","воркер не повернув turn:/turns: сервери з username і credential","the worker returned no turn:/turns: servers with username and credential"],
["воркер не ответил за 8 секунд","воркер не відповів за 8 секунд","the worker didn’t reply within 8 seconds"],
["воркер вернул не JSON","воркер повернув не JSON","the worker returned non-JSON"],
["запрос заблокирован: добавьте домен воркера в connect-src (CSP) в index.html или включите CORS на воркере","запит заблоковано: додайте домен воркера в connect-src (CSP) в index.html або ввімкніть CORS на воркері","request blocked: add the worker’s domain to connect-src (CSP) in index.html or enable CORS on the worker"],
["YChat нельзя открывать во фрейме (защита от кликджекинга).","YChat не можна відкривати у фреймі (захист від клікджекінгу).","YChat can’t be opened inside a frame (clickjacking protection)."],
/* --- шифрование --- */
["Зачем нужен пароль","Навіщо потрібен пароль","Why a password is needed"],
["Зачем нужен пароль шифрования","Навіщо потрібен пароль шифрування","Why an encryption password is needed"],
["Ваши сообщения шифруются ключом, который создаётся на этом устройстве и не покидает его в открытом виде. Чтобы читать переписку и с другого устройства, копия ключа хранится на сервере — только в зашифрованном виде. Пароль шифрования — это то, чем закрыта эта копия.","Ваші повідомлення шифруються ключем, який створюється на цьому пристрої й не залишає його у відкритому вигляді. Щоб читати листування і з іншого пристрою, копія ключа зберігається на сервері — лише в зашифрованому вигляді. Пароль шифрування — це те, чим закрита ця копія.","Your messages are encrypted with a key that is created on this device and never leaves it in plain form. So that you can read your chats on another device too, a copy of the key is stored on the server — only in encrypted form. The encryption password is what locks that copy."],
["Почему это безопасно","Чому це безпечно","Why this is safe"],
["Пароль не отправляется на сервер: ключ шифруется прямо в браузере (PBKDF2, 600 000 итераций + AES-256-GCM). Сервер, его администратор или тот, кто получил доступ к базе, видит лишь набор случайных байтов и не может прочитать сообщения.","Пароль не надсилається на сервер: ключ шифрується просто в браузері (PBKDF2, 600 000 ітерацій + AES-256-GCM). Сервер, його адміністратор або той, хто отримав доступ до бази, бачить лише набір випадкових байтів і не може прочитати повідомлення.","The password is never sent to the server: the key is encrypted right in the browser (PBKDF2, 600,000 iterations + AES-256-GCM). The server, its administrator, or anyone who gets access to the database sees only random bytes and can’t read your messages."],
["Созданный автоматически пароль — 20 случайных символов (около 100 бит), подобрать его практически невозможно. Он не связан с паролем аккаунта: утечка одного не раскрывает другое.","Автоматично створений пароль — 20 випадкових символів (близько 100 біт), підібрати його практично неможливо. Він не пов’язаний із паролем акаунта: витік одного не розкриває інший.","The automatically generated password is 20 random characters (about 100 bits) and practically impossible to guess. It is unrelated to your account password: leaking one doesn’t reveal the other."],
["Что важно знать","Що важливо знати","Good to know"],
["Пароль сохраняется на этом устройстве, и его можно посмотреть в разделе «Безопасность», чтобы войти на другом устройстве. Тот, кто получит доступ к вашему открытому браузеру, сможет его увидеть — не оставляйте устройство без присмотра.","Пароль зберігається на цьому пристрої, і його можна переглянути в розділі «Безпека», щоб увійти на іншому пристрої. Той, хто отримає доступ до вашого відкритого браузера, зможе його побачити — не залишайте пристрій без нагляду.","The password is saved on this device and can be viewed under “Security” to sign in on another device. Anyone with access to your open browser could see it — don’t leave your device unattended."],
["Если пароль потерян на всех устройствах, восстановить его нельзя: останется создать новый ключ командой /e2ee-reset, но старые сообщения станут нечитаемыми.","Якщо пароль втрачено на всіх пристроях, відновити його не можна: залишиться створити новий ключ командою /e2ee-reset, але старі повідомлення стануть нечитабельними.","If the password is lost on all devices it can’t be recovered: you can only create a new key with the /e2ee-reset command, and old messages will become unreadable."],
["Он закрывает копию вашего ключа шифрования, которая хранится на сервере. Благодаря ей вы сможете читать переписку и на другом устройстве.","Він закриває копію вашого ключа шифрування, яка зберігається на сервері. Завдяки їй ви зможете читати листування і на іншому пристрої.","It locks the copy of your encryption key stored on the server. Thanks to it you can read your chats on another device too."],
["Сервер пароль не видит: ключ шифруется в вашем браузере, а без пароля это просто случайные байты.","Сервер пароля не бачить: ключ шифрується у вашому браузері, а без пароля це просто випадкові байти.","The server never sees the password: the key is encrypted in your browser, and without the password it’s just random bytes."],
["Где его найти:","Де його знайти:","Where to find it:"],
["«Безопасность» → «Пароль шифрования» → «Показать пароль». Оттуда его можно скопировать и ввести на новом устройстве.","«Безпека» → «Пароль шифрування» → «Показати пароль». Звідти його можна скопіювати й ввести на новому пристрої.","“Security” → “Encryption password” → “Show password”. From there you can copy it and enter it on a new device."],
["Если пароль потерян на всех устройствах, восстановить его нельзя — останется создать новый ключ (/e2ee-reset), и старые сообщения станут нечитаемыми.","Якщо пароль втрачено на всіх пристроях, відновити його не можна — залишиться створити новий ключ (/e2ee-reset), і старі повідомлення стануть нечитабельними.","If the password is lost on all devices it can’t be recovered — you can only create a new key (/e2ee-reset), and old messages will become unreadable."],
["Подробнее","Докладніше","Learn more"],
["Понятно","Зрозуміло","Got it"],
["Новый","Новий","New"],
["Создать новый пароль","Створити новий пароль","Generate a new password"],
["Копировать","Копіювати","Copy"],
["Скопировано","Скопійовано","Copied"],
["Показать","Показати","Show"],
["Скрыть","Сховати","Hide"],
["Включить сквозное шифрование","Увімкнути наскрізне шифрування","Turn on end-to-end encryption"],
["Чтобы читать переписку на других устройствах, ключ шифрования хранится на сервере под этим паролем. Мы создали надёжный пароль за вас — его можно заменить своим. Позже он всегда доступен в разделе «Безопасность».","Щоб читати листування на інших пристроях, ключ шифрування зберігається на сервері під цим паролем. Ми створили надійний пароль за вас — його можна замінити своїм. Пізніше він завжди доступний у розділі «Безпека».","To read your chats on other devices, the encryption key is stored on the server under this password. We generated a strong password for you — you can replace it with your own. It’s always available later under “Security”."],
["Пароль шифрования","Пароль шифрування","Encryption password"],
["Включить","Увімкнути","Turn on"],
["Позже","Пізніше","Later"],
["Пароль слишком короткий (минимум 10 символов)","Пароль закороткий (мінімум 10 символів)","Password is too short (at least 10 characters)"],
["Сервер без поддержки E2EE: выполните sql/ychat_e2ee.sql","Сервер без підтримки E2EE: виконайте sql/ychat_e2ee.sql","Server without E2EE support: run sql/ychat_e2ee.sql"],
["Неверный пароль шифрования","Невірний пароль шифрування","Wrong encryption password"],
["Ключ повреждён","Ключ пошкоджено","The key is damaged"],
["Разблокировать шифрование","Розблокувати шифрування","Unlock encryption"],
["Введите пароль шифрования, заданный при включении E2EE. Если вы входите с нового устройства — откройте «Безопасность → Пароль шифрования» на старом и скопируйте его оттуда.","Введіть пароль шифрування, заданий під час ввімкнення E2EE. Якщо ви входите з нового пристрою — відкрийте «Безпека → Пароль шифрування» на старому й скопіюйте його звідти.","Enter the encryption password you set when you turned on E2EE. If you’re signing in from a new device, open “Security → Encryption password” on the old one and copy it from there."],
["Разблокировать","Розблокувати","Unlock"],
["Шифрование не разблокировано: новые сообщения пойдут по слабой схеме. Перезагрузите страницу, чтобы повторить.","Шифрування не розблоковано: нові повідомлення підуть за слабкою схемою. Перезавантажте сторінку, щоб повторити.","Encryption isn’t unlocked: new messages will use the weaker scheme. Reload the page to try again."],
["Создать новые ключи шифрования? Старые сообщения станут нечитаемыми.","Створити нові ключі шифрування? Старі повідомлення стануть нечитабельними.","Create new encryption keys? Old messages will become unreadable."],
["Новый ключ создан","Новий ключ створено","New key created"],
["Ключ шифрования @","Ключ шифрування @","Encryption key of @"],
["изменился (новое устройство или подмена на сервере).","змінився (новий пристрій або підміна на сервері).","has changed (new device or tampering on the server)."],
["Сверьте код командой /safety другим каналом.","Звірте код командою /safety іншим каналом.","Compare the code with the /safety command over another channel."],
["Доверять новому ключу?","Довіряти новому ключу?","Trust the new key?"],
["Отправка отменена: ключ собеседника не подтверждён","Надсилання скасовано: ключ співрозмовника не підтверджено","Sending cancelled: the other person’s key isn’t confirmed"],
["У собеседника пропал ключ шифрования — отправка отменена (возможна подмена на сервере)","У співрозмовника зник ключ шифрування — надсилання скасовано (можлива підміна на сервері)","The other person’s encryption key disappeared — sending cancelled (possible tampering on the server)"],
["Не удалось получить ключ шифрования собеседника","Не вдалося отримати ключ шифрування співрозмовника","Couldn’t get the other person’s encryption key"],
["ещё не включил(а) сквозное шифрование — сообщения защищены слабее","ще не ввімкнув(ла) наскрізне шифрування — повідомлення захищені слабше","hasn’t turned on end-to-end encryption yet — messages are less protected"],
["Сквозное шифрование не активно на этом устройстве — защита слабая","Наскрізне шифрування не активне на цьому пристрої — захист слабкий","End-to-end encryption isn’t active on this device — protection is weak"],
["Нужен, чтобы читать переписку на другом устройстве: войдите в аккаунт там и введите этот пароль.","Потрібен, щоб читати листування на іншому пристрої: увійдіть в акаунт там і введіть цей пароль.","Needed to read your chats on another device: sign in there and enter this password."],
["Показать пароль","Показати пароль","Show password"],
["Шифрование не включено или не разблокировано на этом устройстве","Шифрування не ввімкнено або не розблоковано на цьому пристрої","Encryption isn’t turned on or unlocked on this device"],
["Пароль на этом устройстве не сохранён (ключ создан до обновления). Это пароль, который вы вводили при включении шифрования; если его нет — создайте новый ключ командой /e2ee-reset.","Пароль на цьому пристрої не збережено (ключ створено до оновлення). Це пароль, який ви вводили під час ввімкнення шифрування; якщо його немає — створіть новий ключ командою /e2ee-reset.","The password isn’t saved on this device (the key was created before the update). It’s the password you entered when turning on encryption; if you don’t have it, create a new key with /e2ee-reset."],
/* --- чаты и друзья --- */
["Новое сообщение","Нове повідомлення","New message"],
["Не удалось зашифровать сообщение","Не вдалося зашифрувати повідомлення","Couldn’t encrypt the message"],
["Добавить друга","Додати друга","Add friend","Dodaj znajomego","Freund hinzufügen","Añadir amigo","Arkadaş ekle"],
["Ник друга","Нікнейм друга","Friend’s nickname"],
["Некорректный ник","Некоректний нікнейм","Invalid nickname"],
["Теперь вы друзья с","Тепер ви друзі з","You are now friends with"],
["Запрос отправлен","Запит надіслано","Request sent"],
["запрос отправлен","запит надіслано","request sent"],
["Написать по нику","Написати за нікнеймом","Message by nickname"],
["Запросы в друзья","Запити в друзі","Friend requests","Zaproszenia do znajomych","Freundschaftsanfragen","Solicitudes de amistad","Arkadaşlık istekleri"],
["Друзья —","Друзі —","Friends —","Znajomi —","Freunde —","Amigos —","Arkadaşlar —"],
["Пока никого. Нажмите","Поки нікого. Натисніть","No one yet. Tap"],
["и введите ник друга.","і введіть нікнейм друга.","and enter your friend’s nickname."],
["Ожидают ответа","Чекають відповіді","Awaiting reply"],
["Незнакомцы —","Незнайомці —","Strangers —"],
["официальный чат","офіційний чат","official chat"],
["не в друзьях","не в друзях","not a friend"],
["Опишите баг, угрозу или идею…","Опишіть баг, загрозу або ідею…","Describe a bug, threat or idea…"],
["Написать сообщение…","Написати повідомлення…","Type a message…","Napisz wiadomość…","Nachricht schreiben…","Escribe un mensaje…","Mesaj yaz…"],
["Сегодня","Сьогодні","Today"],
["Вчера","Вчора","Yesterday"],
["в сети","в мережі","online"],
["не в сети","не в мережі","offline"],
["в игре","у грі","in game"],
["Аноним","Анонім","Anonymous"],
["Баг","Баг","Bug"],
["Угроза","Загроза","Threat"],
["Идея","Ідея","Idea"],
["Тип:","Тип:","Type:"],
["Выберите друга слева или добавьте нового кнопкой ＋","Оберіть друга ліворуч або додайте нового кнопкою ＋","Pick a friend on the left or add a new one with ＋"],
["Сообщения шифруются в браузере перед отправкой (защита от случайного чтения в базе; это пока не сквозное шифрование).","Повідомлення шифруються в браузері перед надсиланням (захист від випадкового читання в базі; це поки не наскрізне шифрування).","Messages are encrypted in the browser before sending (protection from accidental reading in the database; this isn’t end-to-end encryption yet)."],
["Сообщение удалено","Повідомлення видалено","Message deleted"],
["Ответить","Відповісти","Reply"],
["Реакция","Реакція","Reaction"],
["Изменить","Змінити","Edit"],
["(изм.)","(змін.)","(edited)"],
["Здесь пока пусто. Напишите первое сообщение!","Тут поки порожньо. Напишіть перше повідомлення!","It’s empty here. Write the first message!"],
["Редактирование","Редагування","Editing"],
["Удалить сообщение у обоих?","Видалити повідомлення в обох?","Delete the message for both?"],
["Пока вы не друзья, человек видит вас как «Аноним»: имя, фото и статус скрыты. Он сможет ответить и позвать вас в друзья.","Поки ви не друзі, людина бачить вас як «Анонім»: ім’я, фото й статус приховані. Вона зможе відповісти й запросити вас у друзі.","Until you’re friends, this person sees you as “Anonymous”: your name, photo and status are hidden. They can reply and send you a friend request."],
["Часть вашего профиля открыта всем, остальное скрыто.","Частина вашого профілю відкрита всім, решта прихована.","Part of your profile is public, the rest is hidden."],
["Для этого человека вы — Аноним: имя, фото и статус скрыты, пока вы не станете друзьями.","Для цієї людини ви — Анонім: ім’я, фото й статус приховані, доки ви не станете друзями.","To this person you are Anonymous: name, photo and status stay hidden until you become friends."],
["Введите сообщение","Введіть повідомлення","Enter a message"],
["Сообщение","Повідомлення","Message"],
["Ник","Нікнейм","Nickname"],
["Не удалось отправить","Не вдалося надіслати","Couldn’t send"],
["Этот пользователь не принимает сообщения от незнакомцев","Цей користувач не приймає повідомлення від незнайомців","This user doesn’t accept messages from strangers"],
["Вы уже друзья — пишите в обычном чате","Ви вже друзі — пишіть у звичайному чаті","You’re already friends — write in the regular chat"],
["Подождите ответа: без ответа можно отправить не больше 20 сообщений","Зачекайте на відповідь: без відповіді можна надіслати не більше 20 повідомлень","Wait for a reply: you can send at most 20 messages without a reply"],
["Некорректное сообщение","Некоректне повідомлення","Invalid message"],
["профиль скрыт","профіль прихований","profile hidden"],
["Профиль скрыт: человек ограничил, кто его видит.","Профіль прихований: людина обмежила, хто його бачить.","Profile hidden: this person limited who can see it."],
["Имя для себя","Ім’я для себе","Name for yourself"],
["Незнакомец видит","Незнайомець бачить","A stranger sees"],
["Друг видит","Друг бачить","A friend sees"],
["Сервер не принял профиль: проверьте имя и фото","Сервер не прийняв профіль: перевірте ім’я та фото","The server didn’t accept the profile: check the name and photo"],
["В друзья","У друзі","Add friend"],
["Заблокировать","Заблокувати","Block"],
["Удалить переписку","Видалити листування","Delete conversation"],
["Заблокировать @","Заблокувати @","Block @"],
["Он больше не сможет вам писать.","Він більше не зможе вам писати.","They will no longer be able to message you."],
["Заблокирован:","Заблоковано:","Blocked:"],
["Удалить переписку с @","Видалити листування з @","Delete the conversation with @"],
["Она пропадёт у обоих.","Воно зникне в обох.","It will disappear for both of you."],
["Контакт @","Контакт @","Contact @"],
["Имя (видно только вам)","Ім’я (видно лише вам)","Name (visible only to you)"],
["Эмодзи вместо буквы (необязательно)","Емодзі замість літери (необов’язково)","Emoji instead of a letter (optional)"],
["Имя и эмодзи видны только на этом устройстве.","Ім’я та емодзі видно лише на цьому пристрої.","The name and emoji are visible only on this device."],
["Статус:","Статус:","Status:"],
["теперь ваш друг в YChat. Напишите ему!","тепер ваш друг у YChat. Напишіть йому!","is now your friend on YChat. Write to them!"],
["хочет добавить вас в друзья. Принять можно в списке слева.","хоче додати вас у друзі. Прийняти можна у списку ліворуч.","wants to add you as a friend. You can accept in the list on the left."],
["зашёл в сеть","зайшов(ла) в мережу","came online"],
["Открыть чат","Відкрити чат","Open chat"],
["Написать","Написати","Write"],
["Удалить из друзей","Видалити з друзів","Remove from friends","Usuń ze znajomych","Aus Freunden entfernen","Eliminar de amigos","Arkadaşlardan çıkar"],
["из друзей?","з друзів?","from friends?"],
["Голосовой звонок","Голосовий дзвінок","Voice call","Połączenie głosowe","Sprachanruf","Llamada de voz","Sesli arama"],
["Эмодзи","Емодзі","Emoji"],
["Отправить","Надіслати","Send","Wyślij","Senden","Enviar","Gönder"],
["Закрыть","Закрити","Close","Zamknij","Schließen","Cerrar","Kapat"],
["Выйти","Вийти","Log out","Wyloguj","Abmelden","Salir","Çıkış yap"],
["Сохранить","Зберегти","Save","Zapisz","Speichern","Guardar","Kaydet"],
["Удалить","Видалити","Delete","Usuń","Löschen","Eliminar","Sil"],
["Принять","Прийняти","Accept","Przyjmij","Annehmen","Aceptar","Kabul et"],
["Отклонить","Відхилити","Decline","Odrzuć","Ablehnen","Rechazar","Reddet"],
["Скачать","Завантажити","Download"],
["Создать","Створити","Create"],
["Убрать","Прибрати","Remove"],
["Подтвердить","Підтвердити","Confirm"],
["Отключить","Вимкнути","Turn off"],
["Завершить","Завершити","End"],
["Сменить","Змінити","Change"],
["Задать","Задати","Set"],
["Нет","Немає","None"],
["нет","немає","none"],
["Все","Усі","Everyone"],
["Друзья","Друзі","Friends"],
["Только друзья","Лише друзі","Friends only"],
["Никто","Ніхто","Nobody"],
/* --- безопасность --- */
["Аккаунт:","Акаунт:","Account:"],
["Дополнительный пароль при входе","Додатковий пароль під час входу","An extra password when signing in"],
["запасная почта:","запасна пошта:","backup email:"],
["Не задан","Не задано","Not set"],
["включён","увімкнено","on"],
["включена","увімкнена","on"],
["выкл","вимк.","off"],
["Двухфакторная защита (2FA)","Двофакторний захист (2FA)","Two-factor authentication (2FA)"],
["Код из приложения-аутентификатора","Код із застосунку-автентифікатора","Code from an authenticator app"],
["Резервных кодов осталось:","Резервних кодів залишилось:","Backup codes left:"],
["Google Authenticator, Aegis, 2FAS и др.","Google Authenticator, Aegis, 2FAS та ін.","Google Authenticator, Aegis, 2FAS and others"],
["Новые коды","Нові коди","New codes"],
["Активные устройства —","Активні пристрої —","Active devices —"],
["Неизвестное устройство","Невідомий пристрій","Unknown device"],
["это устройство","цей пристрій","this device"],
["Завершить все остальные","Завершити всі інші","End all others"],
["Текущий облачный пароль","Поточний хмарний пароль","Current cloud password"],
["Новый облачный пароль (минимум 6 символов)","Новий хмарний пароль (мінімум 6 символів)","New cloud password (at least 6 characters)"],
["Повторите пароль","Повторіть пароль","Repeat the password"],
["Подсказка (необязательно)","Підказка (необов’язково)","Hint (optional)"],
["Запасная почта (необязательно)","Запасна пошта (необов’язково)","Backup email (optional)"],
["Сменить облачный пароль","Змінити хмарний пароль","Change cloud password"],
["Задать облачный пароль","Задати хмарний пароль","Set a cloud password"],
["Пароль слишком короткий","Пароль закороткий","Password is too short"],
["Пароли не совпадают","Паролі не збігаються","Passwords don’t match"],
["Подсказка не должна содержать пароль","Підказка не повинна містити пароль","The hint must not contain the password"],
["Этот пароль спрашивается при входе с нового устройства — в дополнение к паролю аккаунта. Если забудете, восстановить его нельзя.","Цей пароль запитується під час входу з нового пристрою — на додачу до пароля акаунта. Якщо забудете, відновити його не можна.","This password is asked when signing in from a new device, in addition to your account password. If you forget it, it can’t be recovered."],
["Убрать облачный пароль","Прибрати хмарний пароль","Remove cloud password"],
["Включить 2FA","Увімкнути 2FA","Turn on 2FA"],
["Код из приложения (6 цифр)","Код із застосунку (6 цифр)","Code from the app (6 digits)"],
["Добавьте ключ в приложение-аутентификатор вручную (тип «по времени», SHA-1, 6 цифр):","Додайте ключ у застосунок-автентифікатор вручну (тип «за часом», SHA-1, 6 цифр):","Add the key to your authenticator app manually (time-based, SHA-1, 6 digits):"],
["Открыть в приложении","Відкрити в застосунку","Open in app"],
["(если оно установлено на этом устройстве). Затем введите первый код.","(якщо його встановлено на цьому пристрої). Потім введіть перший код.","(if it’s installed on this device). Then enter the first code."],
["Отключить 2FA","Вимкнути 2FA","Turn off 2FA"],
["Код из приложения или резервный код","Код із застосунку або резервний код","Code from the app or a backup code"],
["Новые резервные коды","Нові резервні коди","New backup codes"],
["Код из приложения","Код із застосунку","Code from the app"],
["Старые коды перестанут работать.","Старі коди перестануть працювати.","Old codes will stop working."],
["Резервные коды","Резервні коди","Backup codes"],
["Сохраните эти коды в надёжном месте — они показываются один раз. Каждым кодом можно войти один раз, если нет доступа к приложению.","Збережіть ці коди в надійному місці — вони показуються один раз. Кожним кодом можна увійти один раз, якщо немає доступу до застосунку.","Keep these codes somewhere safe — they’re shown only once. Each code can be used to sign in once if you can’t access the app."],
["Загрузка…","Завантаження…","Loading…"],
/* --- звонки --- */
["Звоним…","Дзвонимо…","Calling…"],
["Входящий звонок","Вхідний дзвінок","Incoming call"],
["Входящий голосовой звонок","Вхідний голосовий дзвінок","Incoming voice call"],
["Соединение…","З’єднання…","Connecting…"],
["HD-звук · Opus 48 кГц ·","HD-звук · Opus 48 кГц ·","HD audio · Opus 48 kHz ·"],
["IP скрыт","IP приховано","IP hidden"],
["Вы показываете экран · 720p","Ви показуєте екран · 720p","You’re sharing your screen · 720p"],
["показывает экран","показує екран","is sharing their screen"],
["Остановить","Зупинити","Stop"],
["На весь экран","На весь екран","Full screen"],
["Микрофон","Мікрофон","Microphone"],
["Стоп","Стоп","Stop"],
["Экран","Екран","Screen"],
["Громкость","Гучність","Volume"],
["Звук","Звук","Sound"],
["Свернуть","Згорнути","Minimize"],
["Свернуть звонок","Згорнути дзвінок","Minimize call"],
["Свернуть (звонок продолжится)","Згорнути (дзвінок триватиме)","Minimize (the call continues)"],
["Развернуть звонок","Розгорнути дзвінок","Expand call"],
["Развернуть","Розгорнути","Expand"],
["Завершить звонок","Завершити дзвінок","End call"],
["Код защиты звонка","Код захисту дзвінка","Call safety code"],
["Включить микрофон","Увімкнути мікрофон","Turn on microphone"],
["Выключить микрофон","Вимкнути мікрофон","Turn off microphone"],
["Выбранный динамик недоступен — используем стандартный","Обраний динамік недоступний — використовуємо стандартний","The selected speaker is unavailable — using the default"],
["Микрофон недоступен: нужен https:// или localhost","Мікрофон недоступний: потрібен https:// або localhost","Microphone unavailable: https:// or localhost is required"],
["Выбранный микрофон не найден — взят стандартный","Обраний мікрофон не знайдено — взято стандартний","The selected microphone wasn’t found — using the default"],
["Нет доступа к микрофону — разрешите его в браузере","Немає доступу до мікрофона — дозвольте його в браузері","No microphone access — allow it in the browser"],
["Микрофон переключён","Мікрофон перемкнено","Microphone switched"],
["Не удалось воспроизвести звук","Не вдалося відтворити звук","Couldn’t play the sound"],
["Соединение потеряно","З’єднання втрачено","Connection lost"],
["Сначала дождитесь соединения","Спершу дочекайтеся з’єднання","Wait for the connection first"],
["Трансляция экрана недоступна в этом браузере (нужен компьютер)","Трансляція екрана недоступна в цьому браузері (потрібен комп’ютер)","Screen sharing isn’t available in this browser (a computer is required)"],
["Не удалось начать трансляцию","Не вдалося почати трансляцію","Couldn’t start sharing"],
["сейчас не в сети. Всё равно позвонить?","зараз не в мережі. Усе одно зателефонувати?","is offline right now. Call anyway?"],
["Не удалось получить TURN-серверы","Не вдалося отримати TURN-сервери","Couldn’t get TURN servers"],
["звонок отменён, чтобы не раскрывать IP","дзвінок скасовано, щоб не розкривати IP","call cancelled so as not to reveal your IP"],
["вход отменён, чтобы не раскрывать IP","вхід скасовано, щоб не розкривати IP","joining cancelled so as not to reveal your IP"],
["Нет ответа","Немає відповіді","No answer"],
["Звонок завершён","Дзвінок завершено","Call ended"],
["Пропущенный звонок","Пропущений дзвінок","Missed call"],
["отклонил(а) звонок","відхилив(ла) дзвінок","declined the call"],
["сейчас занят(а)","зараз зайнятий(а)","is busy right now"],
["Ошибка звонка","Помилка дзвінка","Call error"],
["Сверьте эти эмодзи с собеседником голосом: если совпали — звонок не перехвачен, если нет — завершите его.","Звірте ці емодзі зі співрозмовником голосом: якщо збіглися — дзвінок не перехоплено, якщо ні — завершіть його.","Compare these emoji with the other person by voice: if they match, the call isn’t intercepted; if not, end it."],
["TURN не настроен: ваш IP виден собеседнику.","TURN не налаштовано: ваш IP видно співрозмовнику.","TURN isn’t configured: your IP is visible to the other person."],
["Код безопасности с @","Код безпеки з @","Safety code with @"],
["Сверьте его с собеседником по другому каналу (голос, встреча). Если коды совпали — переписка не перехвачена.","Звірте його зі співрозмовником іншим каналом (голос, зустріч). Якщо коди збіглися — листування не перехоплено.","Compare it with the other person over another channel (voice, in person). If the codes match, the chat hasn’t been intercepted."],
["ещё нет ключа шифрования","ще немає ключа шифрування","has no encryption key yet"],
["Не удалось получить ключ собеседника","Не вдалося отримати ключ співрозмовника","Couldn’t get the other person’s key"],
["Откройте личный чат с человеком","Відкрийте особистий чат з людиною","Open a private chat with a person"],
/* --- оформление --- */
["Светлая","Світла","Light"],
["Песок","Пісок","Sand"],
["Тёмная","Темна","Dark"],
["Полночь","Північ","Midnight"],
["Лес","Ліс","Forest"],
["Роза","Рожева","Rose"],
["Выйти из аккаунта на этом устройстве?","Вийти з акаунта на цьому пристрої?","Log out of the account on this device?"],
["Очистить журнал YChat?","Очистити журнал YChat?","Clear the YChat log?"],
["Сбросить профиль?","Скинути профіль?","Reset the profile?"],
["Нужна картинка PNG, JPEG, WebP или GIF","Потрібна картинка PNG, JPEG, WebP або GIF","A PNG, JPEG, WebP or GIF image is required"],
["Нужна картинка PNG, JPEG, WebP или GIF до 12 МБ","Потрібна картинка PNG, JPEG, WebP або GIF до 12 МБ","A PNG, JPEG, WebP or GIF image up to 12 MB is required"],
["Файл больше 2 МБ","Файл більший за 2 МБ","The file is larger than 2 MB"],
["Не удалось открыть картинку","Не вдалося відкрити картинку","Couldn’t open the image"],
["Картинка слишком сложная — выберите другую","Картинка надто складна — оберіть іншу","The image is too complex — pick another one"],
/* --- настройки --- */
["Расскажите о себе","Розкажіть про себе","Tell us about yourself"],
["Задайте статус","Задайте статус","Set a status"],
["Профиль","Профіль","Profile","Profil","Profil","Perfil","Profil"],
["Имя, фото, цвет, о себе","Ім’я, фото, колір, про себе","Name, photo, colour, about you"],
["Уведомления","Сповіщення","Notifications","Powiadomienia","Benachrichtigungen","Notificaciones","Bildirimler"],
["Звуки, предпросмотр, кто зашёл в сеть","Звуки, попередній перегляд, хто зайшов у мережу","Sounds, preview, who came online"],
["Звук и микрофон","Звук і мікрофон","Sound & microphone","Dźwięk i mikrofon","Ton & Mikrofon","Sonido y micrófono","Ses ve mikrofon"],
["Динамик, микрофон, качество звонка","Динамік, мікрофон, якість дзвінка","Speaker, microphone, call quality"],
["Конфиденциальность","Конфіденційність","Privacy","Prywatność","Datenschutz","Privacidad","Gizlilik"],
["Кто видит профиль и кто может писать","Хто бачить профіль і хто може писати","Who sees your profile and who can message you"],
["Оформление","Оформлення","Appearance","Wygląd","Darstellung","Apariencia","Görünüm"],
["Тема, акцент, фон чата, размер текста","Тема, акцент, тло чату, розмір тексту","Theme, accent, chat background, text size"],
["Облачный пароль, 2FA, устройства","Хмарний пароль, 2FA, пристрої","Cloud password, 2FA, devices"],
["Аккаунты","Акаунти","Accounts","Konta","Konten","Cuentas","Hesaplar"],
["Данные","Дані","Data","Dane","Daten","Datos","Veriler"],
["Очистка и сброс","Очищення та скидання","Cleanup and reset"],
["О YChat","Про YChat","About YChat","O YChat","Über YChat","Acerca de YChat","YChat hakkında"],
["ранний доступ","ранній доступ","early access"],
["Язык","Мова","Language","Język","Sprache","Idioma","Dil"],
["Язык интерфейса","Мова інтерфейсу","Interface language"],
["Имя","Ім’я","Name"],
["О себе","Про себе","About"],
["Статус","Статус","Status"],
["например: играю в Minecraft","наприклад: граю в Minecraft","e.g. playing Minecraft"],
["Например: играю в Minecraft","Наприклад: граю в Minecraft","e.g. playing Minecraft"],
["Аватар","Аватар","Avatar"],
["Цвет","Колір","Colour"],
["Фото","Фото","Photo"],
["Загрузить фото","Завантажити фото","Upload photo"],
["Убрать фото","Прибрати фото","Remove photo"],
["Профиль синхронизируется с сервером. Кто именно его видит — настраивается в «Настройки → Конфиденциальность».","Профіль синхронізується із сервером. Хто саме його бачить — налаштовується в «Налаштування → Конфіденційність».","Your profile syncs with the server. Who exactly can see it is set in “Settings → Privacy”."],
["Пока человек не ваш друг, он видит вас как «Аноним» — если вы не выбрали «Все». Так выглядит ваш профиль:","Поки людина не ваш друг, вона бачить вас як «Анонім» — якщо ви не обрали «Усі». Ось як виглядає ваш профіль:","Until someone is your friend they see you as “Anonymous” — unless you chose “Everyone”. This is what your profile looks like:"],
["Фото, эмодзи и цвет","Фото, емодзі та колір","Photo, emoji and colour"],
["Отображаемое имя","Відображуване ім’я","Display name"],
["Описание профиля","Опис профілю","Profile description"],
["Кто может мне писать","Хто може мені писати","Who can message me"],
["Незнакомцы пишут анонимно, пока вы их не примете","Незнайомці пишуть анонімно, доки ви їх не приймете","Strangers write anonymously until you accept them"],
["Заблокированные","Заблоковані","Blocked"],
["Разблокировать","Розблокувати","Unblock"],
["По умолчанию","За замовчуванням","Default"],
["Чтобы увидеть названия устройств, разрешите доступ к микрофону.","Щоб побачити назви пристроїв, дозвольте доступ до мікрофона.","To see device names, allow microphone access."],
["Разрешить микрофон","Дозволити мікрофон","Allow microphone"],
["Остановить проверку","Зупинити перевірку","Stop test"],
["Проверить микрофон","Перевірити мікрофон","Test microphone"],
["Динамик / наушники","Динамік / навушники","Speaker / headphones"],
["Проверить звук","Перевірити звук","Test sound"],
["Этот браузер не умеет выбирать динамик (работает в Chrome, Edge, Opera). Звук идёт на устройство по умолчанию.","Цей браузер не вміє обирати динамік (працює в Chrome, Edge, Opera). Звук іде на пристрій за замовчуванням.","This browser can’t choose a speaker (works in Chrome, Edge, Opera). Sound goes to the default device."],
["Громкость собеседника","Гучність співрозмовника","Other person’s volume"],
["Качество звука","Якість звуку","Sound quality"],
["Подавление эха","Придушення відлуння","Echo cancellation"],
["Чтобы собеседник не слышал себя из ваших колонок","Щоб співрозмовник не чув себе з ваших колонок","So the other person doesn’t hear themselves from your speakers"],
["Шумоподавление","Шумозаглушення","Noise suppression"],
["Убирает фоновый шум: клавиатуру, вентилятор","Прибирає фоновий шум: клавіатуру, вентилятор","Removes background noise: keyboard, fan"],
["Автоусиление микрофона","Автопідсилення мікрофона","Microphone auto-gain"],
["Выравнивает громкость голоса","Вирівнює гучність голосу","Evens out your voice volume"],
["Звонки идут в Opus 48 кГц, около 64 кбит/с, с защитой от потерь пакетов. Переключатели выше применяются со следующего звонка, а выбор микрофона — сразу.","Дзвінки йдуть в Opus 48 кГц, близько 64 кбіт/с, із захистом від втрат пакетів. Перемикачі вище застосовуються з наступного дзвінка, а вибір мікрофона — одразу.","Calls use Opus 48 kHz, about 64 kbps, with packet-loss protection. The switches above apply from the next call; the microphone choice applies immediately."],
["Звуки","Звуки","Sounds"],
["Сигнал при новом сообщении","Сигнал під час нового повідомлення","A beep on a new message"],
["Системные уведомления","Системні сповіщення","System notifications"],
["Когда вкладка в фоне","Коли вкладка у фоні","When the tab is in the background"],
["Предпросмотр текста","Попередній перегляд тексту","Text preview"],
["Показывать начало сообщения","Показувати початок повідомлення","Show the start of the message"],
["Кто зашёл в сеть","Хто зайшов у мережу","Who came online"],
["Сообщать в чате YChat, когда друг онлайн","Повідомляти в чаті YChat, коли друг онлайн","Tell me in the YChat chat when a friend is online"],
["Проверка звука","Перевірка звуку","Sound test"],
["Входящий звонок","Вхідний дзвінок","Incoming call"],
["Мелкий","Дрібний","Small"],
["Обычный","Звичайний","Normal"],
["Крупный","Великий","Large"],
["Привет! Как тебе новое оформление?","Привіт! Як тобі нове оформлення?","Hi! How do you like the new look?"],
["Выглядит отлично, акцент и фон уже видны.","Виглядає чудово, акцент і тло вже видно.","Looks great, the accent and background are already visible."],
["Тема","Тема","Theme"],
["Авто","Авто","Auto"],
["Акцентный цвет","Акцентний колір","Accent colour"],
["Свой цвет","Свій колір","Custom colour"],
["Как в теме","Як у темі","Like the theme"],
["Фон чата","Тло чату","Chat background"],
["Без фона","Без тла","No background"],
["Фон","Тло","Background"],
["Ваша картинка","Ваша картинка","Your image"],
["Загрузить свою картинку","Завантажити свою картинку","Upload your own image"],
["Размер текста","Розмір тексту","Text size"],
["Движение","Рух","Motion"],
["Анимации","Анімації","Animations"],
["Плавные переходы окон и списков","Плавні переходи вікон і списків","Smooth transitions of windows and lists"],
["Сбросить","Скинути","Reset"],
["текущий","поточний","current"],
["Переключить","Перемкнути","Switch"],
["Лимит достигнут: чтобы добавить другой аккаунт, выйдите из одного из этих.","Ліміт досягнуто: щоб додати інший акаунт, вийдіть з одного з цих.","Limit reached: to add another account, log out of one of these."],
["Выйти из текущего","Вийти з поточного","Log out of current"],
["Добавить (","Додати (","Add ("],
["На одном устройстве можно держать до","На одному пристрої можна тримати до","You can keep up to"],
["аккаунтов и быстро переключаться между ними.","акаунтів і швидко перемикатися між ними.","accounts on one device and switch between them quickly."],
["аккаунтов, а профиль — оформить по-своему: имя, фото, цвет, статус.","акаунтів, а профіль — оформити по-своєму: ім’я, фото, колір, статус.","accounts on one device, and style your profile your way: name, photo, colour, status."],
["Сообщения шифруются в браузере перед отправкой — это защита от случайного чтения в базе, но пока не полноценное сквозное шифрование. Здесь — локальные данные этого устройства.","Повідомлення шифруються в браузері перед надсиланням — це захист від випадкового читання в базі, але поки не повноцінне наскрізне шифрування. Тут — локальні дані цього пристрою.","Messages are encrypted in the browser before sending — this protects against accidental reading in the database, but it isn’t full end-to-end encryption yet. Here is the local data of this device."],
["Запоминать вход на устройстве","Запам’ятовувати вхід на пристрої","Remember sign-in on this device"],
["Выкл — вход сбрасывается при закрытии вкладки","Вимк. — вхід скидається під час закриття вкладки","Off — you’re signed out when the tab is closed"],
["Очистить журнал YChat","Очистити журнал YChat","Clear the YChat log"],
["Уведомления официального чата","Сповіщення офіційного чату","Official chat notifications"],
["Сбросить оформление","Скинути оформлення","Reset appearance"],
["Тема, акцент, фон, размер текста","Тема, акцент, тло, розмір тексту","Theme, accent, background, text size"],
["Сбросить профиль","Скинути профіль","Reset profile"],
["Версия","Версія","Version"],
["Это только первые версии YChat. Многое ещё сыро, но дальше всё будет нормально — быстрее, удобнее и красивее.","Це лише перші версії YChat. Багато чого ще сире, але далі все буде нормально — швидше, зручніше й гарніше.","These are only the first versions of YChat. Plenty is still rough, but it will get better — faster, more convenient and prettier."],
["Раньше YChat был обычной «приглашалкой» друзей в YLauncher. Из неё вырос отдельный мессенджер: личные чаты, голосовые звонки, шифрование.","Раніше YChat був звичайною «запрошувалкою» друзів у YLauncher. З неї виріс окремий месенджер: особисті чати, голосові дзвінки, шифрування.","YChat used to be a simple “invite friends” tool for YLauncher. It grew into a separate messenger: private chats, voice calls, encryption."],
["Нашли баг или угрозу? Напишите в официальном чате — сообщение придёт разработчику на почту.","Знайшли баг або загрозу? Напишіть в офіційному чаті — повідомлення прийде розробнику на пошту.","Found a bug or a threat? Write in the official chat — the message goes to the developer by email."],
["Написать разработчику","Написати розробнику","Message the developer"],
["Официальный чат YChat","Офіційний чат YChat","Official YChat chat"],
["Новости и поддержка","Новини та підтримка","News and support"],
/* --- официальный чат --- */
["Добро пожаловать в YChat,","Ласкаво просимо до YChat,","Welcome to YChat,"],
["Это официальный чат: здесь мы пишем новости, а ещё сюда можно написать нам.","Це офіційний чат: тут ми пишемо новини, а ще сюди можна написати нам.","This is the official chat: we post news here, and you can also write to us."],
["Важно: это только первые версии YChat. Что-то может глючить или выглядеть сыровато — но дальше всё будет нормально: быстрее, удобнее и красивее. Спасибо, что вы с нами с самого начала!","Важливо: це лише перші версії YChat. Щось може глючити або виглядати сирувато — але далі все буде нормально: швидше, зручніше й гарніше. Дякуємо, що ви з нами від самого початку!","Important: these are only the first versions of YChat. Some things may glitch or look rough — but it will get better: faster, more convenient and prettier. Thanks for being with us from the very start!"],
["Немного истории: раньше YChat был обычной «приглашалкой» друзей в YLauncher — позвать друга и всё. Из неё вырос отдельный мессенджер: личные чаты, голосовые звонки и шифрование.","Трохи історії: раніше YChat був звичайною «запрошувалкою» друзів у YLauncher — покликати друга й усе. З неї виріс окремий месенджер: особисті чати, голосові дзвінки та шифрування.","A bit of history: YChat used to be a simple “invite friends” tool for YLauncher — just call a friend and that’s it. It grew into a separate messenger: private chats, voice calls and encryption."],
["Нашли баг или угрозу безопасности? Выберите тип внизу (Баг / Угроза / Идея) и просто напишите сюда — сообщение уйдёт разработчику на почту. Вместе с ним отправляются ваш ник и почта аккаунта, чтобы мы могли ответить.","Знайшли баг або загрозу безпеці? Оберіть тип внизу (Баг / Загроза / Ідея) і просто напишіть сюди — повідомлення піде розробнику на пошту. Разом із ним надсилаються ваш нікнейм і пошта акаунта, щоб ми могли відповісти.","Found a bug or a security threat? Choose the type below (Bug / Threat / Idea) and just write here — the message goes to the developer by email. Your nickname and account email are sent with it so we can reply."],
["Здесь же появятся уведомления: кто стал вашим другом, кто прислал запрос и кто зашёл в сеть. Включать и выключать их можно в настройках.","Тут же з’являтимуться сповіщення: хто став вашим другом, хто надіслав запит і хто зайшов у мережу. Вмикати й вимикати їх можна в налаштуваннях.","Notifications will appear here too: who became your friend, who sent a request and who came online. You can turn them on and off in Settings."],
["Открыть настройки","Відкрити налаштування","Open settings"],
["Мой профиль","Мій профіль","My profile"],
["Подождите несколько секунд перед следующим сообщением","Зачекайте кілька секунд перед наступним повідомленням","Wait a few seconds before the next message"],
["Лимит: не больше 10 сообщений в сутки","Ліміт: не більше 10 повідомлень на добу","Limit: no more than 10 messages per day"],
["Отправляю разработчику…","Надсилаю розробнику…","Sending to the developer…"],
["Сообщение отправлено разработчику на почту. Спасибо, что помогаете сделать YChat лучше!","Повідомлення надіслано розробнику на пошту. Дякуємо, що допомагаєте зробити YChat кращим!","The message was sent to the developer by email. Thanks for helping make YChat better!"],
["Не удалось отправить автоматически. Нажмите кнопку ниже — откроется ваша почта с готовым письмом.","Не вдалося надіслати автоматично. Натисніть кнопку нижче — відкриється ваша пошта з готовим листом.","Couldn’t send automatically. Press the button below — your mail app will open with a ready email."],
["Отправить из почты","Надіслати з пошти","Send from mail app"],
["Пасхалка найдена!","Пасхалку знайдено!","Easter egg found!"],
["Ты нашёл(ла) пасхалку — ты внимательный(ая)! Подсказка: напиши /confetti в любом чате","Ти знайшов(ла) пасхалку — ти уважний(а)! Підказка: напиши /confetti в будь-якому чаті","You found an Easter egg — you’re observant! Hint: type /confetti in any chat"],
["Открыть внешнюю ссылку?","Відкрити зовнішнє посилання?","Open an external link?"],
["Без шифрования (http)","Без шифрування (http)","Not encrypted (http)"],
["Домен с необычными символами — возможна подделка","Домен із незвичними символами — можлива підробка","The domain has unusual characters — it may be fake"],
/* --- серверы --- */
["Недостаточно прав","Недостатньо прав","Not enough permissions"],
["Достигнут лимит","Досягнуто ліміт","Limit reached"],
["Вступить по коду","Вступити за кодом","Join by code"],
["Создать сервер","Створити сервер","Create server"],
["Создайте сервер или вступите по коду приглашения","Створіть сервер або вступіть за кодом запрошення","Create a server or join with an invite code"],
["Каналы","Канали","Channels"],
["Текстовый канал","Текстовий канал","Text channel"],
["Голосовой канал","Голосовий канал","Voice channel"],
["Удалить канал","Видалити канал","Delete channel"],
["Удалить сервер","Видалити сервер","Delete server"],
["Покинуть сервер","Покинути сервер","Leave server"],
["Сервер","Сервер","Server"],
["Участники","Учасники","Members"],
["Участники —","Учасники —","Members —"],
["Код:","Код:","Code:"],
["нажмите, чтобы скопировать","натисніть, щоб скопіювати","click to copy"],
["Написать в #","Написати в #","Message #"],
["Выберите канал слева","Оберіть канал ліворуч","Pick a channel on the left"],
["Сообщения серверов не шифруются в браузере: их видит сервер.","Повідомлення серверів не шифруються в браузері: їх бачить сервер.","Server messages aren’t encrypted in the browser: the server can see them."],
["В канале пока тихо. Напишите первое сообщение!","У каналі поки тихо. Напишіть перше повідомлення!","It’s quiet in the channel. Write the first message!"],
["Новый сервер","Новий сервер","New server"],
["Название","Назва","Name"],
["Значок-эмодзи (необязательно)","Значок-емодзі (необов’язково)","Emoji icon (optional)"],
["Значок-эмодзи","Значок-емодзі","Emoji icon"],
["Вступить на сервер","Вступити на сервер","Join a server"],
["Код приглашения","Код запрошення","Invite code"],
["Вступить","Вступити","Join"],
["Код не найден","Код не знайдено","Code not found"],
["Новый канал","Новий канал","New channel"],
["Название (без пробелов)","Назва (без пробілів)","Name (no spaces)"],
["Описание","Опис","Description"],
["Удалить канал вместе с сообщениями?","Видалити канал разом із повідомленнями?","Delete the channel along with its messages?"],
["Код скопирован","Код скопійовано","Code copied"],
["Удалить сервер «","Видалити сервер «","Delete server «"],
["Покинуть «","Покинути «","Leave «"],
["владелец","власник","owner"],
["админ","адмін","admin"],
["Снять админа","Зняти адміна","Remove admin"],
["Сделать админом","Зробити адміном","Make admin"],
["Выгнать","Вигнати","Kick"],
["Стеклянные панели с бликами и размытием, как в iOS 26","Скляні панелі з відблисками та розмиттям, як в iOS 26","Glass panels with highlights and blur, like iOS 26"],
["Прозрачность","Прозорість","Transparency"],
["Размытие","Розмиття","Blur"],
["Канал заполнен (максимум 8)","Канал заповнений (максимум 8)","The channel is full (max 8)"],
["Вы вышли из канала","Ви вийшли з каналу","You left the channel"],
["Микрофон недоступен (нужен https)","Мікрофон недоступний (потрібен https)","Microphone unavailable (https required)"],
["Нет доступа к микрофону","Немає доступу до мікрофона","No microphone access"],
["Выйти из канала","Вийти з каналу","Leave channel"],
["Присоединиться","Приєднатися","Join"],
["вошёл в канал","зайшов(ла) в канал","joined the channel"],
["вышел из канала","вийшов(ла) з каналу","left the channel"],
["в голосовом «","у голосовому «","in voice «"],
["Сервер без ychat_v2_ext.sql: настройки видны только на этом устройстве","Сервер без ychat_v2_ext.sql: налаштування видно лише на цьому пристрої","Server without ychat_v2_ext.sql: settings are visible only on this device"],
["Настройки сервера","Налаштування сервера","Server settings"],
["комната","кімната","room"],
["Текстовые","Текстові","Text"],
["Новый текстовый канал","Новий текстовий канал","New text channel"],
["Каналов пока нет","Каналів поки немає","No channels yet"],
["Голосовые","Голосові","Voice"],
["Новый голосовой канал","Новий голосовий канал","New voice channel"],
["нажмите — создать свою комнату","натисніть — створити свою кімнату","click to create your own room"],
["Обзор","Огляд","Overview"],
["Приглашения","Запрошення","Invites"],
["Опасная зона","Небезпечна зона","Danger zone"],
["Выход","Вихід","Leave"],
["Не удалось загрузить участников","Не вдалося завантажити учасників","Couldn’t load members"],
["вы владелец","ви власник","you are the owner"],
["вы админ","ви адмін","you are an admin"],
["вы участник","ви учасник","you are a member"],
["О чём этот сервер","Про що цей сервер","What this server is about"],
["Цвет сервера","Колір сервера","Server colour"],
["Баннер","Банер","Banner"],
["Загрузить баннер","Завантажити банер","Upload banner"],
["Авто","Авто","Auto"],
["Баннер и значок видны всем участникам. Картинка сжимается до ~480×160.","Банер і значок видно всім учасникам. Картинка стискається до ~480×160.","The banner and icon are visible to all members. The image is compressed to ~480×160."],
["Создавать и удалять каналы может только владелец.","Створювати й видаляти канали може лише власник.","Only the owner can create and delete channels."],
["＋ Текстовый","＋ Текстовий","＋ Text"],
["＋ Голосовой","＋ Голосовий","＋ Voice"],
["Переименовать","Перейменувати","Rename"],
["Комната по клику","Кімната за кліком","Click-to-create room"],
["Голосовой канал-кнопка: нажав на него, любой участник (даже не админ) создаёт свою голосовую комнату. Она существует, пока в ней создатель; как только он выходит — комната исчезает.","Голосовий канал-кнопка: натиснувши на нього, будь-який учасник (навіть не адмін) створює свою голосову кімнату. Вона існує, поки в ній творець; щойно він виходить — кімната зникає.","A voice channel button: when clicked, any member (even a non-admin) creates their own voice room. It exists while its creator is in it; once they leave, the room disappears."],
["Включено — показывается всем участникам","Увімкнено — показується всім учасникам","On — shown to all members"],
["Выключено","Вимкнено","Off"],
["Название кнопки","Назва кнопки","Button name"],
["Сохранить название","Зберегти назву","Save name"],
["Отправьте этот код другу — он вступит через «Вступить по коду».","Надішліть цей код другу — він вступить через «Вступити за кодом».","Send this code to a friend — they’ll join via “Join by code”."],
["Скопировать код","Скопіювати код","Copy code"],
["Сервер будет удалён вместе со всеми каналами и сообщениями. Это нельзя отменить.","Сервер буде видалено разом зі всіма каналами й повідомленнями. Це не можна скасувати.","The server will be deleted with all its channels and messages. This can’t be undone."],
["Название слишком короткое","Назва закоротка","The name is too short"],
["Сохранено","Збережено","Saved"],
["Создать комнату","Створити кімнату","Create room"],
["Переименовать канал","Перейменувати канал","Rename channel"],
["Введите название","Введіть назву","Enter a name"],
["Своя голосовая комната","Своя голосова кімната","Your own voice room"],
["Название комнаты","Назва кімнати","Room name"],
["например: Катка","наприклад: Катка","e.g. Match night"],
["У вас уже есть комната: сначала выйдите из неё","У вас уже є кімната: спершу вийдіть із неї","You already have a room: leave it first"],
["Комната исчезнет, когда вы из неё выйдете. Любой участник сервера сможет в неё зайти.","Кімната зникне, коли ви з неї вийдете. Будь-який учасник сервера зможе до неї зайти.","The room disappears when you leave it. Any server member can join it."],
["Каналы создаёт только владелец","Канали створює лише власник","Only the owner creates channels"],
["Каналы удаляет только владелец","Канали видаляє лише власник","Only the owner deletes channels"],
/* --- профиль+ --- */
["Баннер и стиль пока видны только вам: на сервере нет ys_pfx_set","Банер і стиль поки видно лише вам: на сервері немає ys_pfx_set","The banner and style are visible only to you for now: the server has no ys_pfx_set"],
["так вас видят","так вас бачать","how others see you"],
["Карточка профиля","Картка профілю","Profile card"],
["Или градиент / цвет фона","Або градієнт / колір тла","Or a gradient / background colour"],
["Градиент","Градієнт","Gradient"],
["Цвет карточки","Колір картки","Card colour"],
["Форма аватара","Форма аватара","Avatar shape"],
["Круг","Коло","Circle"],
["Скруглённый","Заокруглений","Rounded"],
["Квадрат","Квадрат","Square"],
["Рамка аватара","Рамка аватара","Avatar frame"],
["Кольцо","Кільце","Ring"],
["Свечение","Світіння","Glow"],
["Неон","Неон","Neon"],
["Эффект имени","Ефект імені","Name effect"],
["Сбросить стиль","Скинути стиль","Reset style"],
["Системный","Системний","System"],
["Округлый","Округлий","Rounded"],
["С засечками","З засічками","Serif"],
["Моно","Моно","Mono"],
["Свой дизайн","Свій дизайн","Custom design"],
["Меняйте цвета, скругления, шрифт и вид сообщений — интерфейс можно превратить во что угодно.","Змінюйте кольори, заокруглення, шрифт і вигляд повідомлень — інтерфейс можна перетворити на що завгодно.","Change colours, corner radius, font and message look — you can turn the interface into anything."],
["Фон приложения","Тло застосунку","App background"],
["Панели и окна","Панелі та вікна","Panels and windows"],
["Цвет текста","Колір тексту","Text colour"],
["Скругление","Заокруглення","Corner radius"],
["Шрифт","Шрифт","Font"],
["Плотность сообщений","Щільність повідомлень","Message density"],
["Компактно","Компактно","Compact"],
["Обычно","Звичайно","Normal"],
["Просторно","Просторо","Spacious"],
["Сообщения-«пузырьки»","Повідомлення-«бульбашки»","Message “bubbles”"],
["Каждое сообщение в отдельной подложке","Кожне повідомлення на окремій підкладці","Each message on its own backing"],
/* --- экран выбора языка в настройках / входе --- */
["Сообщения","Повідомлення","Messages","Wiadomości","Nachrichten","Mensajes","Mesajlar"],
["Сменить язык","Змінити мову","Change language"]
/* --- голосовые сообщения и уведомления --- */
["Голосовое сообщение", "Голосове повідомлення", "Voice message", "Wiadomość głosowa", "Sprachnachricht", "Mensaje de voz", "Sesli mesaj"],
["🎤 Голосовое сообщение", "🎤 Голосове повідомлення", "🎤 Voice message", "🎤 Wiadomość głosowa", "🎤 Sprachnachricht", "🎤 Mensaje de voz", "🎤 Sesli mesaj"],
["Записать голосовое сообщение", "Записати голосове повідомлення", "Record a voice message", "Nagraj wiadomość głosową", "Sprachnachricht aufnehmen", "Grabar un mensaje de voz", "Sesli mesaj kaydet"],
["Запись не поддерживается в этом браузере", "Запис не підтримується в цьому браузері", "Recording isn’t supported in this browser", "Nagrywanie nie jest obsługiwane w tej przeglądarce", "Aufnahme wird in diesem Browser nicht unterstützt", "La grabación no es compatible con este navegador", "Bu tarayıcıda kayıt desteklenmiyor"],
["Не удалось воспроизвести", "Не вдалося відтворити", "Couldn’t play it", "Nie udało się odtworzyć", "Wiedergabe fehlgeschlagen", "No se pudo reproducir", "Oynatılamadı"],
["Не удалось начать запись", "Не вдалося почати запис", "Couldn’t start recording", "Nie udało się rozpocząć nagrywania", "Aufnahme konnte nicht gestartet werden", "No se pudo iniciar la grabación", "Kayıt başlatılamadı"],
["Не удалось обработать запись", "Не вдалося обробити запис", "Couldn’t process the recording", "Nie udało się przetworzyć nagrania", "Aufnahme konnte nicht verarbeitet werden", "No se pudo procesar la grabación", "Kayıt işlenemedi"],
["Слишком короткое сообщение", "Занадто коротке повідомлення", "Message is too short", "Wiadomość jest za krótka", "Nachricht ist zu kurz", "El mensaje es demasiado corto", "Mesaj çok kısa"],
["Запись слишком длинная для сервера — запишите короче", "Запис задовгий для сервера — запишіть коротше", "The recording is too long for the server — record a shorter one", "Nagranie jest za długie dla serwera — nagraj krótsze", "Die Aufnahme ist für den Server zu lang – nimm eine kürzere auf", "La grabación es demasiado larga para el servidor: graba una más corta", "Kayıt sunucu için çok uzun — daha kısa bir kayıt yap"],
["Запись слишком длинная для сервера — лимит снижен, запишите короче", "Запис задовгий для сервера — ліміт знижено, запишіть коротше", "The recording is too long for the server — limit lowered, record a shorter one", "Nagranie jest za długie dla serwera — limit obniżony, nagraj krótsze", "Die Aufnahme ist für den Server zu lang – Limit gesenkt, nimm eine kürzere auf", "La grabación es demasiado larga para el servidor: límite reducido, graba una más corta", "Kayıt sunucu için çok uzun — sınır düşürüldü, daha kısa bir kayıt yap"],
["Достигнут максимум длины записи", "Досягнуто максимальної довжини запису", "Maximum recording length reached", "Osiągnięto maksymalną długość nagrania", "Maximale Aufnahmelänge erreicht", "Se alcanzó la duración máxima de grabación", "Maksimum kayıt uzunluğuna ulaşıldı"],
["Воспроизвести", "Відтворити", "Play", "Odtwórz", "Abspielen", "Reproducir", "Oynat"],
["Отменить", "Скасувати", "Cancel", "Anuluj", "Abbrechen", "Cancelar", "İptal"],
["Голосовые уведомления", "Голосові сповіщення", "Voice notifications", "Powiadomienia głosowe", "Sprachbenachrichtigungen", "Notificaciones de voz", "Sesli bildirimler"],
["Голос", "Голос", "Voice", "Głos", "Stimme", "Voz", "Ses"],
["Читать текст", "Читати текст", "Read the text", "Czytaj treść", "Text vorlesen", "Leer el texto", "Metni oku"],
["Не беспокоить", "Не турбувати", "Do not disturb", "Nie przeszkadzać", "Nicht stören", "No molestar", "Rahatsız etme"],
["Сигнал при новом сообщении в фоне", "Сигнал про нове повідомлення у фоні", "Sound for new messages in the background", "Dźwięk nowej wiadomości w tle", "Ton bei neuer Nachricht im Hintergrund", "Sonido de mensaje nuevo en segundo plano", "Arka planda yeni mesaj sesi"],
["Озвучивать «Новое сообщение от …»", "Озвучувати «Нове повідомлення від …»", "Announce “New message from …”", "Odczytuj „Nowa wiadomość od …”", "„Neue Nachricht von …“ vorlesen", "Anunciar «Mensaje nuevo de …»", "“… kişisinden yeni mesaj” seslendir"],
["Озвучивать первые 100 символов", "Озвучувати перші 100 символів", "Read the first 100 characters", "Odczytuj pierwsze 100 znaków", "Die ersten 100 Zeichen vorlesen", "Leer los primeros 100 caracteres", "İlk 100 karakteri oku"],
["Отключить звук, голос и уведомления", "Вимкнути звук, голос і сповіщення", "Mute sound, voice and notifications", "Wyłącz dźwięk, głos i powiadomienia", "Ton, Stimme und Benachrichtigungen aus", "Silenciar sonido, voz y notificaciones", "Ses, konuşma ve bildirimleri kapat"],
["Разрешить уведомления", "Дозволити сповіщення", "Allow notifications", "Zezwól na powiadomienia", "Benachrichtigungen erlauben", "Permitir notificaciones", "Bildirimlere izin ver"],
["Системные уведомления заблокированы в браузере.", "Системні сповіщення заблоковано в браузері.", "System notifications are blocked in the browser.", "Powiadomienia systemowe są zablokowane w przeglądarce.", "Systembenachrichtigungen sind im Browser blockiert.", "Las notificaciones del sistema están bloqueadas en el navegador.", "Sistem bildirimleri tarayıcıda engellenmiş."],
/* --- код из письма --- */
["Мы отправили код на", "Ми надіслали код на", "We sent a code to", "Wysłaliśmy kod na", "Wir haben einen Code gesendet an", "Enviamos un código a", "Kod gönderildi:"],
["Код из письма", "Код з листа", "Code from the email", "Kod z wiadomości e-mail", "Code aus der E-Mail", "Código del correo", "E-postadaki kod"],
["Введите код из письма", "Введіть код з листа", "Enter the code from the email", "Wpisz kod z wiadomości", "Gib den Code aus der E-Mail ein", "Introduce el código del correo", "E-postadaki kodu gir"],
["Отправить ещё раз", "Надіслати ще раз", "Send again", "Wyślij ponownie", "Erneut senden", "Enviar de nuevo", "Tekrar gönder"],
["Код отправлен повторно", "Код надіслано повторно", "Code sent again", "Kod wysłany ponownie", "Code erneut gesendet", "Código reenviado", "Kod tekrar gönderildi"],
["Неверный или просроченный код", "Невірний або прострочений код", "Wrong or expired code", "Nieprawidłowy lub wygasły kod", "Falscher oder abgelaufener Code", "Código incorrecto o caducado", "Kod yanlış veya süresi dolmuş"],
["Не удалось отправить письмо", "Не вдалося надіслати лист", "Couldn’t send the email", "Nie udało się wysłać wiadomości", "E-Mail konnte nicht gesendet werden", "No se pudo enviar el correo", "E-posta gönderilemedi"],
["Письмо уже отправлено — подождите минуту", "Лист уже надіслано — зачекайте хвилину", "The email was already sent — wait a minute", "Wiadomość już wysłano — poczekaj minutę", "Die E-Mail wurde bereits gesendet – warte eine Minute", "El correo ya se envió: espera un minuto", "E-posta zaten gönderildi — bir dakika bekle"],
["Не удалось подтвердить почту", "Не вдалося підтвердити пошту", "Couldn’t verify the email", "Nie udało się potwierdzić adresu e-mail", "E-Mail konnte nicht bestätigt werden", "No se pudo verificar el correo", "E-posta doğrulanamadı"],
];

/* ---------- шаблоны с подстановками: [regex, uk, en] ($1.. — группы) ---------- */
const PATS=[
 [/^(\d+) из (\d+)$/,"$1 з $2","$1 of $2"],
 [/^Версия (\S+) · ранний доступ$/,"Версія $1 · ранній доступ","Version $1 · early access"],
 [/(\d+) уч\./g,"$1 учасн.","$1 members"],
 [/^Максимум (\d+) аккаунта на устройстве$/,"Максимум $1 акаунти на пристрої","Maximum $1 accounts per device"],
 [/^Сессия (.+) истекла — войдите заново$/,"Сесія $1 завершилась — увійдіть знову","Session of $1 expired — please sign in again"],
 [/^Удалить (.+) из друзей\?$/,"Видалити $1 з друзів?","Remove $1 from friends?"],
 [/^Выгнать (.+)\?$/,"Вигнати $1?","Kick $1?"],
 [/^У @(.+) ещё нет ключа шифрования$/,"У @$1 ще немає ключа шифрування","@$1 has no encryption key yet"],
 [/^Ключ @(.+) изменился — отправьте сообщение, чтобы подтвердить его$/,"Ключ @$1 змінився — надішліть повідомлення, щоб підтвердити його","The key of @$1 has changed — send a message to confirm it"],
 [/^@(.+) ещё не включил\(а\) сквозное шифрование — сообщения защищены слабее$/,"@$1 ще не ввімкнув(ла) наскрізне шифрування — повідомлення захищені слабше","@$1 hasn’t turned on end-to-end encryption yet — messages are less protected"],
 [/^Ошибка: /,"Помилка: ","Error: "],
 [/^Вы: /,"Ви: ","You: "],
 [/Звонок · /g,"Дзвінок · ","Call · "],
 [/был\(а\) /g,"був(ла) ","last seen "],
 [/^Устройство (\d+)$/,"Пристрій $1","Device $1"],
 [/^Цвет (#\w+)$/,"Колір $1","Colour $1"]
];
/*TR-END*/

/* ---------- движок перевода ---------- */
const CY=/[А-Яа-яЁёІіЇїЄєҐґ]/;
const normS=s=>String(s).replace(/\s+/g,' ').trim();
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
let EX=null,SUBRE=null,PTL=null;const TCACHE=new Map();
function i18nBuild(){
  EX=new Map();PTL=[];TCACHE.clear();
  const li=langInfo(LANG).i;if(LANG=='ru'){SUBRE=null;return}
  const keys=[];
  for(const e of DICT){
    const v=e[li]||e[2];if(!v)continue;
    const k=normS(e[0]);if(!EX.has(k)){EX.set(k,v);if(k.length>=8)keys.push(k)}
  }
  keys.sort((a,b)=>b.length-a.length);
  SUBRE=keys.length?new RegExp('(?<![\\p{L}\\p{N}])(?:'+keys.map(reEsc).join('|')+')(?![\\p{L}\\p{N}])','gu'):null;
  for(const p of PATS){const v=li==1?p[1]:p[2];PTL.push([p[0],v])}
}
function tr(s){
  if(LANG=='ru'||s==null)return s;
  s=String(s);
  if(!CY.test(s))return s;
  if(TCACHE.has(s))return TCACHE.get(s);
  if(!EX)i18nBuild();
  let out,k=normS(s);
  if(EX.has(k)){const m=s.match(/^(\s*)[\s\S]*?(\s*)$/);out=(m?m[1]:'')+EX.get(k)+(m?m[2]:'')}
  else{
    out=s.replace(/\u00a0/g,' ');
    for(const[r,v]of PTL)out=out.replace(new RegExp(r.source,r.flags.includes('g')?r.flags:r.flags+'g'),v);
    if(SUBRE&&CY.test(out))out=out.replace(SUBRE,m=>EX.get(m)||m);
  }
  if(TCACHE.size>4000)TCACHE.clear();
  TCACHE.set(s,out);return out;
}
window.i18n={tr,get lang(){return LANG},LANGS};

/* ---------- перевод DOM ---------- */
const TR_ATTR=['placeholder','title','aria-label','alt'];
const done=new WeakMap();   // узел → то, что мы в него записали
function userBody(n){      // тексты людей (сообщения) не переводим; системные и из официального чата — переводим
  const el=n.nodeType==1?n:n.parentElement;if(!el||!el.closest)return false;
  const b=el.closest('.m p,.m .cont,.rpl');if(!b)return false;
  const m=b.closest('.m');return !(m&&m.querySelector('.vf'));
}
function trText(n){
  if(done.get(n)===n.data)return;
  const p=n.parentNode;if(!p||p.nodeType!=1)return;
  const t=p.nodeName;if(t=='SCRIPT'||t=='STYLE'||t=='TEXTAREA')return;
  if(!CY.test(n.data)||userBody(n))return;
  const o=tr(n.data);if(o!==n.data){n.data=o}done.set(n,n.data);
}
function trAttrs(el){
  if(!el.getAttribute)return;
  let rec=done.get(el);
  for(const a of TR_ATTR){
    const v=el.getAttribute(a);if(!v||!CY.test(v))continue;
    if(rec&&rec[a]===v)continue;
    if(a=='title'&&userBody(el))continue;
    const o=tr(v);if(o!==v)el.setAttribute(a,o);
    if(!rec){rec={};done.set(el,rec)}rec[a]=o;
  }
}
function trTree(root){
  if(LANG=='ru'||!root)return;
  if(root.nodeType==3){trText(root);return}
  if(root.nodeType!=1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  let n=root;trAttrs(root);
  while((n=w.nextNode())){n.nodeType==3?trText(n):trAttrs(n)}
}
function i18nObserve(){
  if(LANG=='ru')return;
  new MutationObserver(ms=>{
    for(const m of ms){
      if(m.type=='childList')m.addedNodes.forEach(trTree);
      else if(m.type=='characterData')trText(m.target);
      else if(m.type=='attributes')trAttrs(m.target);
    }
  }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:TR_ATTR});
}
/* диалоги, даты, системные уведомления */
function i18nHooks(){
  document.documentElement.lang=LANG;
  if(LANG=='ru')return;
  const loc=langInfo(LANG).loc;
  for(const f of ['alert','confirm','prompt']){const o=window[f].bind(window);window[f]=(m,...r)=>o(tr(m),...r)}
  for(const f of ['toLocaleDateString','toLocaleTimeString','toLocaleString']){
    const o=Date.prototype[f];Date.prototype[f]=function(l,...r){return o.call(this,l=='ru-RU'?loc:l,...r)}}
  addEventListener('DOMContentLoaded',()=>{
    try{if(typeof pushNote=='function'){const o=pushNote;pushNote=(t,b,...r)=>o(tr(t),tr(b),...r)}}catch(e){}
  });
}

/* ---------- экран выбора языка ---------- */
function i18nDetect(){
  const out=[],add=c=>{if(c&&langOk(c)&&!out.includes(c))out.push(c)};
  try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;add(REG2LANG[TZ2REG[tz]])}catch(e){}
  const ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']);
  for(const l of ls){
    const m=String(l).split('-');
    if(m[1])add(REG2LANG[m[1].toUpperCase()]);
    add(m[0].toLowerCase());
  }
  if(!out.length)add('en');
  return out.slice(0,3);
}
let gate=null;
function langPick(change){
  if(gate)return;
  const rec=i18nDetect(),first=!change;
  let sel=null;
  const g=gate=document.createElement('div');g.id='langGate';g.className='lgate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');
  const inertEls=[...document.body.children].filter(x=>x!==g&&x.tagName!='SCRIPT');
  inertEls.forEach(x=>{x.inert=true});
  const btn=c=>{const l=langInfo(c);return `<button type="button" class="lg" data-l="${c}"><b>${l.n}</b><small>${l.e}</small></button>`};
  const rest=LANGS.map(l=>l.c).filter(c=>!rec.includes(c));
  g.innerHTML=`<div class="card lgc"><div class="lglogo"></div>
    <h3 id="lgT">Choose your language · Выберите язык · Оберіть мову</h3><div class="nt" id="lgS" style="text-align:center"></div>
    <div class="lgh" id="lgR"></div><div class="lgg">${rec.map(btn).join('')}</div>
    <div class="lgh" id="lgA"></div><div class="lgg">${rest.map(btn).join('')}</div>
    <div class="acts">${first?'':'<button type="button" class="btn g" id="lgNo"></button>'}<button type="button" class="btn" id="lgGo" disabled></button></div></div>`;
  document.body.appendChild(g);
  const q=s=>g.querySelector(s);
  const paint=c=>{const t=LGT[c||(change?LANG:'en')];
    q('#lgT').textContent=c?t.t:'Choose your language · Выберите язык · Оберіть мову';
    q('#lgS').textContent=c?t.s:'';q('#lgR').textContent=t.rec;q('#lgA').textContent=t.all;q('#lgGo').textContent=t.go;
    const n=q('#lgNo');if(n)n.textContent=t.no;
    q('#lgR').style.display=rec.length?'':'none';q('.lgg').style.display=rec.length?'':'none'};
  const close=()=>{g.remove();gate=null;inertEls.forEach(x=>{x.inert=false})};
  paint(change?LANG:null);
  if(change){sel=LANG;g.querySelectorAll('.lg').forEach(b=>b.classList.toggle('on',b.dataset.l==LANG));q('#lgGo').disabled=false}
  g.addEventListener('click',e=>{
    const b=e.target.closest('.lg');
    if(b){sel=b.dataset.l;g.querySelectorAll('.lg').forEach(x=>x.classList.toggle('on',x===b));paint(sel);q('#lgGo').disabled=false;return}
    if(e.target.closest('#lgNo')){close();return}
    if(e.target.closest('#lgGo')&&sel){
      langSave(sel);
      if(sel==LANG){close();return}   // тот же язык — перезагрузка не нужна
      location.reload();
    }
  });
  g.addEventListener('keydown',e=>{if(e.key=='Escape'&&change){e.stopPropagation();close()}});
  const f=q('.lg');if(f)f.focus();
}
function i18nLabel(){const b=document.getElementById('langBtn');if(b)b.textContent='🌐 '+langInfo(LANG).n}

/* ---------- запуск ---------- */
(function(){
  i18nHooks();
  if(LANG!='ru'){i18nBuild();trTree(document.body);document.title=tr(document.title)}
  i18nObserve();i18nLabel();
  if(!langStored())langPick(false);   // язык не выбран — обязательный выбор
})();
