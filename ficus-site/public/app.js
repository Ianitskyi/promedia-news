// «Редакційний фікус» / Newsroom Ficus — логіка гри.
// Фікус зберігається на сервері (/api/ficus/:id); у браузері лише id свого фікуса й копія стану на випадок, коли немає зв'язку.
// #test у кінці адреси — тестовий режим: окремий фікус лише в цьому браузері, кнопки «+1 день» і «скинути».
{
const EN = location.pathname.startsWith('/en');
const T = EN ? {
  stages: ['Cutting', 'Young ficus', 'Grown ficus', 'Lush ficus'],
  states: ['Thriving', 'Healthy', 'Sad', 'Wilting', 'Drying out', 'Dried out'],
  toGrow: n => `next growth in ${n}`,
  day: n => n ? `Day ${n} of 7` : '0 of 7', done: '7 of 7. The ficus is grown!',
  water: 'Water', watered: 'Watered today', replant: 'Plant a cutting', waterFriend: 'Water a friend’s ficus',
  waiting: 'The ficus is waiting for today’s watering.', next: 'Next watering: tomorrow.',
  missed: 'The ficus misses you. Water it.', dead: 'Sadly, the ficus dried out. Plant a new cutting.',
  grew: s => `The ficus grew! Now it’s a ${s.toLowerCase()}.`, replanted: 'A new cutting is in the pot.',
  offline: 'No connection. Try again in a moment.', friendTag: 'A friend’s ficus',
  share: 'Share', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
  cards: {
    intro: ['1', 'Your newsroom ficus', '<p>For now it’s just a small cutting.</p><p>Water it every day for 7 days in a row to see what happens next.</p>', 'Start'],
    saved: ['✓', 'Today you saved this plant', '<p>It may be virtual, but it says a lot about you.</p>', 'Thank you'],
    grown: ['↑', 'Your ficus got bigger', '<p>Your daily effort pays off the same way.</p><p>Big wins are made of small steps. Keep doing your thing, don’t stop.</p>', 'Next'],
    3: ['3', 'Wow, 3 days in a row!', '<p>You’ve been caring for this virtual plant three days running. Incredible.</p><p>Don’t forget to take care of yourself. A deadline can be moved. Your sleep can’t.</p><p>Only when you’re rested can you write a masterpiece or save the world.</p>', 'Next'],
    4: ['4', 'The ficus and we are grateful for your support', '<p>Kindness always comes back. Today you watered a ficus, tomorrow someone will lend you a shoulder.</p><p>Let’s be kind to each other.</p>', 'Next'],
    5: ['5', 'Consistency is a sign of mastery', '<p>Only a master of their craft moves toward a goal calmly and steadily.</p><p>Be like a samurai who finds happiness in the process.</p>', 'Next'],
    6: ['6', 'The hardest part is the finish', '<p>But if you don’t give up, a second wind comes.</p><p>Remember this when something isn’t working. It will work out.</p><p>One more day and you’ll see what happens next.</p>', 'See you tomorrow'],
    7: ['7', 'You did it!', '<p>You saved a virtual plant. Now you can save real media.</p><p>Find your favourite outlet on the Media Communities Map and subscribe to it.</p><p>Support independent journalism so we can live in a democratic Ukraine.</p>', 'Later'],
    friend: ['✓', 'You watered a friend’s ficus', '<p>Kindness comes back. The owner will see that someone took care of this plant today.</p>', 'Get your own ficus'],
    friendDid: ['♥', 'A friend watered your ficus', '<p>Someone took care of your plant while you were away. Kindness comes back.</p>', 'Nice'],
    whose: ['?', 'Whose ficus is this?', '<p>Open it as your own to keep caring for it on this device, or water it as a friend.</p>', 'It’s mine'],
    share: ['↗', 'Your ficus link', '<p>Open it on another device to keep watering your ficus there. Or send it to a friend so they can water it while you’re away.</p>', 'Close'],
  },
  toMine: 'Go to my ficus', map: 'Find media on the map', mapUrl: 'https://communities.promedia.report/en/', asFriend: 'Water as a friend', copy: 'Copy link', copied: 'Copied!',
  shareText: 'Water my newsroom ficus:',
} : {
  stages: ['Живець', 'Молодий фікус', 'Дорослий фікус', 'Розкішний фікус'],
  states: ['Квітне', 'Здоровий', 'Сумує', 'В’яне', 'Засихає', 'Засох'],
  toGrow: n => `до росту ${n}`,
  day: n => n ? `День ${n} з 7` : '0 з 7', done: '7 з 7. Фікус виріс!',
  water: 'Полити', watered: 'Полито сьогодні', replant: 'Посадити живець', waterFriend: 'Полити фікус друга',
  waiting: 'Фікус чекає на сьогоднішній полив.', next: 'Наступний полив — завтра.',
  missed: 'Фікус сумує без вас. Полийте його.', dead: 'На жаль, фікус засох. Посадіть новий живець.',
  grew: s => `Фікус підріс! Тепер це ${s.toLowerCase()}.`, replanted: 'Новий живець у горщику.',
  offline: 'Немає зв’язку. Спробуйте ще раз за хвилину.', friendTag: 'Фікус друга',
  share: 'Поділитися', soundOn: 'Увімкнути звук', soundOff: 'Вимкнути звук',
  cards: {
    intro: ['1', 'Ваш редакційний фікус', '<p>Поки що це маленький живець.</p><p>Поливайте фікус щодня 7 днів поспіль, щоб побачити, що буде далі.</p>', 'Почати'],
    saved: ['✓', 'Сьогодні ви врятували цю рослину', '<p>І хоча вона віртуальна, це багато що каже про вас.</p>', 'Дякую'],
    grown: ['↑', 'Ваш фікус став більшим', '<p>Так само винагороджуються ваші щоденні зусилля.</p><p>Великі перемоги складаються з маленьких кроків. Робіть своє, не зупиняйтеся.</p>', 'Далі'],
    3: ['3', 'Вау, 3 дні поспіль!', '<p>Ви дбаєте про цю віртуальну рослину вже три дні поспіль. Неймовірно.</p><p>Не забувайте дбати про себе. Дедлайн можна перенести. Ваш сон — ні.</p><p>Лише коли ви в ресурсі, можна написати шедевр або врятувати світ.</p>', 'Далі'],
    4: ['4', 'Ми з фікусом вдячні вам за підтримку', '<p>Добро завжди повертається. Сьогодні ви полили фікус, а завтра хтось підставить вам своє плече.</p><p>Давайте бути добрими одне до одного.</p>', 'Далі'],
    5: ['5', 'Стабільність — ознака майстерності', '<p>Лише майстер своєї справи може неквапно й послідовно йти до своєї мети.</p><p>Будьте як самурай, що знаходить щастя в процесі.</p>', 'Далі'],
    6: ['6', 'Найскладніше — на фініші', '<p>Але якщо ви не склали руки, відкривається друге дихання.</p><p>Згадуйте про це, коли щось не виходить. Усе вийде.</p><p>Ще один день, і ви побачите, що буде далі.</p>', 'До завтра'],
    7: ['7', 'Ви це зробили!', '<p>Ви врятували віртуальну рослину. Тепер можете врятувати реальне медіа.</p><p>Знайдіть улюблене видання на Карті медійних спільнот і підпишіться на нього.</p><p>Підтримуйте незалежну журналістику, щоб жити в демократичній Україні.</p>', 'Пізніше'],
    friend: ['✓', 'Ви полили фікус друга', '<p>Добро повертається. Власник фікуса побачить, що сьогодні хтось подбав про цю рослину.</p>', 'Завести свій фікус'],
    friendDid: ['♥', 'Ваш фікус полив друг', '<p>Хтось подбав про вашу рослину, поки вас не було. Добро повертається.</p>', 'Дякую'],
    whose: ['?', 'Чий це фікус?', '<p>Відкрийте його як свій, щоб далі доглядати з цього пристрою, або полийте як друг.</p>', 'Це мій фікус'],
    share: ['↗', 'Посилання на ваш фікус', '<p>Відкрийте його на іншому пристрої, щоб поливати фікус і там. Або надішліть другові, щоб він полив фікус, поки вас немає.</p>', 'Закрити'],
  },
  toMine: 'До мого фікуса', map: 'Знайти медіа на карті', mapUrl: 'https://communities.promedia.report/', asFriend: 'Полити як друг', copy: 'Скопіювати посилання', copied: 'Скопійовано!',
  shareText: 'Полийте мій редакційний фікус:',
};

const $ = (id) => document.getElementById(id);
const TEST = location.hash === '#test';
const K = TEST ? 'ficus-test' : 'ficus';
const ls = {
  get: (k) => { try { return localStorage.getItem(K + '-' + k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(K + '-' + k, v); } catch (e) {} },
};
const STAGES = [0, 2, 4, 7];
const stage = (w) => STAGES.reduce((a, n, i) => (w >= n ? i : a), 0);
const pad = (n) => String(n).padStart(2, '0');
let off = TEST ? Number(ls.get('off') || 0) : 0;
const today = () => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const toT = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const diff = (a, b) => Math.round((toT(a) - toT(b)) / 864e5);
const shift = (s, n) => new Date(toT(s) + n * 864e5).toISOString().slice(0, 10);
const health = (s) => { const d = diff(today(), s.lastWater); return Math.max(0, Math.min(100, s.hAt - (d >= 2 ? 25 * (d - 1) : 0))); };
const since = (s) => diff(today(), s.lastWater);

// ——— Сховище: на сервері або (у тестовому режимі) лише в браузері ———
const local = {
  fresh: () => ({ hAt: 80, lastWater: shift(today(), -1), streak: 0, best: 0, waters: 0, friendWaters: 0 }),
  water(s) {
    const d = since(s); if (d <= 0) return { s, already: true };
    const h = health(s); if (h <= 0) return { s, dead: true };
    s.streak = d === 1 ? s.streak + 1 : 1; s.best = Math.max(s.best, s.streak); s.hAt = Math.min(100, h + 30); s.lastWater = today(); s.waters++;
    return { s };
  },
  replant(s) { return { s: Object.assign(local.fresh(), { best: s.best, hAt: 60 }) }; },
};
async function api(path, body) {
  const r = await fetch('/api/ficus' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 201) { const e = new Error('api'); e.status = r.status; throw e; }
  return r.json();
}

let id = null, s = null, friend = false;

// ——— Малювання ———
function draw() {
  if (!s) return;
  const h = health(s), st = stage(s.waters);
  let k = ['s1', 's2', 's3', 's4'][st], f = '';
  if (h < 40) k += 'w';
  if (h <= 0) f = 'dead'; else if (h < 60 && k !== 's3w') f = 'sad';
  document.querySelectorAll('.set').forEach((e) => {
    const on = e.dataset.k === k;
    if (on && !e.dataset.loaded) { e.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; }); e.dataset.loaded = 1; }
    e.classList.toggle('on', on); e.classList.remove('sad', 'dead'); if (on && f) e.classList.add(f);
  });
  $('st').textContent = friend ? T.friendTag : T.states[h >= 85 ? 0 : h >= 60 ? 1 : h >= 40 ? 2 : h >= 20 ? 3 : h > 0 ? 4 : 5];
  $('lv').textContent = STAGES[st + 1] !== undefined ? `${T.stages[st]} · ${T.toGrow(STAGES[st + 1] - s.waters)}` : T.stages[st];
  const hp = $('hp'); hp.style.width = Math.max(4, h) + '%'; hp.style.background = h >= 60 ? '#6CC46F' : h >= 30 ? '#E0B43C' : '#D2643A';
  const sd = since(s) >= 2 ? 0 : s.streak, n = Math.min(sd, 7);
  $('dots').innerHTML = Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('');
  $('pt').textContent = sd >= 7 ? T.done : T.day(n);
  const w = s.lastWater === today();
  $('water').textContent = h <= 0 ? T.replant : w ? T.watered : friend ? T.waterFriend : T.water;
  $('water').disabled = w && h > 0;
  $('shareBtn').hidden = friend || TEST;
}
let msgT;
function say(t) { const m = $('msg'); m.style.opacity = 0; setTimeout(() => { m.textContent = t; m.style.opacity = 1; }, 200); clearTimeout(msgT); msgT = setTimeout(() => { m.style.opacity = 0; }, 4500); }
function hint() { const h = health(s); say(h <= 0 ? T.dead : s.lastWater === today() ? T.next : since(s) >= 2 ? T.missed : T.waiting); }

// ——— Картки ———
let onPrimary = null, onLink = null;
function card(key, opts = {}) {
  const [b, title, html, btn] = T.cards[key];
  $('mb').textContent = b; $('mt').textContent = title; $('mx').innerHTML = html;
  const link = $('ml');
  if (opts.link) { link.textContent = opts.link.text; link.href = opts.link.href; link.hidden = false; } else link.hidden = true;
  $('mc').textContent = opts.btn || btn; $('mc').classList.toggle('pri', !opts.link);
  $('m2').hidden = !opts.second; if (opts.second) $('m2').textContent = opts.second;
  $('copy').hidden = !opts.copy;
  onPrimary = opts.onPrimary || null; onLink = opts.onSecond || null;
  $('modal').classList.add('on'); (opts.link ? link : $('mc')).focus();
}
function closeCard() { $('modal').classList.remove('on'); const f = onPrimary; onPrimary = null; if (f) f(); }
$('mc').onclick = closeCard;
$('m2').onclick = () => { $('modal').classList.remove('on'); const f = onLink; onLink = null; if (f) f(); };
$('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('modal').classList.remove('on'); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('modal').classList.remove('on'); });

const link = () => location.origin + (EN ? '/en/' : '/') + '?f=' + id;
$('shareBtn').onclick = () => {
  if (navigator.share) { navigator.share({ title: document.title, text: T.shareText, url: link() }).catch(() => {}); return; }
  card('share', { copy: true });
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(link()); $('copy').textContent = T.copied; } catch (e) { $('copy').textContent = link(); }
  setTimeout(() => { $('copy').textContent = T.copy; }, 2500);
};

// ——— Звук ———
let AC = null, mute = ls.get('mute') === '1';
function setMute() { $('wv').style.display = mute ? 'none' : ''; $('mx2').style.display = mute ? '' : 'none'; $('snd').setAttribute('aria-pressed', String(!mute)); $('snd').setAttribute('aria-label', mute ? T.soundOn : T.soundOff); }
$('snd').onclick = () => { mute = !mute; ls.set('mute', mute ? '1' : '0'); setMute(); };
function tone(f, t0, d, v, type, f2) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.05); }
function snd(kind) {
  if (mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); const t = AC.currentTime;
    if (kind === 'water') {
      const n = AC.sampleRate * 1.4, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = AC.createBufferSource(); src.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(450, t + 1.3);
      const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.12); g.gain.linearRampToValueAtTime(0, t + 1.4);
      src.connect(f).connect(g).connect(AC.destination); src.start(t);
      for (let i = 0; i < 7; i++) tone(500 + Math.random() * 500, t + 0.25 + i * 0.15 + Math.random() * 0.06, 0.09, 0.12, 'sine', 180);
    }
    if (kind === 'grow') [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.5, 0.12, 'triangle'));
    if (kind === 'win') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.6, 0.11, 'triangle'));
  } catch (e) {}
}

// ——— Полив ———
function rain() {
  const box = $('drops');
  for (let i = 0; i < 26; i++) {
    const d = document.createElement('i'); d.className = 'drop'; const y = 14 + Math.random() * 30;
    d.style.left = (41 + Math.random() * 18) + '%'; d.style.top = y + '%';
    d.style.setProperty('--d', (67.5 - y) * ($('stage').clientHeight / 100) + 'px'); d.style.animationDelay = (Math.random() * 0.9) + 's';
    box.appendChild(d); setTimeout(() => d.remove(), 2200);
  }
  const so = $('soil'); so.classList.add('on'); setTimeout(() => so.classList.remove('on'), 2500);
}
let busy = false;
$('water').onclick = async () => {
  if (busy || !s) return; busy = true;
  try {
    const dead = health(s) <= 0, before = stage(s.waters);
    const r = TEST ? (dead ? local.replant(s) : local.water(s)) : await api('/' + id + (dead ? '/replant' : '/water'), { date: today(), friend });
    s = r.s; ls.set('cache', JSON.stringify(s));
    if (dead) { draw(); say(T.replanted); return; }
    if (r.already || r.dead) { draw(); hint(); return; }
    const grew = stage(s.waters) > before;
    rain(); snd('water'); if (grew) setTimeout(() => snd('grow'), 1300); setTimeout(draw, 900);
    say(grew ? T.grew(T.stages[stage(s.waters)]) : T.next);
    setTimeout(() => {
      if (friend) return card('friend', { btn: ls.get('id') ? T.toMine : null, onPrimary: () => { location.href = EN ? '/en/' : '/'; } });
      if (s.streak === 7) { snd('win'); return card(7, { link: { text: T.map, href: T.mapUrl } }); }
      if (T.cards[s.streak] && s.streak >= 3) return card(s.streak);
      card(grew ? 'grown' : 'saved');
    }, s.streak === 7 ? 2200 : 1500);
  } catch (e) { say(T.offline); }
  finally { busy = false; }
};

// ——— Старт ———
async function start() {
  setMute();
  if (TEST) {
    $('test').style.display = 'flex';
    try { s = JSON.parse(ls.get('cache')); } catch (e) { s = null; }
    if (!s) { s = local.fresh(); ls.set('cache', JSON.stringify(s)); }
    $('plus').onclick = () => { off++; ls.set('off', off); draw(); hint(); };
    $('reset').onclick = () => { off = 0; ls.set('off', 0); s = local.fresh(); ls.set('cache', JSON.stringify(s)); draw(); hint(); card('intro'); };
    draw(); hint(); if (!ls.get('intro')) { ls.set('intro', 1); setTimeout(() => card('intro'), 700); }
    return;
  }
  const q = new URLSearchParams(location.search).get('f');
  const mine = ls.get('id');
  try { s = JSON.parse(ls.get('cache')); } catch (e) { s = null; }
  if (q && q !== mine) {
    try { s = (await api('/' + q)).s; id = q; } catch (e) { q && history.replaceState(null, '', location.pathname); return start(); }
    if (mine) { friend = true; draw(); hint(); return; }
    draw(); hint();
    return card('whose', {
      second: T.asFriend,
      onPrimary: () => { friend = false; ls.set('id', id); ls.set('cache', JSON.stringify(s)); history.replaceState(null, '', location.pathname); draw(); },
      onSecond: () => { friend = true; draw(); },
    });
  }
  if (q) history.replaceState(null, '', location.pathname);
  try {
    if (mine) { id = mine; s = (await api('/' + id)).s; }
    else { const r = await api('', { date: today() }); id = r.id; s = r.s; ls.set('id', id); }
    ls.set('cache', JSON.stringify(s));
  } catch (e) {
    if (e.status === 404 && mine) { try { localStorage.removeItem(K + '-id'); } catch (x) {} return start(); }
    if (!s) { say(T.offline); return; }
    id = mine;
  }
  draw(); hint();
  const seen = Number(ls.get('fw') || 0); ls.set('fw', s.friendWaters || 0);
  if (!ls.get('intro')) { ls.set('intro', 1); setTimeout(() => card('intro'), 700); }
  else if ((s.friendWaters || 0) > seen) setTimeout(() => card('friendDid'), 700);
}
start();

// ——— Пил у сонячному промені ———
const cv = $('dust'), cx = cv.getContext('2d'), P = [];
function fit() { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }
addEventListener('resize', fit); fit();
for (let i = 0; i < 46; i++) P.push({ x: 0.55 + Math.random() * 0.45, y: Math.random() * 0.7, r: 0.6 + Math.random() * 1.6, vx: (Math.random() - 0.5) * 0.00025, vy: -0.00008 - Math.random() * 0.00018, p: Math.random() * 6 });
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
function tick(t) {
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const q of P) { q.x += q.vx; q.y += q.vy; if (q.y < 0) { q.y = 0.7; q.x = 0.55 + Math.random() * 0.45; } cx.fillStyle = `rgba(255,236,200,${0.25 + 0.25 * Math.sin(t / 900 + q.p)})`; cx.beginPath(); cx.arc(q.x * cv.width, q.y * cv.height, q.r, 0, 7); cx.fill(); }
  if (!reduce) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
}
