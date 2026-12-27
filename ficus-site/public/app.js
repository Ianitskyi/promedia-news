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
  start: 'Start', water: 'Water and rest', endBreak: 'End the break', resume: 'Resume', pause: 'Pause', skip: 'No break', stop: 'Finish', addP: '+ Project', today: 'Today', fulls: 'Full sessions: ', empty: 'No entries yet. Start the timer or add time manually.',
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
  keepH: 'Save your personal link', keepP: 'Your entries are tied to it. If you clear your browser or change phones, you can’t get them back without the link, and we can’t restore it.', keepW: 'Anyone with the link can read and change your entries, so don’t send it to others.', send: 'Send to myself', later: 'Later', linkT: 'My ficus: personal link',
} : {
  names: ['Живець', 'Молодий фікус', 'Дорослий фікус', 'Розкішний фікус'], title: 'Редакційний фікус: таймер для роботи',
  sess: (n) => pl(n, 'сесія', 'сесії', 'сесій'), h: ' год', m: ' хв',
  p: ['Новини', 'Грант', 'Інше'], none: 'Без проєкту', offline: 'Немає зв’язку. Запис збережено в цьому браузері, синхронізуємо пізніше.', full: 'Сховище заповнене. Завантажте таблицю й видаліть старі записи.',
  grew: (s) => `Фікус підріс! Тепер це ${s.toLowerCase()}.`, over: 'Перерва скінчилася. Можна повертатися до роботи.', saved: (d) => `Записано ${d}.`, discard: 'Не записувати', short: 'Менше хвилини, тому не записано.',
  wk: ' робота', bk: ' перерва', grow: (n) => ', до росту ' + n, what: 'Над чим працюєте?', done: 'Сесію завершено. Полийте фікус і перепочиньте.', rest: 'Перерва. Подбайте про себе.', paused: 'Пауза: ', on: 'Працюєте: ',
  start: 'Почати', water: 'Полити й перепочити', endBreak: 'Завершити перерву', resume: 'Продовжити', pause: 'Пауза', skip: 'Без перерви', stop: 'Завершити', addP: '+ Проєкт', today: 'Сьогодні', fulls: 'Повних сесій: ', empty: 'Записів ще немає. Запустіть таймер або додайте час вручну.',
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
let D = {}, pend = {}, id = null, rev = 0, failed = false, bonus = 0, ready = false, busy = false, warned = false;
const load = () => { D = parse('d'); pend = parse('p'); id = ls.get('id'); bonus = Number(ls.get('bonus')) || 0; rev = 0; };
const keep = () => { ls.set('d', JSON.stringify(D)); ls.set('p', JSON.stringify(pend)); };
const st = () => D.state || (D.state = fresh());
function put(k, o) { if (o) D[k] = o; else delete D[k]; pend[k] = o ? JSON.parse(JSON.stringify(o)) : null; keep(); sync(); }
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
      id = null; rev = 0; bonus = 0; D = {}; pend = {}; ls.set('id', null); ls.set('bonus', null); keep(); draw(); say(T.gone);
    } else if (Object.keys(pend).length && !warned) { warned = true; say(e.status === 409 ? T.full : T.offline); }
  } finally { busy = false; }
  if (!failed && Object.keys(pend).length) sync();
}
const saveState = (ch) => { put('state', Object.assign({}, st(), ch)); draw(); };
const entries = () => Object.entries(D).filter(([k]) => k[0] === 'e').map(([k, e]) => ({ id: k, ...e }));
const pname = (p) => (st().projects.find((x) => x.id === p) || { name: T.none }).name;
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
const cash = (v) => v.toLocaleString(LOC, { maximumFractionDigits: v < 100 ? 2 : 0 }) + ' ' + (st().cur || '₴');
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

function phase() { const r = st().run, p = r && r.phase, c = live(r) && p !== 'break' ? cur(r) / 36e5 * rate(r.pid) : 0; return (!r ? T.what : p === 'water' ? T.done : p === 'break' ? T.rest : (r.paused ? T.paused : p === 'free' ? T.freeOn : T.on) + pname(r.pid)) + (c ? ', ' + cash(c) : ''); }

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
  $('b').hidden = !r || p === 'break'; $('b').textContent = p === 'water' ? T.skip : T.stop;
  $('mode').hidden = !!r; $('chips').hidden = p === 'water' || p === 'break'; $('note').hidden = p !== 'water' || !D[r.eid];
  if (p === 'water' && $('note').dataset.e !== r.eid) { $('note').dataset.e = r.eid || ''; $('note').value = D[r.eid]?.note || ''; }
  $('pip').hidden = !window.documentPictureInPicture || !r || !!pip; $('track').hidden = !r || p === 'free';
  $('mode').children[0].textContent = s.work + T.m;
  [...$('mode').children].forEach((x) => x.setAttribute('aria-pressed', x.dataset.m === (s.mode || 'pomo')));
  if (shown && shown.kind === 'still' && !asks(r)) hide(); // таймер зупинили на іншому пристрої
  const by0 = {}; t.forEach((e) => { by0[e.pid] = (by0[e.pid] || 0) + e.ms; });
  $('chips').innerHTML = s.projects.filter((x) => !x.off).map((x) => `<button data-p="${esc(x.id)}" aria-pressed="${x.id === (live(r) ? r.pid : s.pid)}">${esc(x.name)}${by0[x.id] ? `<small>${dur(by0[x.id])}</small>` : ''}</button>`).join('') + `<button data-p="+">${T.addP}</button>`;
  $('sumT').innerHTML = `${T.today}: <b>${dur(sum(t))}${money(t) ? ', ' + cash(money(t)) : ''}</b>`;
  // панель часу
  const l = inRange(), [a, b] = range(), last = new Date(+b - 1), tot = sum(l), by = {}, sums = {};
  l.forEach((e) => { by[e.pid] = (by[e.pid] || 0) + e.ms; sums[e.pid] = (sums[e.pid] || 0) + money([e]); });
  $('seg').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === view));
  $('per').textContent = view === 'day' ? (dkey(a) === dkey(Date.now()) ? T.today + ', ' : '') + fmt(a, { day: 'numeric', month: 'long' }) : view === 'week' ? fmt(a, { day: 'numeric', month: 'short' }) + ' – ' + fmt(last, { day: 'numeric', month: 'short' }) : fmt(a, { month: 'long', year: 'numeric' });
  $('next').disabled = +b > Date.now();
  $('tot').textContent = dur(tot);
  $('cnt').textContent = l.length ? T.fulls + fulls(l) + (money(l) ? '. ' + T.cash + ': ' + cash(money(l)) : '') : T.empty;
  $('bars').innerHTML = Object.entries(by).sort((x, y) => y[1] - x[1]).map(([id, ms]) => `<div class="p"><div><span>${esc(pname(id))}</span><b>${dur(ms)}${sums[id] ? ', ' + cash(sums[id]) : ''}</b></div><div class="track"><i style="width:${100 * ms / tot}%"></i></div></div>`).join('');
  let day = '';
  $('list').innerHTML = l.map((e) => { const k = dkey(e.start); let h = ''; if (k !== day) { day = k; h = `<h3><span>${esc(fmt(new Date(e.start), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span>${dur(sum(l.filter((x) => dkey(x.start) === k)))}</span></h3>`; }
    return h + `<button class="e" data-e="${esc(e.id)}"><span>${esc(pname(e.pid))}<small>${hm(e.start)}${', ' + (e.manual ? T.manual : e.full ? T.fullS : e.free ? T.freeE : T.part)}${e.test ? ', ' + T.test : ''}${e.note ? '. ' + esc(e.note) : ''}</small></span><b>${dur(e.ms)}${rateOf(e) ? `<small>${cash(money([e]))}</small>` : ''}</b></button>`; }).join('');
  $('csv').disabled = !l.length;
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
$('add').onclick = () => form.entry();

// ——— Таблиця ———
$('csv').onclick = () => {
  const [a, b] = range(), cell = (v) => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [T.cols].concat(inRange().reverse().map((e) => [dkey(e.start), hm(e.start), Math.round(e.ms / MIN), (e.ms / 36e5).toFixed(2).replace('.', T.dec), pname(e.pid), e.note || '', (e.manual ? T.manual : e.full ? T.fullS : e.free ? T.freeE : T.part) + (e.test ? ` (${T.test})` : ''), rateOf(e) ? money([e]).toFixed(2).replace('.', T.dec) : '']));
  const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(T.sep)).join('\r\n')], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a');
  l.href = u; l.download = `${T.file}_${dkey(a)}_${dkey(+b - 1)}.csv`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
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
  const o = st().projects.filter((x) => !x.off).map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(''), sel = pip('s');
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
    show('project', `<h2 id="ct">${T.newP}</h2><label>${T.name}<input id="f-name" maxlength="60" required></label><button class="go">${T.add}</button>`, () => {
      const name = $('f-name').value.trim(); if (!name) return; const id = 'p' + Date.now();
      hide(); saveState({ projects: st().projects.concat({ id, name }) }); pick(id);
    });
  },
  entry(id) {
    const e = id ? D[id] : null; if (id && !e) return; const m = e ? Math.round(e.ms / MIN) : 60, t = e ? e.start : Date.now() - 36e5;
    const ps = st().projects.filter((p) => !p.off || (e && e.pid === p.id)), cur = e ? e.pid : st().pid;
    show('entry', `<h2 id="ct">${e ? T.editE : T.addE}</h2><label>${T.proj}<select id="f-pid">${ps.map((p) => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
<div class="two"><label>${T.date}<input id="f-date" type="date" value="${dkey(t)}" required></label><label>${T.begin}<input id="f-time" type="time" value="${hm(t)}" required></label><label>${T.hours}<input id="f-h" type="number" inputmode="numeric" min="0" max="23" value="${Math.floor(m / 60)}"></label><label>${T.mins}<input id="f-m" type="number" inputmode="numeric" min="0" max="59" value="${m % 60}"></label></div>
<label>${T.did}<input id="f-note" maxlength="200" value="${esc(e ? e.note : '')}" placeholder="${T.opt}"></label><label>${T.rate}<input id="f-rate" type="number" inputmode="decimal" min="0" max="1000000" step="any" placeholder="${T.opt}" value="${(e ? rateOf(e) : rate(cur)) || ''}"></label><p class="err" id="f-err"></p><button class="go">${T.save}</button>${e ? `<button type="button" id="f-del">${T.del}</button>` : ''}`, () => {
      const ms = (Number($('f-h').value) * 60 + Number($('f-m').value)) * MIN, [y, mo, d] = $('f-date').value.split('-').map(Number), [h, mi] = $('f-time').value.split(':').map(Number);
      if (!(ms > 0)) { $('f-err').textContent = T.noDur; return; }
      let start = +new Date(y, mo - 1, d, h, mi); if (e && dkey(e.start) + hm(e.start) === dkey(start) + hm(start)) start = e.start;
      if (start > Date.now()) { $('f-err').textContent = T.future; return; }
      put(id || 'e' + Date.now(), { ...(e || { full: false, manual: true }), pid: $('f-pid').value, start, ms, rate: Math.min(1e6, Math.max(0, Number($('f-rate').value) || 0)), note: $('f-note').value.trim() }); hide(); draw();
    }, id);
    $('f-pid').onchange = () => { $('f-rate').value = rate($('f-pid').value) || ''; };
    if (e) $('f-del').onclick = () => { put(id, null); hide(); draw(); say(T.deleted, T.undo, () => { put(id, e); draw(); }); };
  },
  settings() {
    const s = st(), num = (i, l, v) => `<label>${l}<input id="${i}" type="number" inputmode="numeric" min="1" max="180" value="${v}" required></label>`, ck = (i, l, v) => `<label class="ck"><input type="checkbox" id="${i}"${v ? ' checked' : ''}>${l}</label>`;
    show('settings', `<h2 id="ct">${T.set}</h2><div class="two">${num('f-work', T.work, s.work)}${num('f-brk', T.brk, s.brk)}${num('f-long', T.long, s.long)}</div><p>${T.longP}</p>
${ck('f-sound', T.sound, s.sound)}${canNotify ? ck('f-ntf', T.ntf, notifyOn()) : ''}${canIdle ? ck('f-idle', T.idle, ls.get('idle') === '1') + `<p>${T.idleP}</p>` : ''}${navigator.wakeLock ? ck('f-awake', T.awake, s.awake) : ''}
<h3>${T.projs}</h3>${s.projects.map((p) => `<div class="pr"><input id="n-${esc(p.id)}" aria-label="${T.name}" maxlength="60" value="${esc(p.name)}"><button type="button" data-off="${esc(p.id)}" aria-pressed="${!!p.off}">${p.off ? T.show : T.hide}</button><input class="rt" id="r-${esc(p.id)}" type="number" inputmode="decimal" min="0" max="1000000" step="any" aria-label="${T.rate}: ${esc(p.name)}" placeholder="${T.rate}" value="${p.rate || ''}"></div>`).join('')}<p>${T.rateP}</p><label>${T.cur}<select id="f-cur">${['₴', '€', '$', '£', 'zł'].map((c) => `<option${c === (s.cur || '₴') ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
<button class="go">${T.save}</button><button type="button" id="f-how">${T.how}</button>${TEST ? '' : `<h3>${T.link}</h3><p>${id ? T.linkP : T.noLink}</p>${id ? `<button type="button" id="f-link">${T.copy}</button><button type="button" id="f-wipe" class="red">${T.wipe}</button>` : ''}`}`, () => {
      const v = (i) => Math.min(180, Math.max(1, Math.round(Number($(i).value)) || 1));
      const projects = st().projects.map((p) => ({ ...p, name: ($('n-' + p.id)?.value.trim()) || p.name, rate: Math.min(1e6, Math.max(0, Number($('r-' + p.id)?.value) || 0)), off: card.querySelector(`[data-off="${CSS.escape(p.id)}"]`)?.getAttribute('aria-pressed') === 'true' }));
      if (projects.every((p) => p.off)) projects[0].off = false;
      const pid = projects.some((p) => p.id === st().pid && !p.off) ? st().pid : projects.find((p) => !p.off).id;
      entries().forEach((e) => { if (e.rate === undefined) { const { id: k, ...x } = e; put(k, { ...x, rate: rate(e.pid) }); } }); // записи до появи ставок у записах
      saveState({ work: v('f-work'), brk: v('f-brk'), long: v('f-long'), sound: $('f-sound').checked, awake: !!$('f-awake')?.checked, cur: $('f-cur').value, projects, pid }); const n = $('f-ntf')?.checked, i = $('f-idle')?.checked; hide();
      if (n && !notifyOn()) askNotify(); else if (n === false) ls.set('ntf', '0');
      if (i && ls.get('idle') !== '1') { if (detector) ls.set('idle', '1'); else watchIdle(true); } else if (i === false) ls.set('idle', '0');
    });
    card.querySelectorAll('[data-off]').forEach((b) => { b.onclick = () => { const o = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', o); b.textContent = o ? T.show : T.hide; }; });
    $('f-how').onclick = form.intro;
    if ($('f-link')) { $('f-link').onclick = () => { hide(); copyLink(); }; $('f-wipe').onclick = form.wipe; }
  },
  wipe() {
    show('wipe', `<h2 id="ct">${T.wipe}</h2><p>${T.wipeQ}</p><button class="red">${T.wipeY}</button>`, async () => {
      try { await api('/' + id, 'DELETE'); } catch (e) { hide(); return say(T.wipeNo); }
      id = null; rev = 0; bonus = 0; D = {}; pend = {}; ls.set('id', null); ls.set('bonus', null); ls.set('linked', null); keep(); hide(); draw(); say(T.wiped);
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
  try { const r = await api('/' + key); id = key; pend = {}; D = r.docs; rev = r.rev; bonus = r.bonus; ls.set('id', id); ls.set('bonus', bonus); keep(); draw(); } catch (e) { say(e.status === 404 ? T.gone : T.offline); }
}
async function boot() {
  load(); st(); ready = true; draw();
  const key = window.FICUS_KEY;
  if (!ls.get('seen')) { ls.set('seen', '1'); if (!key) form.intro(); }
  if (TEST) return;
  if (key && key !== id) { if (id || Object.keys(pend).length) form.join(key); else await adopt(key); }
  let old = null; try { old = localStorage.getItem('ficus-id'); } catch (e) {}
  if (old && !id) { // фікус зі старої гри: переносимо розмір, а адресу беремо нову, бо стару могли надсилати друзям
    try { await make(old); if (bonus) say(T.moved); localStorage.removeItem('ficus-id'); draw(); } catch (e) {}
  }
  sync();
}
// Відкрили посилання у вкладці, де таймер уже працює.
addEventListener('hashchange', () => { const m = /^#k=([a-z0-9]{24})$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname); if (m[1] !== id) form.join(m[1]); });
const wakeUp = () => { tick(); wake(); if (document.visibilityState === 'visible') sync(); };
document.addEventListener('visibilitychange', wakeUp); addEventListener('online', wakeUp);
addEventListener('storage', (e) => { if (e.key === K + 'd' || e.key === K + 'id') { load(); draw(); } }); // інша вкладка
boot(); setInterval(tick, 250); if (canIdle) watchIdle();
try { new Worker('/tick.js').onmessage = tick; } catch (e) {}
if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(() => {});
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 45000);
let dk = dkey(Date.now()); setInterval(() => { const k = dkey(Date.now()); if (k !== dk) { dk = k; draw(); } }, 30000);
}
