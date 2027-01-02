// «Редакційний фікус» — облік робочого часу з акаунтами ПроМедіа (02.01.2027).
// Головне — скільки часу пішло на кожен проєкт; помодоро лише нагадує попити води, пройтися, полити фікус.
// Дані на сервері (account.js); у браузері — лише незбережені записи (черга), позначка «не нагадувати сьогодні» і старий ключ для перенесення.
// #test у кінці адреси: хвилина нагадувань і перерв триває секунду (час у записах справжній).
{
const EN = location.pathname.startsWith('/en');
const TEST = !!window.FICUS_TEST;
const MIN = TEST ? 1000 : 60000;
const T = EN ? {
  tag: 'Work time tracking for newsrooms and teams', hello: 'Let’s get to work!', go: 'Start', login: 'Sign in with a ProMedia account',
  why: ['Projects and colleagues: see how much time each project takes', 'Reports for a day, week or month and a table for donor reports', 'The ficus reminds you to drink water, walk and take a break'],
  loginOff: 'Sign-in is being set up. Please try again later.', loginFail: 'Sign-in failed. Please try again.', same: 'The same account you use for comments on ProMedia News.',
  first: 'Create your first project', firstSub: 'For example: a grant, the news desk, a book. You can add more projects later.', pname: 'Project name', rate: 'Hourly rate (optional)', create: 'Create project',
  who: 'Who will work on it?', alone: 'Just me', withTeam: 'Invite colleagues', done: 'Done', linkTxt: 'Send this link to colleagues. They sign in with a ProMedia account and join.', copy: 'Copy', copied: 'Copied!', email: 'Colleague’s email', send: 'Send invitation', sent: 'Invitation sent to', notSent: 'Could not send the email — copy the link above instead.',
  start: 'Start work', stop: 'Finish for today', working: (p, t) => `Working on “${p}” since ${t}`, idle: 'Timer is off. Pick a project and start.', breakOn: 'Break', back: 'Back to work',
  note: 'What are you working on? (optional)', today: 'Today', all: 'All projects', newProj: '+ Project', report: 'Reports', team: 'Team', settings: 'Settings',
  remindT: (m) => `You’ve been working for ${m} minutes`, remindX: 'Drink some water, walk around, water the ficus. A short break helps you keep going.',
  breakBtn: (m) => `Water the ficus and rest ${m} min`, snooze: '10 more minutes', mute: 'No reminders today', breakEnd: 'Break is over', resume: (p) => `Continue “${p}”`, finish: 'Finish for today',
  autoStop: 'You didn’t answer the reminder, so the timer stopped at the time of the reminder.',
  day: 'Day', week: 'Week', month: 'Month', prev: 'Back', next: 'Forward', scope: 'Show', noData: 'No records for this period.', add: 'Add time manually', csv: 'Download table', edit: 'Edit', del: 'Delete',
  sessions: (n) => `${n} ${n === 1 ? 'record' : 'records'}`, inProj: (t, n) => `Whole project: ${t} (${n} ${n === 1 ? 'person' : 'people'})`, deleted: 'deleted by the member', changes: 'Changes to records', was: 'was',
  date: 'Date', from: 'Start', mins: 'Minutes', project: 'Project', save: 'Save', cancel: 'Cancel', close: 'Close',
  owner: 'Project lead', member: 'Member', members: 'People', invite: 'Invitation link', newLink: 'New link', newLinkX: 'The old link will stop working.', pending: 'Invited by email', remove: 'Remove', rename: 'Rename', defRate: 'Default rate for new people', cur: 'Currency',
  arch: 'Close project', archX: 'A closed project keeps its report; no new records or people.', reopen: 'Reopen', delProj: 'Delete project', delProjX: 'The project and all its records will be deleted for everyone. This cannot be undone.', leave: 'Leave project', leaveX: 'Your hours stay in the lead’s report.',
  memberView: 'You see your own hours and the project total. Rates and other people’s records are visible only to the lead.', archived: 'closed',
  rateQ: 'Apply the new rate to records already made?', rateNew: 'Only new records', ratePast: 'Also past records',
  remindEvery: 'Break reminder', off: 'Off', brk: 'Break length', sound: 'Sound', notif: 'Pop-up notifications', notifOn: 'Turn on', notifDone: 'On', account: 'Account', logout: 'Sign out', wipe: 'Delete all my data', wipeX: 'Projects you lead will be deleted for everyone. Your hours in other people’s projects stay in their reports.',
  import: 'Move my old records', importX: 'You used the ficus without an account. Move those records into your account?', importDone: (p, e) => `Moved: ${p} projects, ${e} records.`, importTeams: (n) => ` ${n} shared projects stay available via their old link.`, importLink: 'Old personal link',
  invited: (p, o) => `${o} invited you to “${p}”`, join: 'Join', joinT: 'Join the project?', joinX: (p, o) => `“${p}”, led by ${o}. The lead will see your hours in this project.`, joined: (p) => `You joined “${p}”`, badInvite: 'This invitation no longer works. Ask the lead for a new link.',
  offline: 'No connection. Records are kept on this device and will be sent later.', err: 'Something went wrong. Please try again.', h: 'h', m: 'min', by: 'A tool by ProMedia', sum: 'Amount', saved: 'Saved',
  title: 'Newsroom Ficus', full: 'Newsroom Ficus: work time tracker',
  csvHead: ['Date', 'Start', 'End', 'Minutes', 'Project', 'Person', 'Note', 'Rate', 'Amount'],
} : {
  tag: 'Облік робочого часу для редакцій і команд', hello: 'Почнемо роботу!', go: 'Почати', login: 'Увійти з акаунтом ПроМедіа',
  why: ['Проєкти й колеги: видно, скільки часу йде на кожен проєкт', 'Звіти за день, тиждень чи місяць і таблиця для звіту донору', 'Фікус нагадає попити води, пройтися й перепочити'],
  loginOff: 'Вхід ще налаштовуємо. Спробуйте трохи згодом.', loginFail: 'Увійти не вдалося. Спробуйте ще раз.', same: 'Той самий акаунт, що й для коментарів у Новинах ПроМедіа.',
  first: 'Створіть перший проєкт', firstSub: 'Наприклад: грант, новини, книжка. Інші проєкти можна додати згодом.', pname: 'Назва проєкту', rate: 'Ставка за годину (необов’язково)', create: 'Створити проєкт',
  who: 'Хто працюватиме над проєктом?', alone: 'Лише я', withTeam: 'Запросити колег', done: 'Готово', linkTxt: 'Надішліть це посилання колегам. Вони увійдуть з акаунтом ПроМедіа й приєднаються.', copy: 'Скопіювати', copied: 'Скопійовано!', email: 'Пошта колеги', send: 'Надіслати запрошення', sent: 'Запрошення надіслано на', notSent: 'Лист не надіслано — скопіюйте посилання вище.',
  start: 'Почати роботу', stop: 'Завершити на сьогодні', working: (p, t) => `Працюю над «${p}» з ${t}`, idle: 'Таймер вимкнено. Оберіть проєкт і почніть.', breakOn: 'Перерва', back: 'Повернутися до роботи',
  note: 'Над чим працюєте? (необов’язково)', today: 'Сьогодні', all: 'Усі проєкти', newProj: '+ Проєкт', report: 'Звіти', team: 'Команда', settings: 'Налаштування',
  remindT: (m) => `Ви працюєте вже ${m} хв`, remindX: 'Попийте води, пройдіться, полийте фікус. Коротка перерва допоможе працювати далі.',
  breakBtn: (m) => `Полити фікус і перепочити ${m} хв`, snooze: 'Ще 10 хвилин', mute: 'Не нагадувати сьогодні', breakEnd: 'Перерва скінчилася', resume: (p) => `Продовжити «${p}»`, finish: 'Завершити на сьогодні',
  autoStop: 'Ви не відповіли на нагадування, тож таймер зупинився на часі нагадування.',
  day: 'День', week: 'Тиждень', month: 'Місяць', prev: 'Назад', next: 'Вперед', scope: 'Показати', noData: 'За цей період записів немає.', add: 'Додати час вручну', csv: 'Завантажити таблицю', edit: 'Змінити', del: 'Видалити',
  sessions: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'запис' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'записи' : 'записів'}`, inProj: (t, n) => `Увесь проєкт: ${t} (людей: ${n})`, deleted: 'учасник видалив', changes: 'Зміни в записах', was: 'було',
  date: 'Дата', from: 'Початок', mins: 'Хвилин', project: 'Проєкт', save: 'Зберегти', cancel: 'Скасувати', close: 'Закрити',
  owner: 'Керівник', member: 'Учасник', members: 'Люди', invite: 'Посилання-запрошення', newLink: 'Нове посилання', newLinkX: 'Старе посилання перестане працювати.', pending: 'Запрошені поштою', remove: 'Прибрати', rename: 'Перейменувати', defRate: 'Ставка для нових людей', cur: 'Валюта',
  arch: 'Закрити проєкт', archX: 'Закритий проєкт зберігає звіт; нових записів і людей немає.', reopen: 'Відкрити знову', delProj: 'Видалити проєкт', delProjX: 'Проєкт і всі його записи буде видалено для всіх. Відновити не вийде.', leave: 'Вийти з проєкту', leaveX: 'Ваші години лишаться у звіті керівника.',
  memberView: 'Ви бачите свої години й загальний час проєкту. Ставки й записи інших людей бачить лише керівник.', archived: 'закритий',
  rateQ: 'Застосувати нову ставку й до вже зроблених записів?', rateNew: 'Лише для нових записів', ratePast: 'І для старих записів теж',
  remindEvery: 'Нагадування про перерву', off: 'Вимк.', brk: 'Тривалість перерви', sound: 'Звук', notif: 'Спливні повідомлення', notifOn: 'Увімкнути', notifDone: 'Увімкнено', account: 'Акаунт', logout: 'Вийти', wipe: 'Видалити всі мої дані', wipeX: 'Проєкти, де ви керівник, буде видалено для всіх. Ваші години в чужих проєктах лишаться у звітах керівників.',
  import: 'Перенести мої старі записи', importX: 'Ви користувалися фікусом без акаунта. Перенести ті записи у ваш акаунт?', importDone: (p, e) => `Перенесено проєктів: ${p}, записів: ${e}.`, importTeams: (n) => ` Спільні проєкти (${n}) лишаються доступні за старим посиланням.`, importLink: 'Старе особисте посилання',
  invited: (p, o) => `${o} запрошує вас до «${p}»`, join: 'Приєднатися', joinT: 'Приєднатися до проєкту?', joinX: (p, o) => `«${p}», керівник — ${o}. Керівник бачитиме ваші години в цьому проєкті.`, joined: (p) => `Ви в проєкті «${p}»`, badInvite: 'Це запрошення вже не діє. Попросіть у керівника нове посилання.',
  offline: 'Немає зв’язку. Записи збережено на цьому пристрої, надішлемо пізніше.', err: 'Щось пішло не так. Спробуйте ще раз.', h: 'год', m: 'хв', by: 'Інструмент ГО «ПроМедіа»', sum: 'Сума', saved: 'Збережено',
  title: 'Редакційний фікус', full: 'Редакційний фікус: облік робочого часу',
  csvHead: ['Дата', 'Початок', 'Кінець', 'Хвилини', 'Проєкт', 'Людина', 'Нотатка', 'Ставка', 'Сума'],
};

const $ = (id) => document.getElementById(id);
const M = $('main');
const HOME = EN ? 'https://promedia.report/en/' : 'https://promedia.report/';
const LOC = EN ? 'en-GB' : 'uk';
const CURS = ['₴', '€', '$', '£', 'zł'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const hm = (ms) => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return h ? `${h} ${T.h} ${pad(m % 60)} ${T.m}` : `${m} ${T.m}`; };
const clockOf = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const hhmm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const dkey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const dshort = (t) => new Date(t).toLocaleDateString(LOC);
const money = (v, cur) => (Math.round(v * 100) / 100).toLocaleString(LOC) + ' ' + cur;
const rateOf = (v) => parseFloat(String(v || '').replace(',', '.')) || 0;
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: (k) => { try { localStorage.removeItem(k); } catch (e) {} } };
const ICON_REP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
const ICON_SET = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg>';

// ——— Сервер ———
class Login extends Error {}
async function api(path, opt = {}) {
  const r = await fetch('/api/' + path, { method: opt.method || (opt.body ? 'POST' : 'GET'), headers: opt.body ? { 'content-type': 'application/json' } : {}, body: opt.body ? JSON.stringify(opt.body) : undefined, credentials: 'same-origin' });
  if (r.status === 401) throw new Login();
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'http'); e.status = r.status; throw e; }
  return j;
}
// Незбережені записи чекають у черзі, доки не буде зв’язку.
const OUT = 'ficus-out';
const outbox = () => { try { return JSON.parse(ls.get(OUT)) || []; } catch (e) { return []; } };
async function flush() {
  const q = outbox(); if (!q.length) return true;
  const left = [];
  for (const it of q) { try { await api(`projects/${it.pid}/entries`, { body: { ops: it.ops } }); } catch (e) { if (e instanceof Login) throw e; if (e.status && e.status < 500) continue; left.push(it); } }
  ls.set(OUT, JSON.stringify(left));
  return !left.length;
}
async function push(pid, ops) {
  const q = outbox(); q.push({ pid, ops }); ls.set(OUT, JSON.stringify(q));
  try { if (!(await flush())) toast(T.offline); } catch (e) { if (e instanceof Login) return showLogin(); toast(T.offline); }
}

// ——— Стан ———
let me = null, todayData = [], view = 'timer', notice = '';
const S = () => me.settings, R = () => me.run;
const proj = (id) => me.projects.find((p) => p.id === id);
const active = () => me.projects.filter((p) => !p.arch);
async function saveSettings() { try { await api('me', { method: 'PUT', body: { settings: me.settings } }); } catch (e) { if (e instanceof Login) showLogin(); } }
async function saveRun() { try { await api('me', { method: 'PUT', body: { run: me.run } }); } catch (e) { if (e instanceof Login) showLogin(); } }
const dayStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
async function loadToday() { todayData = (await api(`mine?from=${dayStart()}&to=${dayStart() + 864e5}`)).projects; }
function todayTotals() {
  const by = {};
  for (const p of todayData) for (const it of p.items) by[p.id] = (by[p.id] || 0) + it.ms;
  for (const it of outbox()) for (const [, v] of it.ops) if (v && v.start >= dayStart() && !todayData.some((p) => p.id === it.pid && p.items.some((x) => x.start === v.start))) by[it.pid] = (by[it.pid] || 0) + v.ms;
  const r = me && R(); if (r && r.seg) by[r.pid] = (by[r.pid] || 0) + (Date.now() - r.seg);
  return by;
}

// ——— Фікус — між іншим: підростає, коли в перерві його поливають (Андрій, 02.01.2027). Рахуємо поливи за сьогодні на цьому пристрої:
// 0 — живець, 1 — трохи більший, 2–3 — ще більший, 4 і більше — найбільший. Завтра все спочатку.
function watered() { try { const w = JSON.parse(ls.get('ficus-water')) || {}; return w.d === dkey(Date.now()) ? w.n || 0 : 0; } catch (e) { return 0; } }
function addWater() { ls.set('ficus-water', JSON.stringify({ d: dkey(Date.now()), n: watered() + 1 })); }
function grow() {
  const w = watered(), n = w < 1 ? 0 : w < 2 ? 1 : w < 4 ? 2 : 3;
  document.querySelectorAll('.set').forEach((e, i) => {
    if (i === n) e.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
    e.classList.toggle('on', i === n);
  });
}
function water() {
  const st = $('stage'), box = $('drops');
  for (let i = 0; i < 24; i++) { const d = document.createElement('i'); const y = 14 + Math.random() * 30; d.style.left = (40 + Math.random() * 20) + '%'; d.style.top = y + '%'; d.style.setProperty('--d', (66 - y) * st.clientHeight / 100 + 'px'); d.style.animationDelay = Math.random() * 0.8 + 's'; box.appendChild(d); setTimeout(() => d.remove(), 2200); }
  $('soil').classList.add('on'); setTimeout(() => $('soil').classList.remove('on'), 2500);
}

// ——— Звук і повідомлення ———
let AC = null;
function tone(f, t0, d, v) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.05); }
function beep(kind) {
  if (!S().sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); const t = AC.currentTime; (kind === 'end' ? [784, 659, 523, 784] : [523, 659, 784]).forEach((f, i) => tone(f, t + i * 0.15, 0.45, 0.12)); } catch (e) {}
}
function notify(title, body) {
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  try { if (document.hidden && window.Notification && Notification.permission === 'granted') new Notification(title, { body, icon: '/favicon.svg' }); } catch (e) {}
}
let toastT;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3500); }

// ——— Картки (діалоги) ———
let cardDone = null;
function card(html, onSubmit) {
  $('card').innerHTML = html; $('modal').classList.add('on'); cardDone = onSubmit || null;
  const f = $('card').querySelector('input,select,button'); if (f) f.focus();
}
function closeCard() { $('modal').classList.remove('on'); cardDone = null; }
async function finishCard(btn) { const f = cardDone; if (!f) return closeCard(); const keep = await f(new FormData($('card')), btn); if (keep !== true && cardDone === f) closeCard(); }
$('card').addEventListener('submit', (e) => { e.preventDefault(); finishCard(e.submitter); });
$('card').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; e.preventDefault(); if (b.dataset.x === 'close') closeCard(); else finishCard(b); });
$('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeCard(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
const confirmCard = (title, text, btn, fn, danger = true) => card(`<h2 id="ct">${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button type="button" data-x="close">${esc(T.cancel)}</button><button class="${danger ? 'danger' : 'ok'}">${esc(btn)}</button></div>`, fn);

// ——— Вхід ———
function showLogin(msg) {
  me = null; grow(); document.title = T.full;
  M.innerHTML = `<div class="login"><h1>${esc(T.hello)}</h1><p class="sub">${esc(T.title)} — ${esc(T.tag.toLowerCase())}</p>
    ${msg ? `<p class="warn">${esc(msg)}</p>` : ''}
    <button class="go" id="in" aria-describedby="same">${esc(T.go)}</button><p class="sub" id="same" style="font-size:14px">${esc(T.login)}. ${esc(T.same)}</p>
    <ul>${T.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
    <a class="by" href="${HOME}">${esc(T.by)}</a></div>`;
  $('in').onclick = async () => {
    try { const r = await fetch('/auth/login', { redirect: 'manual' }); if (r.status === 503) return showLogin(T.loginOff); } catch (e) {}
    location.href = '/auth/login?return=' + encodeURIComponent(location.pathname);
  };
}

// ——— Перший проєкт і команда ———
function showFirst() {
  M.innerHTML = `<h1>${esc(T.first)}</h1><p class="sub">${esc(T.firstSub)}</p>
    <form class="box stack" id="mk" style="margin-top:14px"><label><p class="lbl">${esc(T.pname)}</p><input name="n" maxlength="60" required></label>
    <label><p class="lbl">${esc(T.rate)}</p><div class="row"><input name="r" inputmode="decimal" placeholder="0"><select name="c" style="flex:0 0 90px">${CURS.map((c) => `<option${c === S().cur ? ' selected' : ''}>${c}</option>`).join('')}</select></div></label>
    <button class="go">${esc(T.create)}</button></form>`;
  $('mk').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    try {
      const r = await api('projects', { body: { name: f.get('n'), rate: rateOf(f.get('r')), cur: f.get('c') } });
      me.projects.push({ id: r.id, name: String(f.get('n')).trim(), role: 'admin' }); me.settings.pid = r.id; me.settings.cur = f.get('c'); saveSettings();
      showTeamStep(r.id, r.link);
    } catch (x) { if (x instanceof Login) return showLogin(); toast(T.err); }
  };
}
function inviteBox(link) {
  return `<p>${esc(T.linkTxt)}</p><div class="copy"><input readonly value="${esc(link)}" id="lnk" aria-label="${esc(T.invite)}"><button type="button" id="cp">${esc(T.copy)}</button></div>
    <form class="row" id="ml" style="margin-top:10px"><input name="e" type="email" placeholder="${esc(T.email)}" aria-label="${esc(T.email)}" required><button style="flex:0 0 auto">${esc(T.send)}</button></form>`;
}
function bindInvite(pid, after) {
  $('cp').onclick = async () => { try { await navigator.clipboard.writeText($('lnk').value); toast(T.copied); } catch (e) { $('lnk').select(); } };
  $('ml').onsubmit = async (e) => {
    e.preventDefault(); const email = new FormData(e.target).get('e');
    try { const r = await api(`projects/${pid}`, { body: { op: 'mail', email } }); toast(r.mailed ? `${T.sent} ${email}` : T.notSent); e.target.reset(); if (after) after(); } catch (x) { if (x instanceof Login) return showLogin(); toast(T.err); }
  };
}
function showTeamStep(pid, link) {
  M.innerHTML = `<h1>${esc(T.who)}</h1><p class="sub">${esc(proj(pid).name)}</p>
    <div class="row" style="margin:14px 0"><button class="ok" id="solo">${esc(T.alone)}</button><button id="tm">${esc(T.withTeam)}</button></div>
    <div class="box" id="inv" hidden>${inviteBox(link)}<button class="go" id="fin" style="margin-top:14px">${esc(T.done)}</button></div>`;
  $('solo').onclick = () => { view = 'timer'; render(); };
  $('tm').onclick = () => { $('inv').hidden = false; bindInvite(pid); $('fin').onclick = () => { view = 'timer'; render(); }; };
}

// ——— Таймер ———
function segEnd(now) { // записати поточний відрізок у проєкт
  const r = R(); if (!r || !r.seg) return;
  const ms = now - r.seg;
  if (ms >= 60000) push(r.pid, [['e' + r.seg, { start: r.seg, ms, note: r.note || '' }]]);
}
function startWork(pid) {
  const now = Date.now(); me.run = { pid, start: now, seg: now, brk: 0, note: '' }; me.settings.pid = pid; asked = 0; notice = '';
  saveRun(); saveSettings(); beep('start'); askNotif(); render();
}
function stopWork(at) { segEnd(at || Date.now()); me.run = null; asked = 0; saveRun(); render(); setTimeout(refreshToday, 800); }
function switchTo(pid) {
  const r = R(); me.settings.pid = pid; saveSettings();
  if (!r) return render();
  if (r.pid === pid) return;
  if (!r.seg) { r.pid = pid; saveRun(); return render(); } // у перерві — просто змінюємо проєкт
  const now = Date.now(); segEnd(now); r.pid = pid; r.seg = now; r.note = ''; saveRun(); render();
}
function startBreak() {
  const r = R(); if (!r) return; const now = Date.now(); segEnd(now);
  r.seg = 0; r.brk = now + S().brk * MIN; asked = 0; saveRun(); addWater(); render(); water(); setTimeout(refreshToday, 800);
}
function endBreak() { const r = R(); if (!r) return; const now = Date.now(); r.seg = now; r.start = now; r.brk = 0; r.note = ''; saveRun(); render(); }
let askedNotif = false;
function askNotif() { if (askedNotif) return; askedNotif = true; try { if (window.Notification && Notification.permission === 'default' && !ls.get('ficus-ntf')) { ls.set('ficus-ntf', '1'); Notification.requestPermission(); } } catch (e) {} }

function renderTimer() {
  const r = R(), pid = (r && r.pid) || (proj(S().pid) && !proj(S().pid).arch ? S().pid : (active()[0] || {}).id), p = proj(pid);
  const tot = todayTotals(), all = Object.values(tot).reduce((a, b) => a + b, 0);
  grow();
  const chips = active().map((x) => `<button class="chip" data-p="${x.id}" aria-pressed="${x.id === pid}">${esc(x.name)}</button>`).join('') + `<button class="chip add" id="np">${esc(T.newProj)}</button>`;
  const inv = (me.invites || []).map((i) => `<div class="warn row" style="margin-bottom:10px"><span style="flex:3">${esc(T.invited(i.name, i.owner))}</span><button class="ok" data-join="${esc(i.pid)}.${esc(i.invite)}" style="flex:0 0 auto">${esc(T.join)}</button></div>`).join('');
  const onBrk = r && !r.seg;
  M.innerHTML = `<div class="hdr"><div><h1>${esc(T.title)}</h1><p class="sub">${esc(me.user.name || '')}</p></div>
    <div class="r"><button class="ic" id="rep" aria-label="${esc(T.report)}" title="${esc(T.report)}">${ICON_REP}</button><button class="ic" id="gear" aria-label="${esc(T.settings)}" title="${esc(T.settings)}">${ICON_SET}</button></div></div>
    ${notice ? `<p class="warn">${esc(notice)}</p>` : ''}${inv}
    <section class="box">
      <p class="lbl">${onBrk ? esc(T.breakOn) : r ? esc(p ? p.name : '') : esc(T.idle)}</p>
      <div class="clock" id="clk" role="timer">${onBrk ? clockOf(r.brk - Date.now()) : r ? clockOf(Date.now() - r.seg) : '00:00:00'}</div>
      <p class="state">${r && !onBrk && p ? esc(T.working(p.name, hhmm(r.seg))) : ''}</p>
      <div class="chips" role="group" aria-label="${esc(T.project)}">${chips}</div>
      ${r && !onBrk ? `<input id="note" maxlength="200" placeholder="${esc(T.note)}" aria-label="${esc(T.note)}" value="${esc(r.note || '')}" style="margin-bottom:10px">` : ''}
      ${onBrk ? `<button class="go" id="back">${esc(T.back)}</button><button id="fin" style="width:100%;margin-top:8px">${esc(T.stop)}</button>` : r ? `<button class="go stop" id="go">${esc(T.stop)}</button>` : `<button class="go" id="go" ${p ? '' : 'disabled'}>${esc(T.start)}</button>`}
    </section>
    <section class="box"><h2>${esc(T.today)}</h2><ul class="today">${me.projects.filter((x) => tot[x.id]).map((x) => `<li><span>${esc(x.name)}</span><b>${hm(tot[x.id])}</b></li>`).join('') || '<li><span class="sub">—</span></li>'}</ul>
      <div class="total"><span>${esc(T.all)}</span><b id="tt">${hm(all)}</b></div>
      <div class="row" style="margin-top:12px"><button id="rep2">${esc(T.report)}</button>${p ? `<button id="tmb">${esc(T.team)}</button>` : ''}</div></section>
    <a class="by" href="${HOME}">${esc(T.by)}</a>`;
  M.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => switchTo(b.dataset.p)));
  M.querySelectorAll('[data-join]').forEach((b) => (b.onclick = () => joinFlow(b.dataset.join)));
  $('np').onclick = newProject;
  $('rep').onclick = $('rep2').onclick = () => { view = 'report'; render(); };
  $('gear').onclick = () => { view = 'settings'; render(); };
  if ($('tmb')) $('tmb').onclick = () => { view = 'project:' + pid; render(); };
  if ($('go')) $('go').onclick = () => (R() ? stopWork() : startWork(pid));
  if ($('back')) $('back').onclick = endBreak;
  if ($('fin')) $('fin').onclick = () => { me.run = null; saveRun(); render(); }; // у перерві відрізок уже записано
  if ($('note')) { let t; $('note').oninput = (e) => { R().note = e.target.value; clearTimeout(t); t = setTimeout(saveRun, 800); }; }
}
function newProject() {
  card(`<h2 id="ct">${esc(T.create)}</h2><div class="stack"><label><p class="lbl">${esc(T.pname)}</p><input name="n" maxlength="60" required></label>
    <label><p class="lbl">${esc(T.rate)}</p><input name="r" inputmode="decimal" placeholder="0"></label></div>
    <div class="row"><button type="button" data-x="close">${esc(T.cancel)}</button><button class="ok">${esc(T.create)}</button></div>`, async (f) => {
    try {
      const r = await api('projects', { body: { name: f.get('n'), rate: rateOf(f.get('r')), cur: S().cur } });
      me.projects.push({ id: r.id, name: String(f.get('n')).trim(), role: 'admin' }); switchTo(r.id);
    } catch (x) { if (x instanceof Login) return showLogin(); toast(T.err); }
  });
}

// ——— Нагадування (помодоро): кожні N хвилин безперервної роботи ———
let asked = 0;
function remindCheck(now) {
  const r = R(); if (!r) return;
  if (!r.seg) { // перерва
    if (r.brk && now >= r.brk) {
      r.brk = 0; saveRun(); beep('end'); notify(T.breakEnd, T.resume(proj(r.pid)?.name || ''));
      card(`<h2 id="ct">${esc(T.breakEnd)}</h2><div class="stack"><button class="go" data-x="go">${esc(T.resume(proj(r.pid)?.name || ''))}</button><button data-x="stop">${esc(T.finish)}</button></div>`, (f, b) => { if (b?.dataset.x === 'stop') { me.run = null; saveRun(); render(); } else endBreak(); });
    }
    return;
  }
  if (asked && now - asked > 15 * MIN) { // немає відповіді 15 хвилин — таймер забули: зупиняємо на часі нагадування
    closeCard(); const at = asked; asked = 0; notice = T.autoStop; stopWork(at); return;
  }
  const every = S().remind;
  if (!every || asked || ls.get('ficus-mute') === dkey(now)) return;
  if (now - r.start >= every * MIN) {
    asked = now; beep('end'); notify(T.remindT(every), T.remindX);
    card(`<h2 id="ct">${esc(T.remindT(Math.round((now - r.start) / MIN)))}</h2><p>${esc(T.remindX)}</p>
      <div class="stack"><button class="ok" data-x="brk">${esc(T.breakBtn(S().brk))}</button><button data-x="more">${esc(T.snooze)}</button><button data-x="fin">${esc(T.finish)}</button><button class="link" data-x="mute">${esc(T.mute)}</button></div>`, (f, b) => {
      const x = b?.dataset.x; asked = 0;
      if (x === 'brk') startBreak();
      else if (x === 'fin') stopWork();
      else if (x === 'mute') ls.set('ficus-mute', dkey(Date.now()));
      else { r.start = Date.now() - Math.max(0, every - 10) * MIN; saveRun(); }
    });
  }
}
function tick() {
  if (!me) return;
  const now = Date.now(), r = R();
  if (view === 'timer' && $('clk')) {
    if (r && !r.seg && r.brk) $('clk').textContent = clockOf(r.brk - now);
    else if (r && r.seg) $('clk').textContent = clockOf(now - r.seg);
    if ($('tt')) $('tt').textContent = hm(Object.values(todayTotals()).reduce((a, b) => a + b, 0));
  }
  remindCheck(now);
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) { tick(); sync(); } });

// ——— Звіти: усі проєкти разом або один проєкт ———
let per = 'week', off = 0, scope = 'all';
function range() {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (per === 'day') d.setDate(d.getDate() + off);
  if (per === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7);
  if (per === 'month') { d.setDate(1); d.setMonth(d.getMonth() + off); }
  const from = d.getTime(), e = new Date(d);
  if (per === 'day') e.setDate(e.getDate() + 1); else if (per === 'week') e.setDate(e.getDate() + 7); else e.setMonth(e.getMonth() + 1);
  return [from, e.getTime()];
}
function perLabel([a, b]) {
  const f = (t, y) => new Date(t).toLocaleDateString(LOC, { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}) });
  if (per === 'day') return f(a, true);
  if (per === 'month') return new Date(a).toLocaleDateString(LOC, { month: 'long', year: 'numeric' });
  return `${f(a)} — ${f(b - 1, true)}`;
}
function rowsOf(d) { // рядки для списку й таблиці
  if (d.all) return d.projects.flatMap((p) => p.items.map((x) => ({ ...x, pid: p.id, project: p.name, cur: p.cur, person: me.user.name, own: true })));
  const names = Object.fromEntries((d.members || []).map((m) => [m.id, m.name]));
  return d.items.map((x) => ({ ...x, pid: d.id, project: d.name, cur: d.cur, person: d.members ? names[x.m] || '—' : me.user.name, own: !d.members || x.m === me.user.sub }));
}
async function renderReport() {
  const close = () => { view = 'timer'; render(); };
  M.innerHTML = `<div class="hdr"><h1>${esc(T.report)}</h1><button id="x">${esc(T.close)}</button></div><p class="loading">…</p>`;
  $('x').onclick = close;
  let d;
  const [a, b] = range();
  try { d = scope === 'all' ? { all: true, ...(await api(`mine?from=${a}&to=${b}`)) } : await api(`projects/${scope}?from=${a}&to=${b}`); }
  catch (e) { if (e instanceof Login) return showLogin(); if (e.status === 403) { scope = 'all'; return renderReport(); } toast(T.err); return; }
  const rows = rowsOf(d).sort((x, y) => y.start - x.start), total = rows.reduce((s, x) => s + (x.del ? 0 : x.ms), 0);
  const admin = !d.all && d.role === 'admin', showMoney = d.all || admin;
  const groups = {};
  for (const x of rows) if (!x.del) { const k = admin ? x.person : x.project; groups[k] = groups[k] || { ms: 0, sum: 0, cur: x.cur }; groups[k].ms += x.ms; if (x.rate) groups[k].sum += (x.ms / 36e5) * x.rate; }
  const max = Math.max(1, ...Object.values(groups).map((g) => g.ms));
  const who = (id) => (d.members || []).find((m) => m.id === id)?.name || '—';
  M.innerHTML = `<div class="hdr"><h1>${esc(T.report)}</h1><button id="x">${esc(T.close)}</button></div>
    <label><p class="lbl">${esc(T.scope)}</p><select id="sc"><option value="all">${esc(T.all)}</option>${me.projects.map((p) => `<option value="${p.id}"${p.id === scope ? ' selected' : ''}>${esc(p.name)}${p.arch ? ' (' + esc(T.archived) + ')' : ''}</option>`).join('')}</select></label>
    <div class="seg" style="margin-top:10px">${['day', 'week', 'month'].map((v) => `<button data-v="${v}" aria-pressed="${v === per}">${esc(T[v])}</button>`).join('')}</div>
    <div class="nav"><button id="pv" aria-label="${esc(T.prev)}">‹</button><span>${esc(perLabel([a, b]))}</span><button id="nx" aria-label="${esc(T.next)}" ${off >= 0 ? 'disabled' : ''}>›</button></div>
    <section class="box"><p class="big">${hm(total)}</p><p class="sub">${esc(T.sessions(rows.filter((x) => !x.del).length))}</p>
      ${!d.all && !admin ? `<p class="sub">${esc(T.inProj(hm(d.totalMs || 0), d.people || 1))}</p><p class="sub" style="font-size:14px">${esc(T.memberView)}</p>` : ''}
      <div class="bars">${Object.entries(groups).sort((x, y) => y[1].ms - x[1].ms).map(([k, g]) => `<div><span>${esc(k)}</span><span>${hm(g.ms)}</span>${showMoney && g.sum ? `<small>${esc(T.sum)}: ${money(g.sum, g.cur)}</small>` : ''}<i style="width:${Math.max(3, g.ms / max * 100)}%"></i></div>`).join('')}</div>
      <div class="row"><button id="add">${esc(T.add)}</button><button id="csv" ${rows.length ? '' : 'disabled'}>${esc(T.csv)}</button></div></section>
    <section class="box"><ul class="list">${rows.map((x, i) => `<li${x.del ? ' class="del"' : ''}><span>${esc(admin ? x.person : x.project)}${x.note ? ' · ' + esc(x.note) : ''}<br><small>${dshort(x.start)} · ${hhmm(x.start)}–${hhmm(x.start + x.ms)}${x.manual ? ' · ✎' : ''}${x.del ? ' · ' + esc(T.deleted) : ''}</small></span><span>${hm(x.ms)}${x.own && !x.del ? `<br><button data-e="${i}">${esc(T.edit)}</button>` : ''}</span></li>`).join('') || `<li><span class="sub">${esc(T.noData)}</span></li>`}</ul></section>
    ${admin && d.log && d.log.length ? `<section class="box"><h2>${esc(T.changes)}</h2><ul class="list">${d.log.map((l) => `<li><span>${esc(who(l.m))} · ${dshort(l.start)} ${hhmm(l.start)}<br><small>${l.h.map((h) => `${new Date(h.at).toLocaleString(LOC, { dateStyle: 'short', timeStyle: 'short' })}: ${esc(T.was)} ${hm(h.ms)}${h.note ? ' «' + esc(h.note) + '»' : ''}${h.act === 'del' ? ' · ' + esc(T.deleted) : ''}`).join('<br>')}</small></span><span>${hm(l.ms)}</span></li>`).join('')}</ul></section>` : ''}`;
  $('x').onclick = close;
  $('sc').onchange = (e) => { scope = e.target.value; renderReport(); };
  M.querySelectorAll('[data-v]').forEach((btn) => (btn.onclick = () => { per = btn.dataset.v; off = 0; renderReport(); }));
  $('pv').onclick = () => { off--; renderReport(); };
  $('nx').onclick = () => { if (off < 0) { off++; renderReport(); } };
  $('add').onclick = () => editEntry(null);
  $('csv').onclick = () => downloadCsv(rows, showMoney, a);
  M.querySelectorAll('[data-e]').forEach((btn) => (btn.onclick = () => editEntry(rows[+btn.dataset.e])));
}
function editEntry(x) {
  const projects = active(), pidDef = x ? x.pid : scope !== 'all' ? scope : S().pid || (projects[0] || {}).id;
  const start = x ? new Date(x.start) : new Date(Date.now() - 3600e3);
  card(`<h2 id="ct">${esc(x ? T.edit : T.add)}</h2><div class="stack">
    ${x ? '' : `<label><p class="lbl">${esc(T.project)}</p><select name="p">${projects.map((p) => `<option value="${p.id}"${p.id === pidDef ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`}
    <div class="row"><label><p class="lbl">${esc(T.date)}</p><input name="d" type="date" required value="${dkey(start)}"></label><label><p class="lbl">${esc(T.from)}</p><input name="t" type="time" required value="${hhmm(start)}"></label></div>
    <label><p class="lbl">${esc(T.mins)}</p><input name="m" type="number" min="1" max="1440" required value="${x ? Math.round(x.ms / 60000) : 60}"></label>
    <label><p class="lbl">${esc(T.note)}</p><input name="n" maxlength="200" value="${esc(x ? x.note || '' : '')}"></label></div>
    <div class="row"><button type="button" data-x="close">${esc(T.cancel)}</button>${x ? `<button type="button" class="danger" data-x="del">${esc(T.del)}</button>` : ''}<button class="ok">${esc(T.save)}</button></div>`, async (f, b) => {
    const pid = x ? x.pid : f.get('p');
    if (b?.dataset.x === 'del') { await push(pid, [[x.k, null]]); renderReport(); refreshToday(); return; }
    const [y, mo, dd] = String(f.get('d')).split('-').map(Number), [hh, mi] = String(f.get('t')).split(':').map(Number);
    const st = new Date(y, mo - 1, dd, hh, mi).getTime(), ms = Math.min(1440, Math.max(1, +f.get('m'))) * 60000;
    await push(pid, [[x ? x.k : 'e' + st, { start: st, ms, note: String(f.get('n') || ''), manual: true }]]);
    renderReport(); refreshToday();
  });
}
function downloadCsv(rows, withMoney, from) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [T.csvHead.slice(0, withMoney ? 9 : 7).map(q).join(';')];
  for (const x of rows.slice().reverse()) if (!x.del) {
    const base = [dkey(x.start), hhmm(x.start), hhmm(x.start + x.ms), Math.round(x.ms / 60000), x.project, x.person, x.note || ''];
    if (withMoney) base.push(x.rate || '', x.rate ? Math.round((x.ms / 36e5) * x.rate * 100) / 100 + ' ' + x.cur : '');
    lines.push(base.map(q).join(';'));
  }
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ficus-${dkey(from)}.csv`; document.body.appendChild(a); a.click(); a.remove();
}

// ——— Проєкт і команда ———
async function renderProject(pid) {
  const close = () => { view = 'timer'; render(); };
  M.innerHTML = `<div class="hdr"><h1>${esc(proj(pid)?.name || '')}</h1><button id="x">${esc(T.close)}</button></div><p class="loading">…</p>`;
  $('x').onclick = close;
  let d;
  try { d = await api(`projects/${pid}?from=${dayStart()}&to=${dayStart() + 864e5}`); }
  catch (e) { if (e instanceof Login) return showLogin(); me.projects = me.projects.filter((p) => p.id !== pid); return close(); }
  const op = async (body, msg) => { try { const r = await api(`projects/${pid}`, { body }); if (msg) toast(msg); return r; } catch (e) { if (e instanceof Login) showLogin(); else toast(T.err); return null; } };
  const p = proj(pid); if (p) Object.assign(p, { name: d.name, arch: d.arch, role: d.role });
  if (d.role !== 'admin') {
    M.innerHTML = `<div class="hdr"><div><h1>${esc(d.name)}</h1><p class="sub">${esc(T.owner)}: ${esc(d.owner)}</p></div><button id="x">${esc(T.close)}</button></div>
      <section class="box"><p>${esc(T.memberView)}</p><button class="danger" id="lv">${esc(T.leave)}</button></section>`;
    $('x').onclick = close;
    $('lv').onclick = () => confirmCard(T.leave, T.leaveX, T.leave, async () => {
      if (R() && R().pid === pid) stopWork();
      if (await op({ op: 'leave' })) { me.projects = me.projects.filter((q) => q.id !== pid); close(); }
    });
    return;
  }
  const act = d.members.filter((m) => !m.off);
  M.innerHTML = `<div class="hdr"><div><h1>${esc(d.name)}</h1><p class="sub">${esc(T.owner)}${d.arch ? ' · ' + esc(T.archived) : ''}</p></div><button id="x">${esc(T.close)}</button></div>
    <section class="box stack"><form class="row" id="rn"><input name="n" maxlength="60" value="${esc(d.name)}" aria-label="${esc(T.pname)}" required><button style="flex:0 0 auto">${esc(T.rename)}</button></form>
      <form class="row" id="df"><label style="flex:2"><p class="lbl">${esc(T.defRate)}</p><input name="r" inputmode="decimal" value="${d.def || ''}" placeholder="0"></label><label style="flex:1"><p class="lbl">${esc(T.cur)}</p><select name="c">${CURS.map((c) => `<option${c === d.cur ? ' selected' : ''}>${c}</option>`).join('')}</select></label><button style="flex:0 0 auto;align-self:flex-end">${esc(T.save)}</button></form></section>
    ${d.arch ? '' : `<section class="box"><h2>${esc(T.invite)}</h2>${inviteBox(d.link)}<button class="link" id="nl" style="margin-top:8px">${esc(T.newLink)}</button>
      ${d.pending.length ? `<p class="lbl" style="margin-top:12px">${esc(T.pending)}</p><ul class="list">${d.pending.map((x) => `<li><span>${esc(x.email)}</span><span><button data-um="${esc(x.email)}">${esc(T.remove)}</button></span></li>`).join('')}</ul>` : ''}</section>`}
    <section class="box"><h2>${esc(T.members)} (${act.length})</h2>${act.map((m) => `<div class="member"><span>${esc(m.name)}<small>${esc(m.email || '')} · ${esc(m.role === 'admin' ? T.owner : T.member)}</small></span>
      <input data-rate="${esc(m.id)}" inputmode="decimal" value="${m.rate || ''}" placeholder="${esc(d.cur)}/${esc(T.h)}" aria-label="${esc(T.rate)}: ${esc(m.name)}">${m.role === 'admin' ? '<span></span>' : `<button data-rm="${esc(m.id)}">${esc(T.remove)}</button>`}</div>`).join('')}</section>
    <section class="box stack">${d.arch ? `<button id="ro">${esc(T.reopen)}</button>` : `<button id="ar">${esc(T.arch)}</button><p class="sub" style="font-size:14px;margin:0">${esc(T.archX)}</p>`}<button class="danger" id="dl">${esc(T.delProj)}</button></section>`;
  $('x').onclick = close;
  $('rn').onsubmit = async (e) => { e.preventDefault(); const n = String(new FormData(e.target).get('n')).trim(); if (await op({ op: 'rename', name: n })) { if (p) p.name = n; renderProject(pid); } };
  $('df').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); await op({ op: 'def', rate: rateOf(f.get('r')) }); await op({ op: 'cur', cur: f.get('c') }, T.saved); };
  if (!d.arch) {
    bindInvite(pid, () => renderProject(pid));
    $('nl').onclick = () => confirmCard(T.newLink, T.newLinkX, T.newLink, async () => { await op({ op: 'invite' }); renderProject(pid); }, false);
  }
  M.querySelectorAll('[data-um]').forEach((b) => (b.onclick = async () => { await op({ op: 'unmail', email: b.dataset.um }); renderProject(pid); }));
  M.querySelectorAll('[data-rate]').forEach((i) => (i.onchange = () => {
    const rate = rateOf(i.value);
    card(`<h2 id="ct">${esc(T.rate)}: ${rate} ${esc(d.cur)}</h2><p>${esc(T.rateQ)}</p><div class="stack"><button class="ok" data-x="new">${esc(T.rateNew)}</button><button data-x="past">${esc(T.ratePast)}</button></div>`, async (f, b) => { await op({ op: 'rate', m: i.dataset.rate, rate, past: b?.dataset.x === 'past' }, T.saved); });
  }));
  M.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => { await op({ op: 'remove', m: b.dataset.rm }); renderProject(pid); }));
  if ($('ar')) $('ar').onclick = async () => { if (R() && R().pid === pid) stopWork(); await op({ op: 'archive' }); renderProject(pid); };
  if ($('ro')) $('ro').onclick = async () => { await op({ op: 'reopen' }); renderProject(pid); };
  $('dl').onclick = () => confirmCard(T.delProj, T.delProjX, T.del, async () => {
    if (R() && R().pid === pid) { me.run = null; saveRun(); }
    if (await op({ op: 'delete' })) { me.projects = me.projects.filter((q) => q.id !== pid); if (S().pid === pid) { me.settings.pid = ''; saveSettings(); } close(); }
  });
}

// ——— Налаштування ———
function renderSettings() {
  const legacy = ls.get('ficus-timer-id'), notifState = window.Notification ? Notification.permission : 'denied';
  M.innerHTML = `<div class="hdr"><h1>${esc(T.settings)}</h1><button id="x">${esc(T.close)}</button></div>
    <section class="box"><p class="lbl">${esc(T.remindEvery)}</p><div class="seg">${[25, 50, 90, 0].map((v) => `<button data-r="${v}" aria-pressed="${S().remind === v}">${v ? v + ' ' + esc(T.m) : esc(T.off)}</button>`).join('')}</div>
      <p class="lbl">${esc(T.brk)}</p><div class="seg">${[5, 10, 15].map((v) => `<button data-b="${v}" aria-pressed="${S().brk === v}">${v} ${esc(T.m)}</button>`).join('')}</div>
      <div class="row"><label class="row" style="flex:1"><input type="checkbox" id="snd" ${S().sound ? 'checked' : ''} style="width:22px;min-height:22px;flex:0 0 22px"> ${esc(T.sound)}</label>
      ${window.Notification ? `<button id="nt" ${notifState !== 'default' ? 'disabled' : ''}>${esc(T.notif)}: ${esc(notifState === 'granted' ? T.notifDone : T.notifOn)}</button>` : ''}</div></section>
    <section class="box stack"><h2>${esc(T.import)}</h2><p style="margin:0">${esc(T.importX)}</p><input id="ol" aria-label="${esc(T.importLink)}" placeholder="${esc(T.importLink)}" value="${legacy ? 'https://ficus.promedia.report/#k=' + esc(legacy) : ''}"><button id="im">${esc(T.import)}</button></section>
    <section class="box stack"><h2>${esc(T.account)}</h2><p style="margin:0">${esc(me.user.name || '')}<br><span class="sub">${esc(me.user.email || '')}</span></p>
      <button id="lo">${esc(T.logout)}</button><button class="danger" id="wp">${esc(T.wipe)}</button></section>`;
  $('x').onclick = () => { view = 'timer'; render(); };
  M.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { me.settings.remind = +b.dataset.r; saveSettings(); renderSettings(); }));
  M.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { me.settings.brk = +b.dataset.b; saveSettings(); renderSettings(); }));
  $('snd').onchange = (e) => { me.settings.sound = e.target.checked; saveSettings(); };
  if ($('nt')) $('nt').onclick = async () => { try { await Notification.requestPermission(); } catch (e) {} renderSettings(); };
  $('im').onclick = () => importOld(($('ol').value.match(/[a-z0-9]{24}/) || [])[0]);
  $('lo').onclick = async () => { await fetch('/auth/logout', { method: 'POST' }).catch(() => {}); showLogin(); };
  $('wp').onclick = () => confirmCard(T.wipe, T.wipeX, T.del, async () => { try { await api('leave-all', { body: {} }); } catch (e) {} ls.del(OUT); showLogin(); });
}
async function importOld(key) {
  if (!key) return toast(T.err);
  try {
    const r = await api('import', { body: { key } });
    ls.del('ficus-timer-id');
    toast(r.already ? T.importDone(0, 0) : T.importDone(r.projects, r.entries) + (r.teams ? T.importTeams(r.teams) : ''));
    await boot(true);
  } catch (e) { if (e instanceof Login) return showLogin(); toast(T.err); }
}

// ——— Запрошення ———
async function joinFlow(code) {
  const [id, invite] = code.split('.');
  try {
    const p = await api(`join?id=${encodeURIComponent(id)}&invite=${encodeURIComponent(invite)}`);
    confirmCard(T.joinT, T.joinX(p.name, p.owner), T.join, async () => {
      try { const r = await api('join', { body: { id, invite } }); toast(T.joined(r.name)); await boot(true); } catch (e) { toast(T.badInvite); }
    }, false);
  } catch (e) { if (e instanceof Login) return showLogin(); toast(T.badInvite); me.invites = (me.invites || []).filter((i) => i.pid !== id); render(); }
}

// ——— Малювання й старт ———
function render() {
  if (!me) return showLogin();
  if (!me.projects.length) return showFirst();
  if (view === 'report') return renderReport();
  if (view === 'settings') return renderSettings();
  if (view.startsWith('project:')) return renderProject(view.slice(8));
  renderTimer();
}
async function refreshToday() { try { await loadToday(); if (view === 'timer') renderTimer(); } catch (e) { if (e instanceof Login) showLogin(); } }
async function sync() { // інший пристрій міг запустити чи зупинити таймер
  try {
    const u = await api('me');
    if (JSON.stringify(u.run) !== JSON.stringify(me.run) || JSON.stringify(u.projects) !== JSON.stringify(me.projects) || (u.invites || []).length !== (me.invites || []).length) {
      Object.assign(me, u); await loadToday(); if (view === 'timer') renderTimer();
    }
  } catch (e) { if (e instanceof Login) showLogin(); }
}
async function boot(quiet) {
  try {
    me = await api('me');
    await flush().catch(() => {});
    await loadToday();
    if (!quiet && new URLSearchParams(location.search).get('login') === 'failed') { history.replaceState(null, '', location.pathname); notice = T.loginFail; }
    render();
    let j = null; try { j = sessionStorage.getItem('ficus-join'); sessionStorage.removeItem('ficus-join'); } catch (e) {}
    const old = ls.get('ficus-timer-id');
    if (j) joinFlow(j);
    else if (!quiet && old && !(me.imported || []).includes(old)) confirmCard(T.import, T.importX, T.import, () => importOld(old), false);
  } catch (e) {
    if (e instanceof Login) return showLogin(new URLSearchParams(location.search).get('login') === 'failed' ? T.loginFail : '');
    M.innerHTML = `<p class="warn">${esc(T.offline)}</p>`;
  }
}
boot();
// Посилання-запрошення відкрили у вже відкритій вкладці: сторінка не перезавантажується, лише змінюється #.
addEventListener('hashchange', () => { const m = location.hash.match(/^#join=([a-z0-9]+\.[a-z0-9]+)$/); if (!m) return; history.replaceState(null, '', location.pathname); if (me) joinFlow(m[1]); else { try { sessionStorage.setItem('ficus-join', m[1]); } catch (e) {} showLogin(); } });
try { if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('/sw.js'); } catch (e) {}
}
