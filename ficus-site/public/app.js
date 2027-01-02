// «Редакційний фікус» / Newsroom Ficus — помодоро й облік часу. Розмітка — ficus-site/build.py, API — ficus-site/worker.js.
// Дані: «state» — налаштування, проєкти й поточний таймер; «e…» — записи часу. Копія лежить у браузері, тож працює і без зв'язку.
// Особистий ключ живе лише в localStorage і в #k=… особистого посилання; адресу чистить короткий скрипт у <head> ще до аналітики.
// #test — тестовий режим: 25 хвилин за 10 секунд, лише в цьому браузері, окремо від справжніх записів.
{
const EN = document.documentElement.lang === 'en', TEST = window.FICUS_TEST;
const T = EN ? {
  names: ['Cutting', 'Young ficus', 'Grown ficus', 'Lush ficus'], title: 'Newsroom Ficus: focus timer',
  sess: (n) => n + (n === 1 ? ' session' : ' sessions'), h: ' h', m: ' min',
  p: ['News', 'Grant', 'Other'], none: 'No project', offline: 'No connection. Your entry is saved in this browser and will sync later.', full: 'Storage is full. Download the table and delete old entries.',
  grew: (s) => `The ficus grew! Now it’s a ${s.toLowerCase()}.`, over: 'The break is over. Ready to get back to work?', saved: (d) => `${d} saved.`, discard: 'Don’t save', short: 'Under a minute, so nothing was saved.',
  wk: ' working', bk: ' break', grow: (n) => ', grows in ' + n, what: 'What are you working on?', done: 'Session complete. Water the ficus and take a break.', rest: 'Break. Take care of yourself.', paused: 'Paused: ', on: 'Working on: ',
  start: 'Start', water: 'Water and rest', endBreak: 'Back to work', resume: 'Resume', pause: 'Pause', stop: 'Finish for today', addP: '+ Project', today: 'Today', fulls: 'Full sessions: ', empty: 'No entries yet. Start the timer or add time manually.',
  manual: 'added manually', fullS: 'full session', part: 'partial session', test: 'test', where: 'Entries are tied to your personal link. No sign-up needed.', whereLocal: 'Entries are only in this browser for now.', whereTest: 'Test mode: entries stay in this browser and are not mixed with real ones.',
  cols: ['Date', 'Start', 'Minutes', 'Hours', 'Project', 'What I did', 'Type', 'Amount'], file: 'ProMedia_Newsroom Ficus_Time log', dec: '.', sep: ',',
  close: 'Close', save: 'Save', newP: 'New project', name: 'Name', add: 'Add', editE: 'Edit entry', addE: 'Add time', proj: 'Project', date: 'Date', begin: 'Start', hours: 'Hours', mins: 'Minutes', did: 'What I did', opt: 'Optional', del: 'Delete entry', noDur: 'Enter a duration.', future: 'That time hasn’t come yet.', deleted: 'Entry deleted.', undo: 'Undo',
  set: 'Settings', work: 'Work, min', brk: 'Break, min', long: 'Long break, min', longP: 'The long break comes after every fourth full session of the day.', sound: 'Sound', awake: 'Keep the screen on while the timer runs', projs: 'Projects', show: 'Show', hide: 'Hide',
  link: 'Personal link', linkP: 'Open it on another device to see the same entries there. Anyone with this link can read and change them, so don’t share it.', copy: 'Copy link', copied: 'Link copied.', noLink: 'The link appears after your first entry or saved setting.', wipe: 'Delete all my data', wipeQ: 'Delete all entries, projects and settings? This can’t be undone.', wipeY: 'Yes, delete everything', wiped: 'All data deleted.', wipeNo: 'Couldn’t delete: no connection. Try again later.',
  joinH: 'Open data from the link?', joinP: 'This browser already has its own entries. The link will show other ones. Your current entries stay available at your old personal link, so copy it first.', joinY: 'Open from the link', joinOld: 'Copy my old link', keepMine: 'Keep mine', gone: 'There is no data at this link. It may have been deleted.', moved: 'The ficus is now a focus timer. Yours has kept its size.',
  introH: 'How the ficus works', introGo: 'Got it', how: 'How it works',
  intro: [['Work and rest', '25 minutes of work, 5 minutes of break. For an interview or a trip, choose “No limit”: the time simply adds up in your project. You can switch projects without stopping. The ficus grows with every 25 minutes.'], ['Entries are tied to a link', 'No sign-up. After your first entry you’ll get a personal link: it opens your entries on any device.'], ['Works offline', 'Entries stay in your browser and sync when you’re back online.'], ['Make it yours', 'Settings let you change session length, projects and sound, and keep the screen on: a locked phone may not play the signal. Forgot the timer? Add time manually.'], ['Protect your sources', 'Entries are stored on a server, so don’t write down sources’ names or secrets.']],
  free: 'No limit', freeE: 'no limit', freeOn: 'Counting time: ',
  note: 'What did you get done? (optional)', pip: 'Floating window', rate: 'Rate per hour', cur: 'Currency', cash: 'Amount', rateP: 'If you set an hourly rate, the ficus also counts money. A new rate applies to new entries only; to change an old one, open it in “My time”. Leave it empty if you don’t need it.',
  stillH: 'Still working?', stillP: (d, p) => `The no-limit timer has been running for ${d}. Project: ${p}.`, stillY: 'Yes, keep counting', heldH: 'Paused while you were away', heldP: (t, p) => `Counting stopped at ${t}. Project: ${p}. Should the time after that count?`, heldY: 'Yes, I was working', heldR: 'No, continue from now', heldN: 'Or enter how long you worked and finish.', idle: 'Notice when I’m away from the computer', idleP: 'The browser only tells the ficus whether you’re active. It doesn’t show what you’re doing.', idleAsk: 'Pause the timer if you step away from the computer?', idleOk: 'The ficus will pause after 10 minutes without activity.', idleNo: 'Your browser didn’t allow it. You can change this in the site settings.', stillN: 'I finished earlier. How long did you work?', stillS: 'Save this time', stillX: 'Don’t save',
  ntf: 'Pop-up notification when time is up', ntfAsk: 'Show a pop-up when time is up?', ntfOn: 'Turn on', ntfOk: 'Notifications are on.', ntfNo: 'Your browser blocked notifications. Allow them for this site in your browser settings.',
  csv: 'Download table', team: 'Team', teamMark: 'shared', share: 'Make shared', addShare: 'Add and invite people', shareH: 'Shared project', shareP: 'Everyone counts their own time. As the project lead you’ll see each person’s name, hours, notes, rate and amount. Participants see only their own.', yourName: 'Your name', defRate: 'Hourly rate for new participants', make: 'Create and copy the invitation', invited: 'Invitation link copied. Send it to your team.', inviteT: (n) => `Join the project “${n}” in Newsroom Ficus`,
  joinT: (n) => `Join the project “${n}”?`, joinT2: (o) => `The project is led by ${o}. They will see your name, hours, notes, rate and amount in this project. What you record stays with them even if you delete it later or leave, and they see any edits. Other participants won’t see you. Your personal projects stay private.`, joinGo: 'Join', joined: (n) => `You’ve joined “${n}”. Choose it and start the timer.`, badInv: 'This invitation no longer works. Ask the project lead for a new one.', already: 'You’re already in this project.',
  lead: (o) => `Led by ${o}`, leave: 'Leave the project', leaveQ: 'Leave this project? Your hours stay with the project lead, and in your ficus the project becomes personal.', left: (n) => `“${n}” is no longer shared. Your entries are still here.`, rateBy: (v) => `Your rate: ${v}. Set by the project lead.`, noRate: 'not set',
  per: ['This week', 'Last week', 'This month', 'Last month', 'All time'], total: 'Total', people: 'People', remove: 'Remove', removeQ: (n) => `Remove ${n}? Their recorded hours stay in the report, but they can’t add new ones.`, gone2: 'left', past: 'Apply to their earlier entries too', saveRate: 'Save rate', inv: 'Copy the invitation', newInv: 'Replace the invitation link', newInvOk: 'The old link no longer works. The new one is copied.', shut: 'Close and archive', shutQ: 'Close the project and move it to the archive? The team report stays with you. Participants keep their entries but can’t add new ones. You can reopen the project at any time.', inArch: 'archived', archP: 'The project is archived: the report is kept, and no new entries are accepted.', open: 'Reopen the project', kill: 'Delete permanently', killQ: 'Delete the shared project permanently? The team report will be gone for good. Participants keep their own entries.', arched: (n) => `“${n}” is closed and archived. Your entries are still here.`, opened: (n) => `“${n}” is open again.`, noTime: 'No entries for this period.', back: 'Back', need: 'This needs an internet connection. Try again later.', nameC: 'Name', rateC: 'Rate', wipeT: ' Hours you recorded in other people’s shared projects stay with their leads. Shared projects you lead, archived ones included, will be deleted with their reports.', hisT: 'Changes to entries', hisR: 'Entry of', hisE: 'Deleted by the participant', hisB: 'Restored by the participant', hisN: 'no note', hisD: 'Date', hisO: 'Note', byHand: 'added manually', hisP: 'You can edit this entry. The project lead will see what changed.', delT: 'Deleted here. The project lead keeps this entry.', delM: 'deleted by the participant', drop: 'Remove from the report', dropQ: 'Remove this entry from the report? This can’t be undone.', noteC: 'Mark',
  keepH: 'Save your personal link', keepP: 'Your entries are tied to it. If you clear your browser or change phones, you can’t get them back without the link, and we can’t restore it.', keepW: 'Anyone with the link can read and change your entries, so don’t send it to others.', send: 'Send to myself', later: 'Later', linkT: 'My ficus: personal link',
} : {
  names: ['Живець', 'Молодий фікус', 'Дорослий фікус', 'Розкішний фікус'], title: 'Редакційний фікус: таймер для роботи',
  sess: (n) => pl(n, 'сесія', 'сесії', 'сесій'), h: ' год', m: ' хв',
  p: ['Новини', 'Грант', 'Інше'], none: 'Без проєкту', offline: 'Немає зв’язку. Запис збережено в цьому браузері, синхронізуємо пізніше.', full: 'Сховище заповнене. Завантажте таблицю й видаліть старі записи.',
  grew: (s) => `Фікус підріс! Тепер це ${s.toLowerCase()}.`, over: 'Перерва скінчилася. Можна повертатися до роботи.', saved: (d) => `Записано ${d}.`, discard: 'Не записувати', short: 'Менше хвилини, тому не записано.',
  wk: ' робота', bk: ' перерва', grow: (n) => ', до росту ' + n, what: 'Над чим працюєте?', done: 'Сесію завершено. Полийте фікус і перепочиньте.', rest: 'Перерва. Подбайте про себе.', paused: 'Пауза: ', on: 'Працюєте: ',
  start: 'Почати', water: 'Полити й перепочити', endBreak: 'Повернутися до роботи', resume: 'Продовжити', pause: 'Пауза', stop: 'Завершити на сьогодні', addP: '+ Проєкт', today: 'Сьогодні', fulls: 'Повних сесій: ', empty: 'Записів ще немає. Запустіть таймер або додайте час вручну.',
  manual: 'вручну', fullS: 'повна сесія', part: 'неповна сесія', test: 'тест', where: 'Записи прив’язані до вашого особистого посилання. Реєстрація не потрібна.', whereLocal: 'Записи поки лише в цьому браузері.', whereTest: 'Тестовий режим: записи лише в цьому браузері й не змішуються зі справжніми.',
  cols: ['Дата', 'Початок', 'Хвилин', 'Годин', 'Проєкт', 'Що робили', 'Тип', 'Сума'], file: 'ProMedia_Редакційний фікус_Облік часу', dec: ',', sep: ';',
  close: 'Закрити', save: 'Зберегти', newP: 'Новий проєкт', name: 'Назва', add: 'Додати', editE: 'Змінити запис', addE: 'Додати час', proj: 'Проєкт', date: 'Дата', begin: 'Початок', hours: 'Годин', mins: 'Хвилин', did: 'Що робили', opt: 'Необов’язково', del: 'Видалити запис', noDur: 'Вкажіть тривалість.', future: 'Цей час ще не настав.', deleted: 'Запис видалено.', undo: 'Повернути',
  set: 'Налаштування', work: 'Робота, хв', brk: 'Перерва, хв', long: 'Довга перерва, хв', longP: 'Довга перерва настає після кожної четвертої повної сесії за день.', sound: 'Звук', awake: 'Не вимикати екран, поки йде таймер', projs: 'Проєкти', show: 'Показати', hide: 'Сховати',
  link: 'Особисте посилання', linkP: 'Відкрийте його на іншому пристрої, щоб бачити ті самі записи. Хто має це посилання, може читати й змінювати їх, тож не діліться ним.', copy: 'Скопіювати посилання', copied: 'Посилання скопійовано.', noLink: 'Посилання з’явиться після першого запису чи збережених налаштувань.', wipe: 'Видалити всі мої дані', wipeQ: 'Видалити всі записи, проєкти й налаштування? Повернути їх буде неможливо.', wipeY: 'Так, видалити все', wiped: 'Усі дані видалено.', wipeNo: 'Не вдалося видалити: немає зв’язку. Спробуйте пізніше.',
  joinH: 'Відкрити дані з посилання?', joinP: 'У цьому браузері вже є ваші записи. За посиланням відкриються інші. Теперішні записи лишаться доступні за старим особистим посиланням, тож спершу скопіюйте його.', joinY: 'Відкрити з посилання', joinOld: 'Скопіювати моє старе посилання', keepMine: 'Лишити мої', gone: 'За цим посиланням даних немає. Можливо, їх видалили.', moved: 'Фікус став таймером для роботи. Ваш зберіг свій розмір.',
  introH: 'Як працює фікус', introGo: 'Зрозуміло', how: 'Як це працює',
  intro: [['Працюйте й відпочивайте', '25 хвилин роботи, 5 хвилин перерви. Для інтерв’ю чи виїзду є «Без ліміту»: час просто додається до проєкту. Проєкти можна перемикати на ходу. Фікус росте від кожних 25 хвилин.'], ['Записи прив’язані до посилання', 'Реєстрації немає. Після першого запису ви отримаєте особисте посилання: за ним записи відкриються на будь-якому пристрої.'], ['Працює без зв’язку', 'Записи лишаються в браузері й синхронізуються, коли з’явиться інтернет.'], ['Налаштуйте під себе', 'Можна змінити тривалість, проєкти й звук, а також не вимикати екран: на заблокованому телефоні сигналу може не бути. Забули про таймер? Додайте час вручну.'], ['Бережіть джерела', 'Записи зберігаються на сервері, тож не пишіть імен джерел і секретів.']],
  free: 'Без ліміту', freeE: 'без ліміту', freeOn: 'Рахую час: ',
  note: 'Що зробили? (необов’язково)', pip: 'Віконце поверх екрана', rate: 'Ставка за годину', cur: 'Валюта', cash: 'Сума', rateP: 'Якщо вказати ставку за годину, фікус рахуватиме й гроші. Нова ставка діє лише для нових записів, а стару можна змінити, відкривши запис у «Мій час». Не потрібно — лишіть порожнім.',
  stillH: 'Ви ще працюєте?', stillP: (d, p) => `Таймер без ліміту йде вже ${d}. Проєкт: ${p}.`, stillY: 'Так, рахувати далі', heldH: 'Поставив на паузу, поки вас не було', heldP: (t, p) => `Рахунок зупинився о ${t}. Проєкт: ${p}. Рахувати час після цього?`, heldY: 'Так, я працював(-ла)', heldR: 'Ні, продовжити з цієї миті', heldN: 'Або вкажіть, скільки ви працювали, і завершіть.', idle: 'Помічати, коли мене немає за комп’ютером', idleP: 'Браузер повідомляє фікусу лише, активні ви чи ні. Що саме ви робите, він не бачить.', idleAsk: 'Ставити таймер на паузу, коли ви відійшли від комп’ютера?', idleOk: 'Після 10 хвилин без активності фікус стане на паузу.', idleNo: 'Браузер не дав дозволу. Це можна змінити в налаштуваннях сайту.', stillN: 'Робота закінчилася раніше? Вкажіть, скільки вона тривала.', stillS: 'Записати цей час', stillX: 'Не записувати',
  ntf: 'Повідомлення на екрані, коли час вийшов', ntfAsk: 'Показати повідомлення, коли час вийде?', ntfOn: 'Увімкнути', ntfOk: 'Повідомлення ввімкнено.', ntfNo: 'Браузер заблокував повідомлення. Дозвольте їх для цього сайту в налаштуваннях браузера.',
  csv: 'Завантажити таблицю', team: 'Команда', teamMark: 'спільний', share: 'Зробити спільним', addShare: 'Додати й запросити людей', shareH: 'Спільний проєкт', shareP: 'Кожен рахує свій час окремо. Ви як керівник проєкту бачитимете ім’я, години, нотатки, ставку й суму кожної людини. Учасники бачать лише свої.', yourName: 'Ваше ім’я', defRate: 'Ставка за годину для нових учасників', make: 'Створити й скопіювати запрошення', invited: 'Посилання-запрошення скопійовано. Надішліть його команді.', inviteT: (n) => `Запрошення в проєкт «${n}» у Редакційному фікусі`,
  joinT: (n) => `Приєднатися до проєкту «${n}»?`, joinT2: (o) => `Керує проєктом ${o}. Керівникові буде видно ваше ім’я, години, нотатки, ставку й суму в цьому проєкті. Записане лишиться в керівника, навіть якщо ви потім видалите це в себе чи вийдете. Правки в записах керівник теж бачить. Інші учасники вас не бачитимуть. Особисті проєкти лишаться приватними.`, joinGo: 'Приєднатися', joined: (n) => `Ви в проєкті «${n}». Оберіть його й запускайте таймер.`, badInv: 'Це запрошення вже не діє. Попросіть у керівника проєкту нове.', already: 'Ви вже в цьому проєкті.',
  lead: (o) => `Керує ${o}`, leave: 'Вийти з проєкту', leaveQ: 'Вийти з проєкту? Ваші години лишаться в керівника, а у вашому фікусі проєкт стане особистим.', left: (n) => `Проєкт «${n}» більше не спільний. Ваші записи на місці.`, rateBy: (v) => `Ваша ставка: ${v}. Її призначає керівник проєкту.`, noRate: 'не вказано',
  per: ['Цей тиждень', 'Минулий тиждень', 'Цей місяць', 'Минулий місяць', 'Увесь час'], total: 'Разом', people: 'Учасники', remove: 'Прибрати', removeQ: (n) => `Прибрати з проєкту: ${n}? Записані години лишаться у звіті, але додавати нові людина не зможе.`, gone2: 'уже не в проєкті', past: 'Застосувати й до попередніх записів цієї людини', saveRate: 'Зберегти ставку', inv: 'Скопіювати запрошення', newInv: 'Замінити посилання-запрошення', newInvOk: 'Старе посилання більше не діє. Нове скопійовано.', shut: 'Закрити й заархівувати', shutQ: 'Закрити проєкт і перенести в архів? Звіт команди лишиться у вас. В учасників збережуться їхні записи, але додавати нові вони не зможуть. Проєкт можна будь-коли відкрити знову.', inArch: 'в архіві', archP: 'Проєкт в архіві: звіт збережено, нові записи не приймаються.', open: 'Відкрити проєкт знову', kill: 'Видалити назавжди', killQ: 'Видалити спільний проєкт назавжди? Звіт команди зникне без можливості відновлення. Власні записи в учасників залишаться.', arched: (n) => `Проєкт «${n}» закрито й перенесено в архів. Ваші записи на місці.`, opened: (n) => `Проєкт «${n}» знову відкрито.`, noTime: 'За цей час записів немає.', back: 'Назад', need: 'Для цього потрібен інтернет. Спробуйте пізніше.', nameC: 'Ім’я', rateC: 'Ставка', wipeT: ' Години, які ви записали в чужих спільних проєктах, лишаться в їхніх керівників. Спільні проєкти, якими ви керуєте, зокрема архівні, буде видалено разом зі звітами.', hisT: 'Зміни в записах', hisR: 'Запис за', hisE: 'Учасник видалив у себе', hisB: 'Учасник повернув запис', hisN: 'без нотатки', hisD: 'Дата', hisO: 'Нотатка', byHand: 'додано вручну', hisP: 'Запис можна змінити. Керівник проєкту побачить, що саме змінено.', delT: 'Видалено у вас. У керівника проєкту запис лишиться.', delM: 'учасник видалив у себе', drop: 'Прибрати зі звіту', dropQ: 'Прибрати цей запис зі звіту? Повернути його буде неможливо.', noteC: 'Позначка',
  keepH: 'Збережіть особисте посилання', keepP: 'До нього прив’язані ваші записи. Якщо очистите браузер чи зміните телефон, без посилання їх не повернути, і ми теж не зможемо його відновити.', keepW: 'Хто має посилання, може читати й змінювати записи, тож не надсилайте його іншим.', send: 'Надіслати собі', later: 'Пізніше', linkT: 'Мій фікус: особисте посилання',
};
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const pad = (n) => String(n).padStart(2, '0');
const MIN = 6e4, SPEED = 150, STAGES = [0, 3, 10, 25], NAMES = T.names, LOC = EN ? 'en-GB' : 'uk-UA';
const pl = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const sess = T.sess;
const dur = (ms) => { const m = Math.round(ms / MIN), h = Math.floor(m / 60); return h ? h + T.h + (m % 60 ? ' ' + m % 60 + T.m : '') : m + T.m; };
const dkey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const hm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

// ——— Сховище ———
const K = TEST ? 'ficus-timer-test-' : 'ficus-timer-';
const ls = { get: (k) => { try { return localStorage.getItem(K + k); } catch (e) { return null; } }, set: (k, v) => { try { if (v === null) localStorage.removeItem(K + k); else localStorage.setItem(K + k, v); } catch (e) {} } };
const parse = (k) => { try { return JSON.parse(ls.get(k)) || {}; } catch (e) { return {}; } };
const fresh = () => ({ work: 25, brk: 5, long: 15, sound: true, awake: false, mode: 'pomo', pid: 'p1', run: null, projects: T.p.map((name, i) => ({ id: 'p' + (i + 1), name })) });
let tq = {}; // черга до спільних проєктів: «запис|проєкт» → запис або null
const proj = (pid) => st().projects.find((p) => p.id === pid), teamOf = (pid) => proj(pid)?.team;
let D = {}, pend = {}, id = null, rev = 0, failed = false, bonus = 0, ready = false, busy = false, warned = false;
const load = () => { D = parse('d'); pend = parse('p'); tq = parse('t'); id = ls.get('id'); bonus = Number(ls.get('bonus')) || 0; rev = 0; };
const keep = () => { ls.set('d', JSON.stringify(D)); ls.set('p', JSON.stringify(pend)); ls.set('t', JSON.stringify(tq)); };
const st = () => D.state || (D.state = fresh());
function put(k, o) {
  if (k[0] === 'e' && !TEST) { // запис спільного проєкту дублюємо керівникові
    const a = D[k]?.pid, b = o?.pid;
    if (a && a !== b && teamOf(a)) tq[k + '|' + a] = null;
    if (b && teamOf(b)) tq[k + '|' + b] = JSON.parse(JSON.stringify(o));
  }
  if (o) D[k] = o; else delete D[k]; pend[k] = o ? JSON.parse(JSON.stringify(o)) : null; keep(); sync(); }
async function api(path, method, body) {
  const r = await fetch('/api/timer' + path, { method: method || 'GET', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = new Error('api'); e.status = r.status; throw e; } return r.json();
}
// Ключ створюємо лише з першим збереженням: просто відвідувач нічого на сервері не лишає.
async function make(from) { const r = await api('', 'POST', from ? { from } : {}); id = r.id; bonus = r.bonus; ls.set('id', id); ls.set('bonus', bonus); }
async function sync() {
  if (TEST || busy) return; busy = true; failed = false;
  try {
    while (Object.keys(pend).length) {
      if (!id) await make();
      const ks = Object.keys(pend).slice(0, 150), sent = ks.map((k) => [k, pend[k]]), mine = id;
      const r = await api('/' + id, 'POST', { ops: sent }); if (mine !== id) break;
      if (r.rev === rev + 1) rev = r.rev; // інакше між нашими записами писав інший пристрій: нижче перечитаємо
      sent.forEach(([k, v]) => { if (pend[k] === v) delete pend[k]; }); keep();
    }
    if (id) {
      const mine = id, r = await api('/' + id + '?rev=' + rev);
      if (mine === id && r.docs) { for (const k in pend) if (pend[k]) r.docs[k] = pend[k]; else delete r.docs[k]; D = r.docs; rev = r.rev; bonus = r.bonus; ls.set('bonus', bonus); keep(); draw(); }
    }
    warned = false; offerLink();
  } catch (e) {
    failed = true;
    if (e.status === 404 && id) { // дані стерто на іншому пристрої
      id = null; rev = 0; bonus = 0; D = {}; pend = {}; tq = {}; ls.set('id', null); ls.set('bonus', null); keep(); draw(); say(T.gone);
    } else if (Object.keys(pend).length && !warned) { warned = true; say(e.status === 409 ? T.full : T.offline); }
  } finally { busy = false; }
  if (!failed && Object.keys(pend).length) sync(); else if (!failed) teamSync();
}
const teamApi = async (tm, op, x) => {
  const q = await fetch('/api/team/' + tm.id, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, token: tm.token, ...x }) });
  if (!q.ok) { const e = new Error('team'); e.status = q.status; throw e; } return q.json();
};
const setProj = (pid, ch) => put('state', { ...st(), projects: st().projects.map((p) => (p.id === pid ? { ...p, ...ch } : p)) });
function unteam(pid) { const p = proj(pid); if (!p) return; setProj(pid, { team: undefined }); for (const k in tq) if (k.endsWith('|' + pid)) delete tq[k]; keep(); draw(); say(T.left(p.name)); }
// Керівник закрив проєкт або відкрив знову: ховаємо чи повертаємо його, незавершену сесію зберігаємо.
function setArch(pid, on) {
  const r = st().run; if (on && live(r) && r.pid === pid && r.phase !== 'break') stop();
  let projects = st().projects.map((p) => (p.id === pid ? { ...p, off: on, team: { ...p.team, arch: on || undefined } } : p));
  if (projects.every((p) => p.off)) projects = projects.concat({ id: 'p' + Date.now(), name: T.p[2], rate: 0 });
  const cur = projects.find((p) => p.id === st().pid && !p.off) || projects.find((p) => !p.off);
  saveState({ projects, pid: cur.id }); draw(); say((on ? T.arched : T.opened)(proj(pid).name));
}
// Ставку в спільному проєкті призначає керівник: забираємо її з відповіді разом із назвою.
function takeTeam(pid, v) {
  const p = proj(pid); if (!p) return; let ch = false;
  if (p.name !== v.name || p.rate !== v.rate || p.cur !== v.cur) { setProj(pid, { name: v.name, rate: v.rate, cur: v.cur }); ch = true; }
  for (const k in v.rates) if (D[k] && D[k].pid === pid && D[k].rate !== v.rates[k]) { D[k] = { ...D[k], rate: v.rates[k] }; pend[k] = { ...D[k] }; ch = true; }
  if (ch) { keep(); draw(); }
  if (!!v.arch !== !!p.team.arch) setArch(pid, !!v.arch);
}
let teamBusy = false;
async function teamSync() {
  if (TEST || teamBusy) return; teamBusy = true;
  for (const { id: pid } of st().projects.filter((p) => p.team)) {
    try {
      let v = null;
      for (;;) {
        const ks = Object.keys(tq).filter((k) => k.endsWith('|' + pid)).slice(0, 150), tm = teamOf(pid); if (!tm || (v && !ks.length)) break;
        const sent = ks.map((k) => [k, tq[k]]);
        v = await teamApi(tm, ks.length ? 'push' : 'view', ks.length ? { ops: sent.map(([k, x]) => [k.split('|')[0], x]) } : {});
        sent.forEach(([k, x]) => { if (tq[k] === x) delete tq[k]; }); keep(); if (!ks.length) break;
      }
      if (v) takeTeam(pid, v);
    } catch (e) { if (e.status === 403 || e.status === 404) unteam(pid); }
  }
  teamBusy = false; if (Object.keys(pend).length && !busy) sync();
}
const saveState = (ch) => { put('state', Object.assign({}, st(), ch)); draw(); };
const entries = () => Object.entries(D).filter(([k]) => k[0] === 'e').map(([k, e]) => ({ id: k, ...e }));
// Однакові назви розрізняємо позначкою «спільний».
const label = (x) => x.name + (x.team && st().projects.some((y) => y !== x && y.name === x.name) ? ` (${T.teamMark})` : '');
const pname = (p) => { const x = st().projects.find((y) => y.id === p); return x ? label(x) : T.none; };
const myLink = () => location.origin + (EN ? '/en/' : '/') + '#k=' + id;
async function copyLink() { const u = myLink(); ls.set('linked', '1'); try { await navigator.clipboard.writeText(u); say(T.copied); } catch (e) { say(u); } }

// ——— Звук і вода ———
let AC = null;
const audio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) {} };
function tones(fs, gap = .14) { if (!st().sound || !AC) return; const t = AC.currentTime; fs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), s = t + i * gap; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.16, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + .7); o.connect(g).connect(AC.destination); o.start(s); o.stop(s + .75); }); }
function rain() {
  for (let i = 0; i < 26; i++) { const d = document.createElement('i'), y = 14 + Math.random() * 30; d.className = 'drop'; d.style.left = 41 + Math.random() * 18 + '%'; d.style.top = y + '%'; d.style.setProperty('--d', (67.5 - y) * $('stage').clientHeight / 100 + 'px'); d.style.animationDelay = Math.random() * .9 + 's'; $('drops').append(d); setTimeout(() => d.remove(), 2200); }
  $('soil').classList.add('on'); setTimeout(() => $('soil').classList.remove('on'), 2500);
  tones([880, 740, 988, 660, 830], .17);
}
let mt;
function say(t, btn, fn) { const m = $('msg'); m.textContent = ''; const s = document.createElement('span'); s.textContent = t; if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { m.textContent = ''; fn(); }; s.append(b); } m.append(s); clearTimeout(mt); mt = setTimeout(() => { m.textContent = ''; }, btn ? 9000 : 5000); }

// ——— Таймер ———
// run: {phase:'work'|'water'|'break', pid, start, len, paused, pausedMs, speed}
const ASK = 2 * 60 * MIN, DAY = 864e5;
const live = (r) => !!r && (r.phase === 'free' || r.len > 0); // годинник іде
const elapsed = (r) => Math.max(0, ((r.paused || Date.now()) - r.start - (r.pausedMs || 0)) * (r.speed || 1));
const sum = (l) => l.reduce((n, e) => n + e.ms, 0);
const rate = (pid) => (st().projects.find((p) => p.id === pid) || {}).rate || 0;
// Ставка записується разом із часом: нова ставка не змінює старих сум.
const rateOf = (e) => e.rate ?? rate(e.pid);
const money = (l) => l.reduce((n, e) => n + e.ms / 36e5 * rateOf(e), 0);
const cash = (v, c) => v.toLocaleString(LOC, { maximumFractionDigits: v < 100 ? 2 : 0 }) + ' ' + (c || st().cur || '₴');
const curOf = (pid) => proj(pid)?.cur || st().cur || '₴';
const cashOf = (l) => { const m = {}; l.forEach((e) => { const v = money([e]); if (v) m[curOf(e.pid)] = (m[curOf(e.pid)] || 0) + v; }); return Object.entries(m).map(([c, v]) => cash(v, c)).join(' + '); };
const fulls = (list) => list.filter((e) => e.full).length;
// Без ліміту фікус росте так само: за кожні повні 25 хвилин.
const grown = () => { const l = entries(); return bonus + fulls(l) + Math.floor(sum(l.filter((e) => e.free)) / (25 * MIN)); };
const today = () => entries().filter((e) => dkey(e.start) === dkey(Date.now()));
const breakLen = () => { const n = fulls(today()); return n && n % 4 === 0 ? st().long : st().brk; };
const stageOf = (n) => STAGES.reduce((a, v, i) => (n >= v ? i : a), 0);
const start = (phase, min) => saveState({ run: { phase, pid: st().pid, start: Date.now(), len: min * MIN, paused: 0, pausedMs: 0, speed: TEST ? SPEED : 1 } });
// Сесія може складатися з відрізків у різних проєктах: from — скільки вже записано, seg — коли почався теперішній відрізок.
const cur = (r) => elapsed(r) - (r.from || 0);
function rec(r, upto, full) {
  const k = 'e' + (r.seg || r.start), e = { pid: r.pid, start: r.seg || r.start, ms: Math.min(upto - (r.from || 0), DAY), full, note: '', rate: rate(r.pid), test: r.speed > 1 };
  if (r.phase === 'free') e.free = true; put(k, e); return k;
}
const water = (r, eid) => ({ phase: 'water', pid: r.pid, start: Date.now(), len: 0, eid });
function pick(pid) {
  const r = st().run; if (!live(r) || r.phase === 'break') return saveState({ pid }); if (pid === r.pid) return;
  const ms = elapsed(r); // відрізок до хвилини не дробимо: він переходить у новий проєкт
  if (ms - (r.from || 0) < MIN) return saveState({ pid, run: { ...r, pid } });
  rec(r, ms, false); saveState({ pid, run: { ...r, pid, from: ms, seg: Date.now() } });
}
function stopAt(ms) {
  const r = st().run, before = stageOf(grown()), part = ms - (r.from || 0);
  if (part < MIN) { if (!r.from) say(T.short); return saveState({ run: null }); }
  const k = rec(r, ms, false), now = stageOf(grown());
  if (now > before) say(T.grew(NAMES[now])); else say(T.saved(dur(part)), T.discard, () => { put(k, null); if (st().run?.eid === k) saveState({ run: null }); else draw(); });
  saveState({ run: water(r, k) });
}
function saveNote() { const e = st().run?.eid, v = $('note').value.trim(); if (e && D[e] && (D[e].note || '') !== v) put(e, { ...D[e], note: v }); }
// Спливне повідомлення: дозвіл дають у цьому браузері, тож і вибір зберігаємо лише в ньому.
const canNotify = 'Notification' in window && !!navigator.serviceWorker;
const notifyOn = () => canNotify && ls.get('ntf') === '1' && Notification.permission === 'granted';
async function askNotify() { const ok = (await Notification.requestPermission()) === 'granted'; ls.set('ntf', ok ? '1' : '0'); say(ok ? T.ntfOk : T.ntfNo); }
function notify(text) { if (!notifyOn() || document.visibilityState === 'visible') return; navigator.serviceWorker.ready.then((g) => g.showNotification(document.querySelector('h1').textContent, { body: text, tag: 'ficus', renotify: true, icon: '/img/og-share.jpg', lang: EN ? 'en' : 'uk', data: location.pathname })).catch(() => {}); }
// Чи людина за комп'ютером: Idle Detection API (Chrome, Edge), лише з дозволу. Знаємо тільки «активна / ні».
const WAIT = 10 * MIN, canIdle = 'IdleDetector' in window;
let detector = null;
async function watchIdle(ask) {
  if (!canIdle || detector) return;
  try {
    if (ask) { const ok = (await IdleDetector.requestPermission()) === 'granted'; ls.set('idle', ok ? '1' : '0'); say(ok ? T.idleOk : T.idleNo); if (!ok) return; }
    if (ls.get('idle') !== '1') return;
    const d = new IdleDetector(); d.addEventListener('change', () => { if (d.userState === 'idle' && ls.get('idle') === '1') hold(Date.now() - WAIT); });
    await d.start({ threshold: WAIT }); detector = d;
  } catch (e) {}
}
// Пауза без відповіді: час не губимо, людина вирішує, коли повернеться.
function hold(when) {
  const r = st().run; if (!r || r.phase !== 'free' || r.paused) return;
  saveState({ run: { ...r, paused: Math.max(when, r.seg || r.start), hold: true } }); tones([659, 523]); notify(T.heldH);
}
const asks = (r) => !!r && r.phase === 'free' && (r.hold || (!r.paused && elapsed(r) - (r.ok || 0) >= ASK));
function finish() {
  const r = st().run;
  if (r.phase === 'work') {
    const before = stageOf(grown());
    saveState({ run: water(r, rec(r, r.len, true)) });
    tones([523, 659, 784, 1047]); notify(T.done);
    const now = stageOf(grown()); if (now > before) say(T.grew(NAMES[now]));
  } else { saveState({ run: null }); tones([784, 659, 784]); say(T.over); notify(T.over); }
}
function stop() { const r = st().run; if (r.phase === 'break') return saveState({ run: null }); stopAt(Math.min(elapsed(r), r.len || DAY)); }
const main = () => {
  audio(); saveNote(); const r = st().run;
  if (!r) {
    start(st().mode === 'free' ? 'free' : 'work', st().mode === 'free' ? 0 : st().work);
    if (canNotify && !TEST && Notification.permission === 'default' && !ls.get('ntf')) { ls.set('ntf', '0'); say(T.ntfAsk, T.ntfOn, askNotify); }
    else if (canIdle && !TEST && st().mode === 'free' && !ls.get('idle')) { ls.set('idle', '0'); say(T.idleAsk, T.ntfOn, () => watchIdle(true)); }
    return;
  }
  if (r.phase === 'water') { rain(); return start('break', breakLen()); }
  if (r.phase === 'break') return saveState({ run: null });
  saveState({ run: r.paused ? { ...r, pausedMs: (r.pausedMs || 0) + Date.now() - r.paused, paused: 0 } : { ...r, paused: Date.now() } });
};
const second = () => { saveNote(); if (st().run.phase === 'water') saveState({ run: null }); else stop(); };
$('a').onclick = main; $('b').onclick = second; $('note').onchange = saveNote; $('note').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
let seen = Date.now();
function tick() {
  if (!ready) return; const s = st(), r = s.run;
  if (r && r.len && !r.paused && elapsed(r) >= r.len) return finish();
  const gap = Date.now() - seen; seen = Date.now();
  // Комп'ютер спав понад 10 хвилин: пауза від моменту, коли він заснув.
  if (r && r.phase === 'free' && !r.paused && gap > WAIT && matchMedia('(pointer:fine)').matches) return hold(Date.now() - gap);
  // На «Ви ще працюєте?» не відповіли 10 хвилин: пауза від моменту запитання.
  const late = r && r.phase === 'free' && !r.paused ? elapsed(r) - (r.ok || 0) - ASK : 0;
  if (late >= WAIT) return hold(Date.now() - late / (r.speed || 1));
  const fr = r ? r.phase === 'free' : s.mode === 'free';
  if (asks(r) && (!shown || (shown.kind === 'still' && shown.arg !== !!r.hold))) { form.still(); if (!r.hold) { notify(T.stillH); tones([784, 659]); } }
  const left = fr ? (r ? cur(r) : 0) : r && r.len ? r.len - elapsed(r) : (r ? breakLen() : s.work) * MIN, sec = Math.max(0, fr ? Math.floor(left / 1000) : Math.ceil(left / 1000));
  const t = (sec >= 3600 && fr ? Math.floor(sec / 3600) + ':' + pad(Math.floor(sec / 60) % 60) : pad(Math.floor(sec / 60))) + ':' + pad(sec % 60);
  if ($('clock').textContent !== t) $('clock').textContent = t;
  const ph = phase(); if ($('phase').textContent !== ph) $('phase').textContent = ph; pipDraw(t, ph);
  $('prog').style.width = (r && r.len ? 100 * elapsed(r) / r.len : 0) + '%';
  document.title = live(r) ? t + (r.phase === 'break' ? T.bk : T.wk) : T.title;
}

function phase() { const r = st().run, p = r && r.phase, c = live(r) && p !== 'break' ? cur(r) / 36e5 * rate(r.pid) : 0; return (!r ? T.what : p === 'water' ? T.done : p === 'break' ? T.rest : (r.paused ? T.paused : p === 'free' ? T.freeOn : T.on) + pname(r.pid)) + (c ? ', ' + cash(c, curOf(r.pid)) : ''); }

// ——— Малювання ———
let view = 'day', at = Date.now();
function range() {
  const d = new Date(at); d.setHours(0, 0, 0, 0); let a = new Date(d), b;
  if (view === 'week') a.setDate(a.getDate() - (a.getDay() + 6) % 7); if (view === 'month') a.setDate(1);
  b = new Date(a); if (view === 'day') b.setDate(b.getDate() + 1); else if (view === 'week') b.setDate(b.getDate() + 7); else b.setMonth(b.getMonth() + 1);
  return [a, b];
}
const inRange = () => { const [a, b] = range(); return entries().filter((e) => e.start >= +a && e.start < +b).sort((x, y) => y.start - x.start); };
const fmt = (d, o) => d.toLocaleDateString(LOC, o);
function draw() {
  if (!ready) return;
  const s = st(), r = s.run, n = grown(), g = stageOf(n), t = today();
  document.querySelectorAll('.set').forEach((e, i) => { if (i === g) e.querySelectorAll('[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); }); e.classList.toggle('on', i === g); });
  $('grow').textContent = NAMES[g] + (STAGES[g + 1] ? T.grow(sess(STAGES[g + 1] - n)) : ', ' + sess(n));
  const p = r && r.phase;
  $('a').disabled = false;
  $('a').textContent = !r ? T.start : p === 'water' ? T.water : p === 'break' ? T.endBreak : r.paused ? T.resume : T.pause;
  $('b').hidden = !r; $('b').textContent = T.stop; // «Завершити на сьогодні» видно завжди, і в перерві теж (Андрій, 02.01.2027: незрозуміло, як припинити роботу)
  $('mode').hidden = !!r; $('chips').hidden = p === 'water' || p === 'break'; $('note').hidden = p !== 'water' || !D[r.eid];
  if (p === 'water' && $('note').dataset.e !== r.eid) { $('note').dataset.e = r.eid || ''; $('note').value = D[r.eid]?.note || ''; }
  $('pip').hidden = !window.documentPictureInPicture || !r || !!pip; $('track').hidden = !r || p === 'free';
  $('mode').children[0].textContent = s.work + T.m;
  [...$('mode').children].forEach((x) => x.setAttribute('aria-pressed', x.dataset.m === (s.mode || 'pomo')));
  if (shown && shown.kind === 'still' && !asks(r)) hide(); // таймер зупинили на іншому пристрої
  const by0 = {}; t.forEach((e) => { by0[e.pid] = (by0[e.pid] || 0) + e.ms; });
  $('chips').innerHTML = s.projects.filter((x) => !x.off).map((x) => `<button data-p="${esc(x.id)}" aria-pressed="${x.id === (live(r) ? r.pid : s.pid)}">${esc(x.name)}${by0[x.id] ? `<small>${dur(by0[x.id])}</small>` : ''}${x.team ? `<small>${T.teamMark}</small>` : ''}</button>`).join('') + `<button data-p="+">${T.addP}</button>`;
  $('sumT').innerHTML = `${T.today}: <b>${dur(sum(t))}${money(t) ? ', ' + cashOf(t) : ''}</b>`;
  // панель часу
  const l = inRange(), [a, b] = range(), last = new Date(+b - 1), tot = sum(l), by = {}, sums = {};
  l.forEach((e) => { by[e.pid] = (by[e.pid] || 0) + e.ms; sums[e.pid] = (sums[e.pid] || 0) + money([e]); });
  $('seg').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === view));
  $('per').textContent = view === 'day' ? (dkey(a) === dkey(Date.now()) ? T.today + ', ' : '') + fmt(a, { day: 'numeric', month: 'long' }) : view === 'week' ? fmt(a, { day: 'numeric', month: 'short' }) + ' – ' + fmt(last, { day: 'numeric', month: 'short' }) : fmt(a, { month: 'long', year: 'numeric' });
  $('next').disabled = +b > Date.now();
  $('tot').textContent = dur(tot);
  $('cnt').textContent = l.length ? T.fulls + fulls(l) + (money(l) ? '. ' + T.cash + ': ' + cashOf(l) : '') : T.empty;
  $('bars').innerHTML = Object.entries(by).sort((x, y) => y[1] - x[1]).map(([id, ms]) => `<div class="p"><div><span>${esc(pname(id))}</span><b>${dur(ms)}${sums[id] ? ', ' + cash(sums[id], curOf(id)) : ''}</b></div><div class="track"><i style="width:${100 * ms / tot}%"></i></div></div>`).join('');
  let day = '';
  $('list').innerHTML = l.map((e) => { const k = dkey(e.start); let h = ''; if (k !== day) { day = k; h = `<h3><span>${esc(fmt(new Date(e.start), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span>${dur(sum(l.filter((x) => dkey(x.start) === k)))}</span></h3>`; }
    return h + `<button class="e" data-e="${esc(e.id)}"><span>${esc(pname(e.pid))}<small>${hm(e.start)}${', ' + (e.manual ? T.manual : e.full ? T.fullS : e.free ? T.freeE : T.part)}${e.test ? ', ' + T.test : ''}${e.note ? '. ' + esc(e.note) : ''}</small></span><b>${dur(e.ms)}${rateOf(e) ? `<small>${cashOf([e])}</small>` : ''}</b></button>`; }).join('');
  $('csv').disabled = !l.length;
  $('teams').innerHTML = s.projects.filter((x) => x.team?.admin).sort((a, b) => !!a.team.arch - !!b.team.arch).map((x) => `<button data-t="${esc(x.id)}">${T.team}: ${esc(x.name)}${x.team.arch ? ` (${T.inArch})` : ''}</button>`).join('');
  $('where').textContent = TEST ? T.whereTest : id ? T.where : T.whereLocal;
  tick(); wake(); $('app').style.setProperty('--top', $('ctl').offsetTop + $('ctl').offsetHeight + 'px');
}
$('mode').onclick = (e) => { if (e.target.dataset.m) saveState({ mode: e.target.dataset.m }); };
$('chips').onclick = (e) => { const p = e.target.closest('[data-p]')?.dataset.p; if (p === '+') return form.project(); if (p) pick(p); };
$('sum').onclick = () => $('sheet').classList.add('on'); $('shut').onclick = () => $('sheet').classList.remove('on');
$('seg').onclick = (e) => { if (e.target.dataset.v) { view = e.target.dataset.v; at = Date.now(); draw(); } };
const move = (k) => { const [a, b] = range(); at = k < 0 ? +a - 1 : +b + 1; draw(); };
$('prev').onclick = () => move(-1); $('next').onclick = () => move(1);
$('list').onclick = (e) => { const b = e.target.closest('[data-e]'); if (b) form.entry(b.dataset.e); };
$('teams').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) form.team(b.dataset.t); };
$('add').onclick = () => form.entry();

// ——— Таблиця ———
function saveCsv(name, rows) {
  const cell = (v) => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(T.sep)).join('\r\n')], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a');
  l.href = u; l.download = name.replace(/[^\p{L}\p{N} ._-]/gu, '') + '.csv'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const dec = (n) => n.toFixed(2).replace('.', T.dec);
$('csv').onclick = () => {
  const [a, b] = range();
  saveCsv(`${T.file}_${dkey(a)}_${dkey(+b - 1)}`, [T.cols].concat(inRange().reverse().map((e) => [dkey(e.start), hm(e.start), Math.round(e.ms / MIN), dec(e.ms / 36e5), pname(e.pid), e.note || '', (e.manual ? T.manual : e.full ? T.fullS : e.free ? T.freeE : T.part) + (e.test ? ` (${T.test})` : ''), rateOf(e) ? dec(money([e])) + ' ' + curOf(e.pid) : ''])));
};

// ——— Віконце поверх інших програм (Chrome, Edge та інші на Chromium, лише комп'ютер) ———
let pip = null;
$('pip').onclick = async () => {
  try {
    const w = await documentPictureInPicture.requestWindow({ width: 280, height: 190 }), d = w.document;
    d.documentElement.lang = EN ? 'en' : 'uk'; d.title = document.querySelector('h1').textContent;
    d.head.innerHTML = '<style>*{box-sizing:border-box;margin:0}body{height:100vh;background:#24180F;color:#FFF7EC;font:14px/1.3 Rubik,system-ui,sans-serif;display:flex;flex-direction:column;justify-content:center;gap:8px;padding:10px;text-align:center}#c{font-size:clamp(34px,19vw,72px);line-height:1;font-weight:700;font-variant-numeric:tabular-nums}#p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}select,button{font:inherit;color:inherit;min-height:34px;border:0;border-radius:99px;background:#46382E;padding:0 12px;width:100%}div.r{display:flex;gap:6px}#x{background:#2F7A43;font-weight:700}[hidden]{display:none}:focus-visible{outline:2px solid #F6C48F}</style>';
    d.body.innerHTML = `<p id="p"></p><p id="c"></p><select id="s" aria-label="${T.proj}"></select><div class="r"><button id="x"></button><button id="y"></button></div>`;
    const g = (i) => d.getElementById(i);
    g('x').onclick = () => (shown?.kind === 'still' ? $('f-yes').click() : main()); g('y').onclick = second; g('s').onchange = () => pick(g('s').value);
    w.addEventListener('pagehide', () => { pip = null; draw(); }); pip = g; draw();
  } catch (e) {}
};
function pipDraw(t, ph) {
  if (!pip) return; const r = st().run, on = live(r) && r.phase !== 'break', ask = shown?.kind === 'still', put1 = (i, v) => { if (pip(i).textContent !== v) pip(i).textContent = v; };
  put1('c', t); put1('p', ask ? $('ct').textContent : ph); put1('x', ask ? $('f-yes').textContent : $('a').textContent); put1('y', $('b').textContent); pip('y').hidden = $('b').hidden || ask;
  const o = st().projects.filter((x) => !x.off).map((x) => `<option value="${esc(x.id)}">${esc(label(x))}</option>`).join(''), sel = pip('s');
  if (sel.dataset.o !== o) { sel.innerHTML = o; sel.dataset.o = o; } if (sel.value !== (on ? r.pid : st().pid) && pip('c').ownerDocument.activeElement !== sel) sel.value = on ? r.pid : st().pid; sel.hidden = !!r && !on;
}

// ——— Екран не гасне, поки йде таймер ———
let lock = null, asking = false;
async function wake() {
  const r = st().run, want = !!(st().awake && live(r) && !r.paused && document.visibilityState === 'visible');
  if (want && !lock && !asking && navigator.wakeLock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; }
  else if (!want && lock) { lock.release(); lock = null; }
}

// ——— Вікна ———
let shown = null;
const card = $('card'), hide = () => { shown = null; $('modal').classList.remove('on'); };
function show(kind, html, submit, arg) { shown = { kind, arg }; card.innerHTML = html + `<button type="button" id="cx">${T.close}</button>`; $('modal').classList.add('on'); $('cx').onclick = hide; card.onsubmit = (e) => { e.preventDefault(); submit(); }; card.querySelector('input,select,button').focus({ preventScroll: true }); }
async function copyInvite(name, tid, inv, ok) { const u = location.origin + (EN ? '/en/' : '/') + '#t=' + tid + '.' + inv; try { await navigator.clipboard.writeText(T.inviteT(name) + ': ' + u); say(ok); } catch (e) { say(u); } }
// Посилання пропонуємо зберегти один раз, після першого запису: раніше втрачати ще нічого.
function offerLink() { if (id && !shown && !ls.get('linked') && entries().some((e) => !(e.id in pend))) form.keep(); }
const form = {
  intro() {
    show('intro', `<h2 id="ct">${T.introH}</h2><ul>${T.intro.map(([h, t]) => `<li><b>${h}</b>${t}</li>`).join('')}</ul><button class="go">${T.introGo}</button>`, hide);
    $('cx').remove(); card.querySelector('.go').focus({ preventScroll: true });
  },
  // Таймер без ліміту йде дві години або людини не було: питаємо, а не вгадуємо.
  still() {
    const r = st().run, held = !!r.hold, m = Math.round(Math.min(cur(r), DAY - MIN) / MIN), all = (x) => ({ ...x, paused: 0, hold: false });
    show('still', `<h2 id="ct">${held ? T.heldH : T.stillH}</h2><p>${esc(held ? T.heldP(hm(r.paused), pname(r.pid)) : T.stillP(dur(cur(r)), pname(r.pid)))}</p><button type="button" class="go" id="f-yes">${held ? T.heldY : T.stillY}</button>${held ? `<button type="button" id="f-now">${T.heldR}</button>` : ''}
<p style="margin-top:18px">${held ? T.heldN : T.stillN}</p><div class="two"><label>${T.hours}<input id="f-h" type="number" inputmode="numeric" min="0" max="23" value="${Math.floor(m / 60)}"></label><label>${T.mins}<input id="f-m" type="number" inputmode="numeric" min="0" max="59" value="${m % 60}"></label></div><p class="err" id="f-err"></p>
<button id="f-save">${T.stillS}</button><button type="button" id="f-no" class="red">${T.stillX}</button>`, () => {
      const v = (Number($('f-h').value) * 60 + Number($('f-m').value)) * MIN; if (!(v > 0)) { $('f-err').textContent = T.noDur; return; }
      const x = st().run; hide(); if (x && x.phase === 'free') stopAt((x.from || 0) + Math.min(v, cur(all(x))));
    }, held);
    $('cx').remove(); $('f-yes').focus({ preventScroll: true });
    const go = (f) => () => { const x = st().run; hide(); if (x) { const y = f(x); saveState({ run: { ...y, ok: elapsed(y) } }); } };
    $('f-yes').onclick = go(all);
    if (held) $('f-now').onclick = go((x) => ({ ...all(x), pausedMs: (x.pausedMs || 0) + Date.now() - x.paused }));
    $('f-no').onclick = () => { hide(); saveState({ run: null }); };
  },
  keep() {
    ls.set('linked', '1');
    show('keep', `<h2 id="ct">${T.keepH}</h2><p>${T.keepP}</p><p>${T.keepW}</p><button class="go">${T.copy}</button>${navigator.share ? `<button type="button" id="f-send">${T.send}</button>` : ''}`, () => { hide(); copyLink(); });
    $('cx').textContent = T.later;
    if ($('f-send')) $('f-send').onclick = () => navigator.share({ title: T.linkT, url: myLink() }).then(hide, () => {});
  },
  project() {
    show('project', `<h2 id="ct">${T.newP}</h2><label>${T.name}<input id="f-name" maxlength="60" required></label><button class="go">${T.add}</button>${TEST ? '' : `<button type="button" id="f-share">${T.addShare}</button>`}`, () => {
      const name = $('f-name').value.trim(); if (!name) return; const id = 'p' + Date.now();
      hide(); saveState({ projects: st().projects.concat({ id, name }) }); pick(id); if (share) form.share(id);
    });
    let share = false; if ($('f-share')) $('f-share').onclick = () => { share = true; card.requestSubmit(); };
  },
  entry(id) {
    const e = id ? D[id] : null; if (id && !e) return; const m = e ? Math.round(e.ms / MIN) : 60, t = e ? e.start : Date.now() - 36e5;
    const ps = st().projects.filter((p) => !p.off || (e && e.pid === p.id)), cur = e ? e.pid : st().pid;
    show('entry', `<h2 id="ct">${e ? T.editE : T.addE}</h2><label>${T.proj}<select id="f-pid">${ps.map((p) => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(label(p))}</option>`).join('')}</select></label>
<div class="two"><label>${T.date}<input id="f-date" type="date" value="${dkey(t)}" required></label><label>${T.begin}<input id="f-time" type="time" value="${hm(t)}" required></label><label>${T.hours}<input id="f-h" type="number" inputmode="numeric" min="0" max="23" value="${Math.floor(m / 60)}"></label><label>${T.mins}<input id="f-m" type="number" inputmode="numeric" min="0" max="59" value="${m % 60}"></label></div>
<label>${T.did}<input id="f-note" maxlength="200" value="${esc(e ? e.note : '')}" placeholder="${T.opt}"></label><label id="f-rl">${T.rate}<input id="f-rate" type="number" inputmode="decimal" min="0" max="1000000" step="any" placeholder="${T.opt}" value="${(e ? rateOf(e) : rate(cur)) || ''}"></label>${e && teamOf(e.pid) && !teamOf(e.pid).admin ? `<p>${T.hisP}</p>` : ''}<p class="err" id="f-err"></p><button class="go">${T.save}</button>${e ? `<button type="button" id="f-del">${T.del}</button>` : ''}`, () => {
      const ms = (Number($('f-h').value) * 60 + Number($('f-m').value)) * MIN, [y, mo, d] = $('f-date').value.split('-').map(Number), [h, mi] = $('f-time').value.split(':').map(Number);
      if (!(ms > 0)) { $('f-err').textContent = T.noDur; return; }
      let start = +new Date(y, mo - 1, d, h, mi); if (e && dkey(e.start) + hm(e.start) === dkey(start) + hm(start)) start = e.start;
      if (start > Date.now()) { $('f-err').textContent = T.future; return; }
      put(id || 'e' + Date.now(), { ...(e || { full: false, manual: true }), pid: $('f-pid').value, start, ms, rate: Math.min(1e6, Math.max(0, Number($('f-rate').value) || 0)), note: $('f-note').value.trim() }); hide(); draw();
    }, id);
    const own = () => { $('f-rl').hidden = !!teamOf($('f-pid').value); }; own();
    $('f-pid').onchange = () => { $('f-rate').value = rate($('f-pid').value) || ''; own(); };
    if (e) $('f-del').onclick = () => { put(id, null); hide(); draw(); say(teamOf(e.pid) && !teamOf(e.pid).admin ? T.delT : T.deleted, T.undo, () => { put(id, e); draw(); }); };
  },
  share(pid) {
    const p = proj(pid);
    show('share', `<h2 id="ct">${T.shareH}</h2><p>${T.shareP}</p><label>${T.yourName}<input id="f-who" maxlength="60" autocomplete="name" value="${esc(ls.get('who') || '')}" required></label><label>${T.defRate}<input id="f-def" type="number" inputmode="decimal" min="0" max="1000000" step="any" placeholder="${T.opt}"></label><button class="go">${T.make}</button>`, async () => {
      const who = $('f-who').value.trim(), def = Number($('f-def').value) || 0; if (!who) return; ls.set('who', who);
      try {
        const q = await fetch('/api/team', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: p.name, who, cur: st().cur || '₴', rate: p.rate || 0 }) });
        if (!q.ok) throw 0; const v = await q.json(), tm = { id: v.id, token: v.token, admin: true };
        await teamApi(tm, 'def', { rate: def }); setProj(pid, { team: tm, cur: st().cur || '₴' });
        entries().forEach(({ id: k, ...e }) => { if (e.pid === pid) tq[k + '|' + pid] = e; }); keep(); draw(); hide(); copyInvite(p.name, v.id, v.invite, T.invited); teamSync();
      } catch (e) { say(T.need); }
    });
  },
  async invite(tid, inv) {
    if (st().projects.some((p) => p.team?.id === tid)) return say(T.already);
    let v; try { v = await teamApi({ id: tid }, 'peek', { invite: inv }); } catch (e) { return say(e.status ? T.badInv : T.need); }
    show('invite', `<h2 id="ct">${esc(T.joinT(v.name))}</h2><p>${esc(T.joinT2(v.owner))}</p><label>${T.yourName}<input id="f-who" maxlength="60" autocomplete="name" value="${esc(ls.get('who') || '')}" required></label><button class="go">${T.joinGo}</button>`, async () => {
      const who = $('f-who').value.trim(); if (!who) return; ls.set('who', who); card.querySelector('.go').disabled = true;
      try {
        const j = await teamApi({ id: tid }, 'join', { invite: inv, who }), pid = 'p' + Date.now(); hide();
        // порожній власний проєкт з такою самою назвою лише плутав би
        const used = new Set(entries().map((e) => e.pid).concat(st().run?.pid || []));
        saveState({ projects: st().projects.filter((p) => p.team || used.has(p.id) || p.name.toLowerCase() !== j.name.toLowerCase()).concat({ id: pid, name: j.name, rate: j.rate, cur: j.cur, team: { id: tid, token: j.token, admin: false } }) }); pick(pid); say(T.joined(j.name));
      } catch (e) { hide(); say(e.status ? T.badInv : T.need); }
    });
  },
  leave(pid) {
    show('leave', `<h2 id="ct">${T.leave}</h2><p>${T.leaveQ}</p><button class="red">${T.leave}</button>`, async () => {
      const tm = teamOf(pid); hide(); try { await teamSync(); await teamApi(tm, 'leave', {}); unteam(pid); } catch (e) { say(T.need); }
    });
  },
  // Зміни запису словами: від кожного попереднього вигляду до наступного.
  changes(e) {
    return (e.h || []).map((x, i) => { const n = e.h[i + 1] || e, q = (s) => (s ? `«${s}»` : T.hisN), d = [];
      if (x.act === 'del') d.push(T.hisE); if (x.act === 'back') d.push(T.hisB);
      if (x.start !== n.start) d.push(`${T.hisD}: ${dkey(x.start)}, ${hm(x.start)} → ${dkey(n.start)}, ${hm(n.start)}`);
      if (x.ms !== n.ms) d.push(`${dur(x.ms)} → ${dur(n.ms)}`);
      if ((x.note || '') !== (n.note || '')) d.push(`${T.hisO}: ${q(x.note)} → ${q(n.note)}`);
      return { at: x.at, del: x.act === 'del', text: `${dkey(x.at)}, ${hm(x.at)}. ${d.join('; ')}` }; });
  },
  async team(pid, per = 0) {
    const tm = teamOf(pid), d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const day = (n) => { const x = new Date(d0); x.setDate(x.getDate() + n); return +x; }, mon = -((d0.getDay() + 6) % 7), mth = (n) => +new Date(d0.getFullYear(), d0.getMonth() + n, 1);
    const [from, to] = [[day(mon), day(mon + 7)], [day(mon - 7), day(mon)], [mth(0), mth(1)], [mth(-1), mth(0)], [0, 9e12]][per];
    let v; try { await teamSync(); v = await teamApi(tm, 'report', { from, to }); } catch (e) { return say(T.need); }
    const val = (l) => l.reduce((n, e) => n + e.ms / 36e5 * e.rate, 0), line = (l) => dur(sum(l)) + (val(l) ? ', ' + cash(val(l), v.cur) : ''), of = (m) => v.items.filter((e) => e.m === m).sort((a, b) => b.start - a.start);
    const log = (v.log || []).flatMap((e) => form.changes(e).filter((x) => x.at >= from && x.at < to).map((x) => ({ ...x, start: e.start, who: v.members.find((m) => m.id === e.m)?.who || '' }))).sort((a, b) => b.at - a.at);
    const people = v.members.filter((m) => !m.off || of(m.id).length);
    show('team', `<h2 id="ct">${T.team}: ${esc(v.name)}</h2><select id="t-per" aria-label="${T.date}">${T.per.map((x, i) => `<option value="${i}"${i === per ? ' selected' : ''}>${x}</option>`).join('')}</select>
<p class="tt"><b>${T.total}: ${line(v.items)}</b></p>${people.map((m) => `<details class="mem"><summary><span>${esc(m.who)}${m.off ? ` <small>${T.gone2}</small>` : ''}</span><b>${line(of(m.id))}</b></summary>
${of(m.id).slice(0, 100).map((e) => `<div class="te"><span>${dkey(e.start)}, ${hm(e.start)}${e.note ? '. ' + esc(e.note) : ''}${e.manual ? `<small class="q">${T.byHand}${e.at ? ` ${dkey(e.at)}, ${hm(e.at)}` : ''}</small>` : ''}${form.changes(e).map((x) => `<small${x.del ? '' : ' class="q"'}>${esc(x.text)}</small>`).join('')}${e.del ? `${e.h ? '' : `<small>${T.delM}</small>`}<button type="button" class="tdel" data-drop="${e.k}" data-m="${m.id}">${T.drop}</button>` : ''}</span><span>${dur(e.ms)}</span></div>`).join('') || `<p>${T.noTime}</p>`}
${m.off ? '' : `<label>${T.rate}, ${v.cur}<input type="number" inputmode="decimal" min="0" max="1000000" step="any" id="tr-${m.id}" value="${m.rate || ''}"></label><label class="ck"><input type="checkbox" id="tp-${m.id}">${T.past}</label><button type="button" data-rate="${m.id}">${T.saveRate}</button>${m.admin ? '' : `<button type="button" class="red" data-del="${m.id}">${T.remove}</button>`}`}</details>`).join('')}${log.length ? `<details class="mem" id="t-log"><summary><span>${T.hisT}</span><b>${log.length}</b></summary>${log.slice(0, 200).map((x) => `<div class="te"><span>${esc(x.who)}. ${T.hisR} ${dkey(x.start)}<small${x.del ? '' : ' class="q"'}>${esc(x.text)}</small></span></div>`).join('')}</details>` : ''}
${v.arch ? `<p>${T.archP}</p><button type="button" class="go" id="t-csv">${T.csv}</button><button type="button" id="t-open">${T.open}</button><button type="button" class="red" id="t-kill">${T.kill}</button>` : `<button type="button" class="go" id="t-inv">${T.inv}</button><button type="button" id="t-csv">${T.csv}</button><button type="button" id="t-new">${T.newInv}</button><button type="button" id="t-shut">${T.shut}</button>`}`, () => {}, pid);
    const act = (op, x, then) => async () => { try { const q = await teamApi(tm, op, typeof x === 'function' ? x() : x); if (then) await then(q); else form.team(pid, per); } catch (e) { say(T.need); } };
    const sure = (text, label, go) => { show('sure', `<h2 id="ct">${label}</h2><p>${esc(text)}</p><button class="red">${label}</button>`, go); $('cx').textContent = T.back; $('cx').onclick = () => form.team(pid, per); };
    $('t-per').onchange = () => form.team(pid, Number($('t-per').value));
    card.querySelectorAll('[data-rate]').forEach((b) => { const m = b.dataset.rate; b.onclick = act('rate', () => ({ m, rate: Number($('tr-' + m).value) || 0, past: $('tp-' + m).checked }), async (q) => { takeTeam(pid, q); await form.team(pid, per); }); });
    card.querySelectorAll('[data-del]').forEach((b) => { const m = v.members.find((x) => x.id === b.dataset.del); b.onclick = () => sure(T.removeQ(m.who), T.remove, act('remove', { m: m.id })); });
    card.querySelectorAll('[data-drop]').forEach((b) => { b.onclick = () => sure(T.dropQ, T.drop, act('drop', { m: b.dataset.m, k: b.dataset.drop })); });
    const flip = async (q) => { takeTeam(pid, q); await form.team(pid, per); };
    if (v.arch) { $('t-open').onclick = act('reopen', {}, flip); $('t-kill').onclick = () => sure(T.killQ, T.kill, act('leave', {}, () => { hide(); unteam(pid); })); }
    else {
    $('t-inv').onclick = () => copyInvite(v.name, tm.id, v.invite, T.invited);
    $('t-new').onclick = act('invite', {}, async () => { const n = await teamApi(tm, 'report', { from: 0, to: 1 }); copyInvite(v.name, tm.id, n.invite, T.newInvOk); form.team(pid, per); });
    $('t-shut').onclick = () => sure(T.shutQ, T.shut, act('archive', {}, flip));
    }
    $('t-csv').disabled = !v.items.length;
    $('t-csv').onclick = () => saveCsv(`ProMedia_${v.name}_${T.team}_${T.per[per]}`, [[T.nameC, T.cols[0], T.cols[1], T.cols[2], T.cols[3], T.cols[5], `${T.rateC}, ${v.cur}`, `${T.cash}, ${v.cur}`, T.noteC]].concat([...v.items].sort((a, b) => a.start - b.start).map((e) => [v.members.find((m) => m.id === e.m)?.who || '', dkey(e.start), hm(e.start), Math.round(e.ms / MIN), dec(e.ms / 36e5), e.note, e.rate ? dec(e.rate) : '', e.rate ? dec(val([e])) : '', [e.manual ? T.byHand : '', e.del ? T.delM : '', ...form.changes(e).map((x) => x.text)].filter(Boolean).join(' | ')])));
  },
  settings() {
    const s = st(), num = (i, l, v) => `<label>${l}<input id="${i}" type="number" inputmode="numeric" min="1" max="180" value="${v}" required></label>`, ck = (i, l, v) => `<label class="ck"><input type="checkbox" id="${i}"${v ? ' checked' : ''}>${l}</label>`;
    show('settings', `<h2 id="ct">${T.set}</h2><div class="two">${num('f-work', T.work, s.work)}${num('f-brk', T.brk, s.brk)}${num('f-long', T.long, s.long)}</div><p>${T.longP}</p>
${ck('f-sound', T.sound, s.sound)}${canNotify ? ck('f-ntf', T.ntf, notifyOn()) : ''}${canIdle ? ck('f-idle', T.idle, ls.get('idle') === '1') + `<p>${T.idleP}</p>` : ''}${navigator.wakeLock ? ck('f-awake', T.awake, s.awake) : ''}
<h3>${T.projs}</h3>${s.projects.map((p) => { const mem = p.team && !p.team.admin; return `<div class="pr"><input id="n-${esc(p.id)}" aria-label="${T.name}" maxlength="60" value="${esc(p.name)}"${mem ? ' disabled' : ''}>${p.team?.arch ? `<span class="ar">${T.inArch}</span>` : `<button type="button" data-off="${esc(p.id)}" aria-pressed="${!!p.off}">${p.off ? T.show : T.hide}</button>`}${mem ? `<p class="rt">${esc(T.rateBy(p.rate ? cash(p.rate, p.cur) : T.noRate))}</p>` : `<input class="rt" id="r-${esc(p.id)}" type="number" inputmode="decimal" min="0" max="1000000" step="any" aria-label="${T.rate}: ${esc(p.name)}" placeholder="${T.rate}" value="${p.rate || ''}">`}${TEST ? '' : `<button type="button" class="rt" data-team="${esc(p.id)}">${!p.team ? T.share : mem ? T.leave : T.team}</button>`}</div>`; }).join('')}<p>${T.rateP}</p><label>${T.cur}<select id="f-cur">${['₴', '€', '$', '£', 'zł'].map((c) => `<option${c === (s.cur || '₴') ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
<button class="go">${T.save}</button><button type="button" id="f-how">${T.how}</button>${TEST ? '' : `<h3>${T.link}</h3><p>${id ? T.linkP : T.noLink}</p>${id ? `<button type="button" id="f-link">${T.copy}</button><button type="button" id="f-wipe" class="red">${T.wipe}</button>` : ''}`}`, () => {
      const v = (i) => Math.min(180, Math.max(1, Math.round(Number($(i).value)) || 1));
      const offOf = (p) => { const b = card.querySelector(`[data-off="${CSS.escape(p.id)}"]`); return b ? b.getAttribute('aria-pressed') === 'true' : !!p.off; };
      const was = st().projects, projects = was.map((p) => p.team && !p.team.admin ? { ...p, off: offOf(p) } : ({ ...p, name: ($('n-' + p.id)?.value.trim()) || p.name, rate: Math.min(1e6, Math.max(0, Number($('r-' + p.id)?.value) || 0)), off: offOf(p) }));
      if (projects.every((p) => p.off)) (projects.find((p) => !p.team?.arch) || projects[0]).off = false;
      const pid = projects.some((p) => p.id === st().pid && !p.off) ? st().pid : projects.find((p) => !p.off).id;
      entries().forEach((e) => { if (e.rate === undefined) { const { id: k, ...x } = e; put(k, { ...x, rate: rate(e.pid) }); } }); // записи до появи ставок у записах
      saveState({ work: v('f-work'), brk: v('f-brk'), long: v('f-long'), sound: $('f-sound').checked, awake: !!$('f-awake')?.checked, cur: $('f-cur').value, projects, pid });
      projects.forEach((p, i) => { if (!p.team?.admin) return; if (p.name !== was[i].name) teamApi(p.team, 'rename', { name: p.name }).catch(() => say(T.need)); if (p.rate !== was[i].rate) teamApi(p.team, 'rate', { m: 'me', rate: p.rate }).catch(() => say(T.need)); });
      const n = $('f-ntf')?.checked, i = $('f-idle')?.checked; hide();
      if (n && !notifyOn()) askNotify(); else if (n === false) ls.set('ntf', '0');
      if (i && ls.get('idle') !== '1') { if (detector) ls.set('idle', '1'); else watchIdle(true); } else if (i === false) ls.set('idle', '0');
    });
    card.querySelectorAll('[data-off]').forEach((b) => { b.onclick = () => { const o = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', o); b.textContent = o ? T.show : T.hide; }; });
    $('f-how').onclick = form.intro;
    card.querySelectorAll('[data-team]').forEach((b) => { b.onclick = () => { const tm = teamOf(b.dataset.team); if (!tm) form.share(b.dataset.team); else if (tm.admin) form.team(b.dataset.team); else form.leave(b.dataset.team); }; });
    if ($('f-link')) { $('f-link').onclick = () => { hide(); copyLink(); }; $('f-wipe').onclick = form.wipe; }
  },
  wipe() {
    show('wipe', `<h2 id="ct">${T.wipe}</h2><p>${T.wipeQ}${st().projects.some((p) => p.team) ? T.wipeT : ''}</p><button class="red">${T.wipeY}</button>`, async () => {
      try { await teamSync(); for (const p of st().projects) if (p.team) await teamApi(p.team, 'leave', {}).catch((e) => { if (!e.status) throw e; }); await api('/' + id, 'DELETE'); } catch (e) { hide(); return say(T.wipeNo); }
      id = null; rev = 0; bonus = 0; D = {}; pend = {}; tq = {}; ls.set('id', null); ls.set('bonus', null); ls.set('linked', null); keep(); hide(); draw(); say(T.wiped);
    });
    $('cx').focus();
  },
  join(key) {
    show('join', `<h2 id="ct">${T.joinH}</h2><p>${T.joinP}</p><button type="button" id="f-old">${T.joinOld}</button><button class="go">${T.joinY}</button>`, () => { hide(); adopt(key); });
    $('f-old').onclick = copyLink; $('cx').textContent = T.keepMine;
  },
};
$('gear').onclick = () => { if (ready) form.settings(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (shown) { if (shown.kind !== 'still') hide(); } else $('sheet').classList.remove('on'); } });
$('modal').onclick = (e) => { if (e.target === $('modal') && shown?.kind !== 'still') hide(); };
addEventListener('resize', draw);

// ——— Старт ———
async function adopt(key) {
  ls.set('linked', '1');
  try { const r = await api('/' + key); id = key; pend = {}; tq = {}; D = r.docs; rev = r.rev; bonus = r.bonus; ls.set('id', id); ls.set('bonus', bonus); keep(); draw(); } catch (e) { say(e.status === 404 ? T.gone : T.offline); }
}
async function boot() {
  load(); st(); ready = true; draw();
  const key = window.FICUS_KEY;
  if (!ls.get('seen')) { ls.set('seen', '1'); if (!key && !window.FICUS_INVITE) form.intro(); }
  if (TEST) return;
  if (key && key !== id) { if (id || Object.keys(pend).length) form.join(key); else await adopt(key); }
  let old = null; try { old = localStorage.getItem('ficus-id'); } catch (e) {}
  if (old && !id) { // фікус зі старої гри: переносимо розмір, а адресу беремо нову, бо стару могли надсилати друзям
    try { await make(old); if (bonus) say(T.moved); localStorage.removeItem('ficus-id'); draw(); } catch (e) {}
  }
  sync();
  if (window.FICUS_INVITE) form.invite(...window.FICUS_INVITE);
}
// Відкрили посилання у вкладці, де таймер уже працює.
addEventListener('hashchange', () => { const v = /^#t=([a-z0-9]{24})\.([a-z0-9]{24})$/.exec(location.hash); if (v && !TEST) { history.replaceState(null, '', location.pathname); form.invite(v[1], v[2]); return; }
  const m = /^#k=([a-z0-9]{24})$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname); if (m[1] !== id) form.join(m[1]); });
const wakeUp = () => { tick(); wake(); if (document.visibilityState === 'visible') sync(); };
document.addEventListener('visibilitychange', wakeUp); addEventListener('online', wakeUp);
addEventListener('storage', (e) => { if (e.key === K + 'd' || e.key === K + 'id') { load(); draw(); } }); // інша вкладка
boot(); setInterval(tick, 250); if (canIdle) watchIdle();
try { new Worker('/tick.js').onmessage = tick; } catch (e) {}
if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(() => {});
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 45000);
let dk = dkey(Date.now()); setInterval(() => { const k = dkey(Date.now()); if (k !== dk) { dk = k; draw(); } }, 30000);
}
