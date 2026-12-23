'use strict';
{
const $ = i => document.getElementById(i), cv = $('cv'), X = cv.getContext('2d'), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Рівні йдуть по черзі: наступний відкривається, коли попередній складено */
const MODES = [
  { id: 'glass', title: 'Breaking News', name: 'Скло', verb: 'Розбити', done: 'Склеєно!' },
  { id: 'puzzle', title: 'Puzzling News', name: 'Пазл', verb: 'Розібрати', done: 'Складено!' },
  { id: 'mosaic', title: 'Scattered News', name: 'Мозаїка', verb: 'Розсипати', done: 'Викладено!' },
  { id: 'shred', title: 'Shredded News', name: 'Шредер', verb: 'У шредер', done: 'Відновлено!' },
  { id: 'scissors', title: 'Cutting News', name: 'Ножиці', verb: 'Розрізати', done: 'Складено!' },
  { id: 'paper', title: 'Torn News', name: 'Клаптики', verb: 'Розірвати', done: 'Склеєно!' }
];
const HINTS = 3;
const LEVELS = [12, 30, 60, 120];

const store = { get(k) { try { return localStorage.getItem('shpalta-' + k) } catch { return null } }, set(k, v) { try { localStorage.setItem('shpalta-' + k, v) } catch {} } };
let passed = Math.max(0, Math.min(MODES.length, +store.get('passed') || 0)); // скільки рівнів складено
const open = i => i <= passed;
let mode = MODES[Math.min(passed, MODES.length - 1)].id, level = LEVELS.includes(+store.get('level')) ? +store.get('level') : 12, rotOn = store.get('rot') === '1', sound = store.get('sound') !== '0';
let pic = null, img = null, W = 1000, H = 750, cut = null, seed = Math.random() * 1e9 | 0;
let phase = 'setup', groups = [], sprites = [], stage = null, view = { s: 1, x: 0, y: 0 }, vTw = null, dpr = 1, vw = 0, vh = 0;
let drag = null, sel = null, peek = false, moves = 0, hints = 0, t0 = 0, tEnd = 0, winAt = 0, dirty = true, parts = [];
const M = () => MODES.find(m => m.id === mode), now = () => performance.now();
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out = t => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- звук: усе синтезується на місці ---------- */
let AC, NB;
function ac() { if (!sound) return null; if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC }
function env(vol, at, len) { const g = AC.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0005, at + len); g.connect(AC.destination); return g }
function noise(f, vol, len, d = 0, q = 1) { if (!ac()) return; const t = AC.currentTime + d, s = AC.createBufferSource(), b = AC.createBiquadFilter(); s.buffer = NB; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(vol, t, len)); s.start(t, Math.random() * .4, len) }
function tone(f, vol, len, d = 0, type = 'sine') { if (!ac()) return; const t = AC.currentTime + d, o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.connect(env(vol, t, len)); o.start(t); o.stop(t + len) }
const sfx = {
  glass() { noise(3500, .5, .35, 0, .6); noise(900, .4, .12); for (let i = 0; i < 16; i++) tone(1800 + Math.random() * 4500, .05, .12 + Math.random() * .25, .03 + Math.random() * .7) },
  snip() { noise(5200, .18, .05, 0, 3); noise(3600, .2, .06, .09, 3) }, rip() { for (let i = 0; i < 14; i++) noise(1500 + Math.random() * 2200, .16, .09, i * .05, .8) },
  crack() { noise(700, .35, .07); noise(2200, .15, .05, .02) }, tiles() { for (let i = 0; i < 18; i++) tone(700 + Math.random() * 1200, .05, .06, .3 + Math.random() * .9, 'triangle') },
  shred() { if (!ac()) return; const t = AC.currentTime, o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + .3); const g = AC.createGain(); g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(.05, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.5); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 1.5); for (let i = 0; i < 18; i++) noise(2600, .08, .1, i * .075, .7) },
  snap() { mode === 'glass' ? (tone(2100, .1, .12), tone(3150, .05, .2, .02)) : mode === 'mosaic' ? tone(900, .14, .07, 0, 'triangle') : (noise(1300, .3, .04), tone(320, .12, .06, .01, 'triangle')) },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, .5, i * .11, 'triangle')) }
};

/* ---------- екран ---------- */
const small = () => vw < 820; // панель унизу, а не збоку
function setupRect() { return small() ? [8, 48, vw - 16, vh - $('panel').offsetHeight - 56] : [14, 56, vw - 340 - 42, vh - 70] }
function fit([x, y, w, h], k = 1) { const s = Math.min(w / W, h / H) * k; return { s, x: x + (w - W * s) / 2, y: y + (h - H * s) / 2 } }
const TOP = () => small() ? 46 : 52, BOT = () => small() ? 62 : 70;
function playView() { // широкий екран: картинка посередині, деталі обабіч; високий: картинка вгорі, деталі під нею
  const top = TOP(), h = vh - top - BOT();
  if (vw / h > 1.05) { const s = Math.min(vw * .58 / W, h * .97 / H); return { s, x: (vw - W * s) / 2, y: top + (h - H * s) / 2 } }
  const s = Math.min((vw - 16) / W, h * .58 / H); return { s, x: (vw - W * s) / 2, y: top };
}
const winView = () => fit([8, TOP(), vw - 16, vh - TOP() - $('win').offsetHeight - 26]);
const wantView = () => phase === 'setup' ? fit(setupRect()) : phase === 'won' ? winView() : playView();
const table = () => ({ x0: (4 - view.x) / view.s, y0: (TOP() - view.y) / view.s, x1: (vw - 4 - view.x) / view.s, y1: (vh - BOT() - view.y) / view.s });
function goView(ms) { const v = wantView(); if (!ms || calm) { view = v; vTw = null } else vTw = { a: { ...view }, b: v, t: now(), d: ms }; dirty = true }
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); vw = $('game').clientWidth; vh = $('game').clientHeight; cv.width = vw * dpr; cv.height = vh * dpr;
  view = wantView(); vTw = null;
  if (phase !== 'setup' && sprites.length) { buildSprites(); if (phase === 'play') groups.forEach(g => { if (!g.locked) keepIn(g) }) }
  dirty = true;
}

// вхід у гру на весь екран і вихід: картинка не стрибає, бо зсув поля додаємо до вигляду
function full(on) { const a = $('game').getBoundingClientRect(), v = { ...view }; document.body.classList.toggle('play', on); const b = $('game').getBoundingClientRect(); resize(); if (on) { view = { s: v.s, x: v.x + a.left - b.left, y: v.y + a.top - b.top } } }

/* ---------- деталі ---------- */
const trace = (c, p) => { p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath() };
const path = p => { const q = new Path2D(); trace(q, p); return q };
function shrink(p, c, d) { return p.map(v => { const x = v[0] - c[0], y = v[1] - c[1], l = Math.hypot(x, y) || 1; return [v[0] - x / l * d, v[1] - y / l * d] }) }

// малює одну деталь у полотно c, де одиниця = одиниця картинки; px — розмір екранного пікселя в цих одиницях
function paint(c, q, m, px, i, im = img, w = W, h = H) {
  const body = m === 'mosaic' ? path(shrink(q.p, q.c, Math.min(2.6, Math.sqrt(q.a) * .035) + px * .3)) : path(q.p), [x0, y0, x1, y1] = q.box;
  c.save(); c.clip(body);
  c.drawImage(im, 0, 0, w, h); c.lineJoin = 'round';
  const bevel = (d, l, k) => { c.lineWidth = d * 2; c.save(); c.translate(d * .6, d * .6); c.strokeStyle = l; c.stroke(body); c.restore(); c.save(); c.translate(-d * .6, -d * .6); c.strokeStyle = k; c.stroke(body); c.restore() };
  const tint = i * 7919 % 13 / 13;
  if (m === 'puzzle') bevel(1.1 * px, 'rgba(255,255,255,.55)', 'rgba(10,8,50,.35)');
  else if (m === 'mosaic') { c.fillStyle = tint > .5 ? `rgba(255,255,255,${(tint - .5) * .2})` : `rgba(10,8,60,${(.5 - tint) * .2})`; c.fill(body); bevel(2.2 * px, 'rgba(255,255,255,.6)', 'rgba(10,8,50,.45)') }
  else if (m === 'glass') {
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.35 + tint * .2, 'rgba(255,255,255,.02)'); g.addColorStop(.36 + tint * .2, 'rgba(160,225,255,.14)'); g.addColorStop(1, 'rgba(20,60,120,.12)');
    c.fillStyle = g; c.fill(body); c.lineWidth = 5 * px; c.strokeStyle = 'rgba(150,225,235,.5)'; c.stroke(body); bevel(1 * px, 'rgba(255,255,255,.95)', 'rgba(20,70,100,.5)');
  } else if (m === 'paper') { c.strokeStyle = '#fffdf6'; c.lineWidth = (4 + tint * 5) * px; c.save(); c.translate((tint - .5) * 3 * px, (.5 - tint) * 3 * px); c.stroke(body); c.restore(); c.lineWidth = 1.2 * px; c.strokeStyle = 'rgba(90,80,70,.35)'; c.stroke(body) }
  else { const g = m === 'shred' ? c.createLinearGradient(x0, 0, x1, 0) : c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(10,8,60,.13)'); c.fillStyle = g; c.fill(body); c.lineWidth = 1.6 * px; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(body); c.lineWidth = .8 * px; c.strokeStyle = 'rgba(30,25,80,.45)'; c.stroke(body) }
  c.restore();
}
function buildSprites() {
  const q = playView().s * dpr, pad = 3, sp = 14;
  sprites = cut.pieces.map((o, i) => {
    const [x0, y0, x1, y1] = o.box, c = document.createElement('canvas'), s = document.createElement('canvas'), k = q / 3;
    c.width = Math.ceil((x1 - x0) * q) + pad * 2; c.height = Math.ceil((y1 - y0) * q) + pad * 2;
    const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, pad - x0 * q, pad - y0 * q); paint(g, o, cut.mode, dpr / q, i);
    // тінь: малюємо фігуру поза полотном, лишається сама розмита тінь
    s.width = Math.ceil((x1 - x0) * k) + sp * 2; s.height = Math.ceil((y1 - y0) * k) + sp * 2;
    const h = s.getContext('2d'); h.shadowColor = 'rgba(4,3,40,.75)'; h.shadowBlur = 5; h.shadowOffsetX = 5000; h.setTransform(k, 0, 0, k, sp - x0 * k - 5000, sp - y0 * k); h.fill(path(o.p));
    return { c, s, x: x0 - pad / q, y: y0 - pad / q, w: c.width / q, h: c.height / q, sx: x0 - sp / k, sy: y0 - sp / k, sw: s.width / k, sh: s.height / k, path: path(o.p) };
  });
}

/* група: точка картинки p стоїть на столі в R(r·90°)·p + (x,y) */
const R90 = (r, x, y) => (r &= 3, r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]);
const toW = (g, p) => { const v = R90(g.r, p[0], p[1]); return [v[0] + g.x, v[1] + g.y] };
const toH = (g, x, y) => R90(4 - (g.r & 3), x - g.x, y - g.y);
function gBox(g) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of g.ps) { const b = cut.pieces[i].box; for (const p of [[b[0], b[1]], [b[2], b[3]]]) { const [x, y] = toW(g, p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } } return [x0, y0, x1, y1] }
function keepIn(g) { const b = gBox(g), T = table(), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; g.x += clamp(cx, T.x0 + 10, T.x1 - 10) - cx; g.y += clamp(cy, T.y0 + 10, T.y1 - 10) - cy }
function glide(g, fn, d) { const x = g.x, y = g.y; fn(); if (calm) return; g.tw = { x: x - g.x, y: y - g.y, a: 0, t: now(), d } }
function turnG(g, wx, wy) { const v = R90(1, g.x - wx, g.y - wy); g.x = wx + v[0]; g.y = wy + v[1]; g.r = (g.r + 1) & 3; if (!calm) g.tw = { x: 0, y: 0, a: -Math.PI / 2, px: wx, py: wy, t: now(), d: 170 }; dirty = true }

// куди розкласти деталь: на стіл, подалі від рамки та вже розкладених
function scatter(list) {
  const v = playView(), T = { x0: (6 - v.x) / v.s, y0: (TOP() - v.y) / v.s, x1: (vw - 6 - v.x) / v.s, y1: (vh - BOT() - v.y) / v.s }, used = [];
  list.forEach(i => {
    const o = cut.pieces[i], r = rotOn ? Math.random() * 4 | 0 : 0, bw = o.box[2] - o.box[0], bh = o.box[3] - o.box[1], hw = (r & 1 ? bh : bw) / 2, hh = (r & 1 ? bw : bh) / 2;
    let best, bs = -1e9;
    for (let k = 0; k < 90; k++) {
      const x = T.x0 + Math.min(hw, (T.x1 - T.x0) / 2) + Math.random() * Math.max(0, T.x1 - T.x0 - 2 * hw), y = T.y0 + Math.min(hh, (T.y1 - T.y0) / 2) + Math.random() * Math.max(0, T.y1 - T.y0 - 2 * hh);
      const ox = Math.min(x + hw, W) - Math.max(x - hw, 0), oy = Math.min(y + hh, H) - Math.max(y - hh, 0), over = ox > 0 && oy > 0 ? ox * oy / (4 * hw * hh) : 0;
      let d = 1e9; for (const u of used) d = Math.min(d, Math.hypot((u[0] - x) / (hw + u[2]), (u[1] - y) / (hh + u[3])));
      const sc = Math.min(d, 1.4) - over * 3; if (sc > bs) { bs = sc; best = [x, y] }
    }
    used.push([...best, hw, hh]); const c = R90(r, ...o.c), b = o.box, m = R90(r, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
    result[i] = { x: best[0] - m[0], y: best[1] - m[1], r, c };
  });
}
let result = {};

/* ---------- розбивання ---------- */
const STAGE = { glass: 900, puzzle: 750, scissors: 0, paper: 750, mosaic: 800, shred: 1500 };
/* ---------- виклик другові ----------
   Усе вміщається в адресі після «#»: шпальта, рівень, кількість деталей, зерно розрізу, точка удару, обрізка, поворот, час, підказки, ім'я.
   Те саме зерно дає ті самі деталі, тож сервер не потрібен. */
const VER = 'v1', track = (n, o) => { try { window.ProMediaAnalytics?.track(n, o) } catch {} };
let duel = null, blow = null; // duel — прийнятий виклик; blow — куди вдарили цього разу
const nameOk = s => String(s || '').replace(/[^\p{L}\p{M}\s'’.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
const pack = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => { try { return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) } catch { return '' } };
function duelLink(name) {
  const a = [VER, pic.id, mode, level, seed, blow ? blow.join('_') : 'x', pic.part ? 1 : 0, rotOn ? 1 : 0, Math.max(1, Math.floor(tEnd / 1000)), hints, pack(nameOk(name))];
  return location.origin + location.pathname + '#' + a.join('~');
}
function readDuel() {
  const a = location.hash.slice(1).split('~'); if (a[0] !== VER || a.length < 10) return null;
  const c = COVERS.find(q => q.id === a[1]), m = MODES.find(q => q.id === a[2]), n = +a[3], sd = +a[4], sec = +a[8], hn = +a[9], b = a[5] === 'x' ? null : a[5].split('_').map(Number);
  if (!c || !m || !LEVELS.includes(n) || !Number.isInteger(sd) || sd < 0 || sd > 1e9 || !Number.isInteger(sec) || sec < 1 || sec > 86400 || !(hn >= 0 && hn <= HINTS) || b && (b.length !== 2 || !b.every(v => v >= 0 && v <= 1000))) return null;
  return { cover: c, mode: m.id, level: n, seed: sd, blow: b, part: a[6] === '1' ? 1.2 : 0, rot: a[7] === '1', sec, hints: hn, name: nameOk(unpack(a[10] || '')) };
}
async function startDuel(d) {
  duel = d; mode = d.mode; level = d.level; rotOn = d.rot; d.cover.src = `covers/${d.cover.id}.jpg`; document.body.classList.add('duel');
  $('dT').textContent = d.name ? `${d.name} кидає вам виклик` : 'Вам кинули виклик';
  $('dP').textContent = `${d.cover.name}, рівень «${M().name}», ${d.level} ${plural(d.level, 'деталь', 'деталі', 'деталей')}. Складіть ту саму шпальту з тих самих деталей.`;
  $('dS').textContent = mmss(d.sec * 1000); $('dH').textContent = d.hints ? `і ${d.hints} ${plural(d.hints, 'підказка', 'підказки', 'підказок')}` : 'без підказок';
  await choose(d.cover, d.part); track('challenge_open', { game: 'breaking', level: mode });
}
function endDuel() { // повертаємося до власних рівнів
  if (!duel) return; duel = null; document.body.classList.remove('duel'); history.replaceState(null, '', location.pathname);
  mode = MODES[Math.min(passed, MODES.length - 1)].id; level = LEVELS.includes(+store.get('level')) ? +store.get('level') : 12; rotOn = store.get('rot') === '1';
}

function breakIt(hit) {
  if (phase !== 'setup' || !img) return;
  if (duel) { seed = duel.seed; hit = duel.blow } else seed = Math.random() * 1e9 | 0;
  blow = hit ? hit.map(Math.round) : null; makeCut(blow); ac();
  markSeen(); full(true); phase = 'break'; $('panel').classList.add('off'); goView(480); buildSprites(); result = {}; scatter(cut.pieces.map((_, i) => i));
  const depth = cut.cuts ? Math.max(...cut.cuts.map(c => c.d)) + 1 : 0, step = depth ? Math.min(420, 2600 / depth) : 0;
  stage = { t: now() + (calm ? 0 : 520), d: calm ? 0 : depth ? depth * step : STAGE[mode], step, said: -1, c: cut.hit || [W / 2, H / 2] };
  const order = cut.pieces.map((_, i) => i).sort(() => Math.random() - .5);
  groups = order.map((i, z) => {
    const o = cut.pieces[i], q = result[i], g = { x: q.x, y: q.y, r: q.r, ps: [i], locked: false }, d = Math.hypot(o.c[0] - stage.c[0], o.c[1] - stage.c[1]) / Math.hypot(W, H);
    const dir = [(o.c[0] - stage.c[0]), (o.c[1] - stage.c[1])], end = toW(g, o.c), rnd = Math.random;
    let P1, delay, dur, spin;
    if (mode === 'glass') { P1 = [o.c[0] + dir[0] * 1.5, o.c[1] + dir[1] * 1.3 + H * .15]; delay = d * 180; dur = 1000 + rnd() * 350; spin = (rnd() - .5) * 5 }
    else if (mode === 'mosaic') { P1 = [o.c[0] + (rnd() - .5) * 200, H * 1.35]; delay = d * 500 + rnd() * 150; dur = 950; spin = (rnd() - .5) * 7 }
    else if (mode === 'paper') { P1 = [(o.c[0] + end[0]) / 2 + (rnd() - .5) * 300, Math.min(o.c[1], end[1]) - H * .25]; delay = z / order.length * 600; dur = 1400; spin = (rnd() - .5) * 3 }
    else if (mode === 'shred') { P1 = [o.c[0], H * 1.1]; delay = o.c[0] / W * 350 + rnd() * 120; dur = 1000; spin = (rnd() - .5) * 1.4 }
    else { P1 = [(o.c[0] + end[0]) / 2, Math.min(o.c[1], end[1]) - H * .2]; delay = z / order.length * 700; dur = 750; spin = (rnd() - .5) * 1.2 }
    g.fly = { P0: o.c, P1, P2: end, delay: calm ? 0 : delay, dur: calm ? 1 : dur, spin }; return g;
  });
  stage.end = stage.t + stage.d + Math.max(...groups.map(g => g.fly.delay + g.fly.dur)); dirty = true;
}
function startPlay() { phase = 'play'; stage = null; parts = []; groups.forEach(g => delete g.fly); moves = hints = 0; t0 = now(); peek = false; $('bPeek').setAttribute('aria-pressed', false); hintLeft(); $('bar').hidden = $('stat').hidden = false; tick(); dirty = true }

const seams = (c, col, w) => { c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; cut.pieces.forEach((o, i) => c.stroke(sprites[i] ? sprites[i].path : path(o.p))) };
function scissorsIcon(x, y, a, open, s) {
  X.save(); X.translate(x, y); X.rotate(a); X.scale(s, s); X.lineCap = 'round';
  for (const k of [1, -1]) { X.save(); X.rotate(k * open); X.fillStyle = '#f2f4fa'; X.strokeStyle = '#3b3b66'; X.lineWidth = 1; X.beginPath(); X.moveTo(0, -k * 1); X.lineTo(34, -k * .5); X.lineTo(4, k * 5); X.lineTo(-12, k * 5); X.closePath(); X.fill(); X.stroke(); X.strokeStyle = '#ffac33'; X.lineWidth = 5; X.beginPath(); X.ellipse(-22, k * 8, 11, 7, k * .3, 0, TAU); X.stroke(); X.restore() }
  X.fillStyle = '#0d0c5c'; X.beginPath(); X.arc(0, 0, 2.4, 0, TAU); X.fill(); X.restore();
}
function drawStage(t) { // t: мс від початку; картинка ще ціла, лінії з'являються
  const px = 1 / view.s, k = clamp(t / (stage.d || 1), 0, 1), say = (n, f) => { if (stage.said < n && t >= 0) { stage.said = n; f() } };
  const shake = mode === 'glass' && t > 300 && t < 600 ? (600 - t) / 300 * 7 * px : 0;
  X.save(); if (shake) X.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  X.shadowColor = 'rgba(4,3,40,.6)'; X.shadowBlur = 24 * dpr; X.shadowOffsetY = 8 * dpr; X.drawImage(img, 0, 0, W, H); X.shadowColor = 'transparent';
  const [cx, cy] = stage.c, far = Math.hypot(W, H);
  if (mode === 'glass') {
    if (t >= 300) {
      say(1, sfx.glass); const e = out((t - 300) / 260);
      X.save(); X.beginPath(); X.arc(cx, cy, far * e, 0, TAU); X.clip(); X.save(); X.translate(px, px); seams(X, 'rgba(10,20,60,.55)', 2 * px); X.restore(); seams(X, 'rgba(240,252,255,.95)', 1.5 * px); X.restore();
      const f = 1 - (t - 300) / 220; if (f > 0) { X.fillStyle = `rgba(255,255,255,${f * .55})`; X.fillRect(0, 0, W, H) }
    }
    X.restore(); if (t < 420) { // летить «плей» із логотипа
      const e = clamp(t / 300, 0, 1), s = (190 - 165 * e * e) * px, a = t > 300 ? 1 - (t - 300) / 120 : clamp(t / 60 + .2, 0, 1);
      X.save(); X.globalAlpha = Math.max(0, a); X.translate(cx + (1 - e) * W * .25, cy + (1 - e) * H * .8); X.rotate(e * 9); X.fillStyle = '#ffac33'; X.strokeStyle = '#ffac33'; X.lineJoin = 'round'; X.lineWidth = s * .25; X.beginPath(); X.moveTo(-s * .4, -s * .5); X.lineTo(s * .55, 0); X.lineTo(-s * .4, s * .5); X.closePath(); X.fill(); X.stroke(); X.restore();
    } return;
  }
  if (mode === 'scissors') {
    const dep = Math.floor(t / stage.step); say(dep, sfx.snip); X.lineCap = 'round';
    const live = [];
    for (const c of cut.cuts) { const e = clamp((t - c.d * stage.step) / (stage.step * .92), 0, 1); if (!e) continue; const x = c.a[0] + (c.b[0] - c.a[0]) * e, y = c.a[1] + (c.b[1] - c.a[1]) * e; for (const [col, w, o] of [['rgba(10,8,60,.6)', 2.6, 1], ['#fff', 1.6, 0]]) { X.strokeStyle = col; X.lineWidth = w * px; X.beginPath(); X.moveTo(c.a[0] + o * px, c.a[1] + o * px); X.lineTo(x + o * px, y + o * px); X.stroke() } if (e < 1) live.push([x, y, Math.atan2(c.b[1] - c.a[1], c.b[0] - c.a[0]), c.d]) }
    for (const [x, y, a, d] of live) scissorsIcon(x, y, a, .12 + .2 * Math.abs(Math.sin(t / 45)), Math.max(.42, 1.35 - d * .17) * px);
  } else if (mode === 'paper') {
    say(1, sfx.rip); const e = ease(k) * (W + H * .4); X.save(); X.beginPath(); X.moveTo(-60, -60); X.lineTo(e, -60); X.lineTo(e - H * .4, H + 60); X.lineTo(-60, H + 60); X.clip(); seams(X, 'rgba(60,50,60,.5)', 5 * px); seams(X, '#fffdf6', 3.4 * px); X.restore();
  } else if (mode === 'puzzle') {
    const n = Math.floor(k * 5); say(n, sfx.crack); X.save(); X.beginPath(); X.rect(-60, -60, W + 120, 60 + H * Math.min(1, (n + 1) / 5)); X.clip(); seams(X, 'rgba(255,255,255,.7)', 2.2 * px); seams(X, 'rgba(10,8,60,.75)', 1.1 * px); X.restore();
    const f = 1 - (k * 5 % 1); X.fillStyle = `rgba(255,255,255,${f * .25})`; if (k < 1) X.fillRect(0, H * n / 5, W, H / 5);
  } else if (mode === 'mosaic') {
    say(1, sfx.tiles); const e = ease(k) * far * .62; cut.pieces.forEach((o, i) => { const d = Math.hypot(o.c[0] - cx, o.c[1] - cy), z = clamp((e - d) / 80, 0, 1); if (z <= 0) return; X.fillStyle = '#d9d4c6'; X.fill(sprites[i].path); const q = 1 + .16 * Math.sin(z * Math.PI), s = sprites[i]; X.save(); X.translate(o.c[0], o.c[1]); X.scale(q, q); X.translate(-o.c[0], -o.c[1]); X.drawImage(s.c, s.x, s.y, s.w, s.h); X.restore() });
  } else if (mode === 'shred') {
    say(1, sfx.shred); const y = H * k, bh = 46 * px; // верх уже порізано
    X.save(); X.beginPath(); X.rect(-90, -90, W + 180, y + 90); X.clip(); X.fillStyle = '#16157a'; X.fillRect(-2 * px, -2 * px, W + 4 * px, y); cut.pieces.forEach((o, i) => { const s = sprites[i], w = (o.c[0] / W - .5) * 26 * k + Math.sin(t / 60 + i * 2) * 1.6; X.drawImage(s.c, s.x + w, s.y, s.w, s.h) }); X.restore();
    X.fillStyle = '#23233f'; X.beginPath(); X.roundRect(-34 * px, y - bh / 2, W + 68 * px, bh, 8 * px); X.fill(); X.fillStyle = '#3f3f66'; X.fillRect(-34 * px, y - bh / 2 + 5 * px, W + 68 * px, 5 * px); X.fillStyle = '#08081c'; X.fillRect(-8 * px, y + 4 * px, W + 16 * px, 6 * px); X.fillStyle = '#ffac33'; X.beginPath(); X.arc(W + 20 * px, y - 2 * px, 5 * px, 0, TAU); X.fill();
  }
  X.restore();
}

/* ---------- кадр ---------- */
function drawPieces(g, lift, t) {
  if (g.fly) {
    const f = g.fly, u = clamp((t - f.delay) / f.dur, 0, 1), e = 1 - (1 - u) ** 2.2, i = g.ps[0], s = sprites[i], o = cut.pieces[i], q = 1 - e;
    const x = q * q * f.P0[0] + 2 * q * e * f.P1[0] + e * e * f.P2[0], y = q * q * f.P0[1] + 2 * q * e * f.P1[1] + e * e * f.P2[1];
    const rr = g.r > 2 ? g.r - 4 : g.r; X.save(); X.translate(x, y); X.rotate(rr * Math.PI / 2 * e + f.spin * Math.sin(u * Math.PI) * (1 - u * .4)); const z = 1 + .18 * Math.sin(u * Math.PI); X.scale(z, z); X.translate(-o.c[0], -o.c[1]);
    if (u > 0) { const h = (2 + 16 * Math.sin(u * Math.PI)) / view.s; X.globalAlpha = .7; X.drawImage(s.s, s.sx + h * .4, s.sy + h, s.sw, s.sh); X.globalAlpha = 1 } X.drawImage(s.c, s.x, s.y, s.w, s.h); X.restore(); return;
  }
  let dx = 0, dy = 0, da = 0, w = g.tw; if (w) { const k = 1 - out((now() - w.t) / w.d); if (k <= 0) { g.tw = null } else { dx = w.x * k; dy = w.y * k; da = w.a * k; dirty = true } }
  X.save(); if (da) { X.translate(w.px, w.py); X.rotate(da); X.translate(-w.px, -w.py) }
  const T = (ox, oy) => { X.translate(g.x + dx + ox, g.y + dy + oy); X.rotate((g.r & 3) * Math.PI / 2) };
  if (!g.locked) { const h = (lift ? 11 : 2.5) / view.s; X.save(); T(h * .45, h); X.globalAlpha = lift ? .6 : .85; for (const i of g.ps) { const s = sprites[i]; X.drawImage(s.s, s.sx, s.sy, s.sw, s.sh) } X.restore() }
  T(0, 0); for (const i of g.ps) { const s = sprites[i]; X.drawImage(s.c, s.x, s.y, s.w, s.h) }
  if (sel === g) { X.lineWidth = 3 / view.s; X.strokeStyle = '#ffac33'; for (const i of g.ps) X.stroke(sprites[i].path) }
  X.restore();
}
function frame() {
  requestAnimationFrame(frame); const n = now();
  if (vTw) { const k = ease((n - vTw.t) / vTw.d), { a, b } = vTw; view = { s: a.s + (b.s - a.s) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; dirty = true; if (n - vTw.t >= vTw.d) vTw = null }
  if (phase === 'break') { dirty = true; if (n >= stage.end) startPlay() }
  if (phase === 'won' && n - winAt < 2600) dirty = true;
  if (!dirty || !img) return; dirty = false;
  X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); X.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y); X.imageSmoothingQuality = 'high';
  const px = 1 / view.s;
  if (phase === 'setup') { X.save(); X.shadowColor = 'rgba(4,3,40,.6)'; X.shadowBlur = 28 * dpr; X.shadowOffsetY = 10 * dpr; X.drawImage(img, 0, 0, W, H); X.restore(); return }
  const slot = () => { X.fillStyle = 'rgba(8,7,60,.42)'; X.fillRect(0, 0, W, H); X.setLineDash([10 * px, 7 * px]); X.lineWidth = 2 * px; X.strokeStyle = 'rgba(255,255,255,.55)'; X.strokeRect(0, 0, W, H); X.setLineDash([]) };
  if (phase === 'break') { const t = n - stage.t; if (t < stage.d) return drawStage(t); slot(); for (const g of groups) drawPieces(g, false, t - stage.d); return }
  if (phase === 'won') {
    const t = n - winAt, k = clamp(t / 1500, 0, 1), keep = mode === 'glass' || mode === 'mosaic', a = keep ? 1 : 1 - clamp((t - 1500) / 1000, 0, 1);
    X.save(); X.shadowColor = 'rgba(4,3,40,.6)'; X.shadowBlur = 28 * dpr; X.shadowOffsetY = 10 * dpr; X.fillStyle = '#e8e4d8'; X.fillRect(0, 0, W, H); X.restore();
    if (mode === 'mosaic') { for (const s of sprites) X.drawImage(s.c, s.x, s.y, s.w, s.h) } else X.drawImage(img, 0, 0, W, H);
    if (a > 0 || keep) { const e = ease(k) * (W + H); X.save(); X.beginPath(); X.moveTo(-20, -20); X.lineTo(e, -20); X.lineTo(e - H - 20, H + 20); X.lineTo(-20, H + 20); X.clip(); X.globalAlpha = a; if (mode !== 'mosaic') { seams(X, 'rgba(110,60,0,.5)', 3.4 * px); seams(X, '#ffac33', 2.4 * px); seams(X, '#ffe3a6', .8 * px) } X.restore() }
    for (const p of parts) { const s = t / 1000, x = p.x + p.vx * s, y = p.y + p.vy * s + 520 * s * s; if (y > H * 2 || s > 2.6) continue; X.save(); X.translate(x, y); X.rotate(p.a + p.w * s); X.scale(1, Math.cos(s * 7 + p.a)); X.fillStyle = p.c; X.fillRect(-p.z / 2, -p.z / 3, p.z, p.z * .66); X.restore() }
    return;
  }
  slot(); if (peek) { X.globalAlpha = .38; X.drawImage(img, 0, 0, W, H); X.globalAlpha = 1 }
  for (const g of groups) if (g.locked) drawPieces(g);
  for (const g of groups) if (!g.locked) drawPieces(g, drag && drag.g === g);
}

/* ---------- гра ---------- */
const mmss = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c;
function tick() { if (phase !== 'play') return; const n = cut.pieces.length, big = Math.max(...groups.map(g => g.ps.length)); $('cnt').textContent = `${big === 1 ? 0 : big} з ${n}`; $('clock').textContent = mmss(now() - t0) }
setInterval(tick, 500);
const wpos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - view.x) / view.s, (e.clientY - b.top - view.y) / view.s] };
function hitAt(x, y, pad) {
  const test = (a, b) => { for (let k = groups.length; k--;) { const g = groups[k]; if (g.locked) continue; const [hx, hy] = toH(g, a, b); for (const i of g.ps) { const q = cut.pieces[i].box; if (hx < q[0] || hy < q[1] || hx > q[2] || hy > q[3]) continue; X.save(); X.setTransform(1, 0, 0, 1, 0, 0); const ok = X.isPointInPath(sprites[i].path, hx, hy); X.restore(); if (ok) return g } } };
  let g = test(x, y); if (g || !pad) return g; for (let i = 0; i < 8 && !g; i++) g = test(x + Math.cos(i * TAU / 8) * pad, y + Math.sin(i * TAU / 8) * pad); return g;
}
const raise = g => { groups.splice(groups.indexOf(g), 1); groups.push(g) };
function drop(g) { // притягнути до рамки або до сусідів
  const tol = clamp(Math.sqrt(W * H / cut.pieces.length) * .17, 11 / view.s, 26 / view.s); let any = false;
  const home = () => { if (!g.locked && !(g.r & 3) && Math.hypot(g.x, g.y) < tol) { glide(g, () => { g.x = g.y = 0 }, 130); g.locked = true; any = true } }; home();
  for (let again = true; again;) {
    again = false;
    for (const h of groups) {
      if (h === g || (h.r & 3) !== (g.r & 3) || Math.hypot(h.x - g.x, h.y - g.y) > tol || !g.ps.some(i => cut.nb[i].some(j => h.ps.includes(j)))) continue;
      glide(g, () => { g.x = h.x; g.y = h.y }, 130); g.ps.push(...h.ps); g.locked = g.locked || h.locked; groups.splice(groups.indexOf(h), 1); any = again = true; home(); break;
    }
  }
  if (any) sfx.snap(); else keepIn(g); tick(); dirty = true; if (groups.length === 1 || groups.every(q => q.locked)) win();
}
function win() {
  tEnd = now() - t0; sel = null; drag = null; phase = 'won'; winAt = now() + (calm ? -3000 : 350); $('bar').hidden = $('stat').hidden = true; sfx.win();
  parts = calm || pic.fact && !pic.joy ? [] : Array.from({ length: 90 }, () => ({ x: W * Math.random(), y: H * (.1 + Math.random() * .5), vx: (Math.random() - .5) * 500, vy: -250 - Math.random() * 500, a: Math.random() * 6, w: (Math.random() - .5) * 9, z: 10 + Math.random() * 14, c: ['#ffac33', '#fff', '#58b0ff', '#ffe3a6'][Math.random() * 4 | 0] }));
  const n = cut.pieces.length, i = MODES.indexOf(M()), first = i === passed; if (first) { passed++; store.set('passed', passed) }
  const nx = MODES[i + 1]; $('wT').textContent = M().done + (first ? nx ? ` Відкрито рівень «${nx.name}»` : ' Усі рівні пройдено' : '');
  $('wS').textContent = `${n} ${plural(n, 'деталь', 'деталі', 'деталей')} за ${mmss(tEnd)}` + (hints ? `, ${hints} ${plural(hints, 'підказка', 'підказки', 'підказок')}` : ', без підказок');
  $('wF').hidden = !pic.fact; if (pic.fact) { $('wE').textContent = `${pic.name}, ${day(pic.date)}`; $('wP').textContent = ' ' + pic.fact + ' '; $('wL').href = `https://www.loc.gov/item/${pic.lccn}/${pic.date}/ed-1/` }
  $('wA').textContent = nx ? `Далі: ${nx.name}` : 'Нова шпальта'; $('wN').textContent = 'Повторити рівень';
  if (duel) {
    const d = duel.sec - Math.floor(tEnd / 1000), by = mmss(Math.abs(d) * 1000), who = duel.name || 'суперник';
    $('wT').textContent = d > 0 ? 'Виклик пройдено!' : d < 0 ? `Не вистачило ${by}` : 'Нічия!';
    $('wS').textContent = `Ваш час ${mmss(tEnd)}` + (hints ? `, ${hints} ${plural(hints, 'підказка', 'підказки', 'підказок')}` : ', без підказок') + `. Час, який треба було побити (${who}): ${mmss(duel.sec * 1000)}` + (duel.hints ? `, ${duel.hints} ${plural(duel.hints, 'підказка', 'підказки', 'підказок')}.` : ', без підказок.');
    $('wA').textContent = d > 0 ? 'Грати далі' : 'Ще раз'; $('wN').textContent = d > 0 ? 'Ще раз' : 'Грати далі'; track('challenge_finish', { game: 'breaking', result: d > 0 ? 'win' : d < 0 ? 'loss' : 'draw' });
  }
  $('wD').hidden = !pic.fact; $('duelForm').hidden = true; $('wRow').hidden = false; $('win').hidden = false; goView(700);
}
function toSetup() { phase = 'setup'; groups = []; sprites = []; stage = null; sel = drag = null; $('win').hidden = $('bar').hidden = $('stat').hidden = true; $('panel').classList.remove('off'); makeCut(); full(false) }

cv.addEventListener('pointerdown', e => {
  if (e.button) return; const [x, y] = wpos(e);
  if (phase !== 'play' || drag) return; const g = hitAt(x, y, (e.pointerType === 'mouse' ? 3 : 14) / view.s); sel = null; dirty = true; if (!g) return;
  raise(g); g.tw = null; drag = { g, id: e.pointerId, x, y, gx: g.x, gy: g.y, far: false }; try { cv.setPointerCapture(e.pointerId) } catch {} cv.style.cursor = 'grabbing';
});
cv.addEventListener('click', e => { if (phase !== 'setup') return; const [x, y] = wpos(e); if (x > 0 && y > 0 && x < W && y < H) breakIt(mode === 'glass' ? [clamp(x, 30, W - 30), clamp(y, 30, H - 30)] : null) });
cv.addEventListener('pointermove', e => {
  if (drag && e.pointerId === drag.id) { const [x, y] = wpos(e); if (!drag.far && Math.hypot(x - drag.x, y - drag.y) * view.s > 5) drag.far = true; if (drag.far) { drag.g.x = drag.gx + x - drag.x; drag.g.y = drag.gy + y - drag.y; drag.lx = x; drag.ly = y } dirty = true }
  else if (e.pointerType === 'mouse') { const [x, y] = wpos(e); cv.style.cursor = phase === 'play' ? hitAt(x, y, 0) ? 'grab' : 'default' : phase === 'setup' && x > 0 && y > 0 && x < W && y < H ? mode === 'glass' ? 'crosshair' : 'pointer' : 'default' }
});
const release = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; cv.style.cursor = 'grab'; if (!d.far && rotOn && e.type === 'pointerup') turnG(d.g, d.x, d.y); if (d.far || rotOn) { moves++; drop(d.g) } dirty = true };
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('wheel', e => { if (rotOn && drag && Math.abs(e.deltaY) > 4 && !(drag.g.tw)) { const x = drag.lx ?? drag.x, y = drag.ly ?? drag.y; turnG(drag.g, x, y); drag.gx = drag.g.x; drag.gy = drag.g.y; drag.x = x; drag.y = y } }, { passive: true });
addEventListener('keydown', e => {
  if (phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, step = (e.shiftKey ? 40 : 10) / view.s;
  if (k === 'KeyR' && rotOn && (drag || sel)) { const g = drag ? drag.g : sel, b = gBox(g), x = drag ? drag.lx ?? drag.x : (b[0] + b[2]) / 2, y = drag ? drag.ly ?? drag.y : (b[1] + b[3]) / 2; turnG(g, x, y); if (drag) { drag.gx = g.x; drag.gy = g.y; drag.x = x; drag.y = y } return }
  if (k === 'KeyN') { const L = groups.filter(g => !g.locked); sel = L[0] || null; if (sel) raise(sel); cv.focus(); dirty = true; return }
  if (!sel || document.activeElement !== cv) return; const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (v) { sel.x += v[0] * step; sel.y += v[1] * step; dirty = true; e.preventDefault() } else if (k === 'Enter' || k === 'Space') { const g = sel; sel = null; moves++; drop(g); e.preventDefault() }
});

/* ---------- картинка й налаштування ---------- */
function makeCut(hit) { cut = Cuts.cut(mode, W, H, level, seed, hit) }
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
function toCanvas(i, ratio) { // до 1800 px, дуже видовжені обрізаємо по центру
  let w = i.naturalWidth, H0 = i.naturalHeight, h = ratio ? Math.min(H0, Math.round(w / ratio)) : H0; if (!w || !h) throw 0; let sw = Math.min(w, h * 2.4), sh = Math.min(h, w * 2.4); const k = Math.min(1, 1860 / Math.max(sw, sh)), c = document.createElement('canvas');
  c.width = Math.round(sw * k); c.height = Math.round(sh * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, (w - sw) / 2, ratio ? 0 : (h - sh) / 2, sw, sh, 0, 0, c.width, c.height); return c;
}
const day = d => new Date(d + 'T12:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
// нова шпальта щоразу: колода перемішується, коли всі вже показано
let bag = [];
function nextCover() {
  if (!bag.length) { let seen = []; try { seen = JSON.parse(store.get('seen') || '[]') } catch {} bag = COVERS.filter(c => !seen.includes(c.id)); if (!bag.length) { bag = COVERS.filter(c => !pic || c.id !== pic.id); store.set('seen', '[]') } bag.sort(() => Math.random() - .5) }
  const c = bag.pop(); c.src = `covers/${c.id}.jpg`; return choose(c);
}
function markSeen() { if (!pic || !pic.fact) return; let s = []; try { s = JSON.parse(store.get('seen') || '[]') } catch {} if (!s.includes(pic.id)) store.set('seen', JSON.stringify([...s, pic.id])) }
async function choose(p, crop) {
  const part = crop ?? (p.fact && !small() ? 1.2 : 0); try { if (!p.cv || p.part !== part) { p.cv = toCanvas(await load(p.src), part); p.part = part } } catch { $('picNote').textContent = p.fact ? 'Не вдалося завантажити шпальту. Перевірте з’єднання і спробуйте ще раз.' : 'Не вдалося відкрити цю картинку. Спробуйте JPG, PNG або WebP.'; return }
  pic = p; img = p.cv; const m = 1000 / Math.max(img.width, img.height); W = img.width * m; H = img.height * m; $('picName').textContent = p.name; $('picNote').textContent = p.fact ? `${p.paper}, ${day(p.date)}` : 'Залишається на вашому пристрої.'; if (phase !== 'setup') toSetup(); makeCut(); thumbs(); marks(); goView(0);
}
async function own(f) {
  if (!f) return; if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif|avif|bmp|svg)$/i.test(f.name)) { $('picNote').textContent = 'Це не картинка. Підійдуть JPG, PNG або WebP.'; return }
  await choose({ id: 'own', src: URL.createObjectURL(f), name: 'Ваша картинка' });
}
function marks() {
  document.querySelectorAll('#mods button').forEach((b, i) => { const ok = open(i); b.setAttribute('aria-pressed', b.dataset.id === mode); b.classList.toggle('lock', !ok); b.classList.toggle('done', i < passed); b.disabled = !ok; b.setAttribute('aria-label', MODES[i].name + (ok ? i < passed ? ', пройдено' : '' : `, закрито: спершу пройдіть рівень «${MODES[i - 1].name}»`)) });
  document.querySelectorAll('#lev button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === level)); $('go').textContent = duel ? 'Прийняти виклик' : M().verb;
  if ($('ttl').textContent !== M().title) { $('ttl').textContent = M().title; $('ttl').classList.remove('new'); void $('ttl').offsetWidth; $('ttl').classList.add('new') }
  $('modHint').textContent = mode === 'glass' ? 'Можна розбити й самому: торкніться там, куди вдарити.' : passed < MODES.length ? `Пройдіть рівень «${MODES[passed].name}», щоб відкрити ${passed + 1 < MODES.length ? 'наступний рівень' : 'фінал'}.` : 'Усі рівні відкрито.';
}
function thumbs() { // зразки малює той самий код, що й гра
  document.querySelectorAll('#mods canvas').forEach((c, k) => {
    const m = MODES[k].id, w = 400, h = 300, g = c.getContext('2d'); c.width = 208; c.height = 156; const src = document.createElement('canvas'); src.width = w; src.height = h; const a = Math.max(w / img.width, h / img.height); src.getContext('2d').drawImage(img, 0, 0, img.width * a, img.height * a);
    const q = Cuts.cut(m, w, h, m === 'shred' ? 9 : m === 'mosaic' ? 24 : 12, 12 + k, m === 'glass' ? [170, 130] : null), s = 208 / 470; g.setTransform(s, 0, 0, s, 104 - 200 * s, 78 - 150 * s);
    q.pieces.forEach((o, i) => { g.save(); const x = o.c[0] - 200, y = o.c[1] - 150; g.translate(o.c[0] + x * .13, o.c[1] + y * .1 + (m === 'shred' ? (i % 3 - 1) * 9 : 0)); g.rotate(m === 'mosaic' || m === 'puzzle' ? 0 : ((i * 37 % 11) / 11 - .5) * (m === 'shred' ? .07 : .22)); g.translate(-o.c[0], -o.c[1]); g.shadowColor = 'rgba(10,8,60,.5)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.fillStyle = '#fff'; g.fill(path(m === 'mosaic' ? shrink(o.p, o.c, 4) : o.p)); g.shadowColor = 'transparent'; paint(g, o, m, 1.8, i, src, w, h); g.restore() });
  });
}
MODES.forEach(m => { const b = document.createElement('button'); b.dataset.id = m.id; b.append(document.createElement('canvas'), m.name); b.insertAdjacentHTML('beforeend', '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor"/></svg><svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'); b.onclick = () => { mode = m.id; makeCut(); marks() }; $('mods').append(b) });
LEVELS.forEach(n => { const b = document.createElement('button'); b.dataset.n = n; b.textContent = n; b.onclick = () => { level = n; store.set('level', n); makeCut(); marks() }; $('lev').append(b) });
$('rot').checked = rotOn; $('rot').onchange = e => { rotOn = e.target.checked; store.set('rot', rotOn ? 1 : 0) };
$('file').onchange = e => { own(e.target.files[0]); e.target.value = '' };
addEventListener('dragover', e => { e.preventDefault(); $('drop').hidden = false }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true }); addEventListener('drop', e => { e.preventDefault(); $('drop').hidden = true; if (phase !== 'break') own(e.dataTransfer.files[0]) });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])][0]; if (f && phase === 'setup') own(f) });
$('go').onclick = () => breakIt(); $('other').onclick = nextCover;
$('bPeek').onclick = e => { peek = !peek; e.currentTarget.setAttribute('aria-pressed', peek); dirty = true };
const hintLeft = () => { $('hN').textContent = HINTS - hints; $('bHint').disabled = hints >= HINTS };
$('bHint').onclick = () => { if (hints >= HINTS) return; const L = groups.filter(g => !g.locked); if (phase !== 'play' || drag || !L.length) return; const near = L.filter(g => g.ps.some(i => cut.nb[i].some(j => groups.some(h => h.locked && h.ps.includes(j))))), S = near.length ? near : L, g = S[Math.random() * S.length | 0]; raise(g); hints++; hintLeft(); glide(g, () => { g.r = 0; g.x = g.y = 0 }, 450); const w = g.tw; drop(g); if (w && phase === 'play') g.tw = w; g.locked = true; dirty = true };
$('bMix').onclick = () => { const L = groups.filter(g => !g.locked && g.ps.length === 1); result = {}; scatterKeep(L) };
function scatterKeep(L) { scatter(L.map(g => g.ps[0])); L.forEach(g => { const q = result[g.ps[0]], r = g.r; const c = R90(r, ...cut.pieces[g.ps[0]].c), e = R90(q.r, ...cut.pieces[g.ps[0]].c); glide(g, () => { g.x = q.x + e[0] - c[0]; g.y = q.y + e[1] - c[1] }, 500) }); dirty = true }
$('bSnd').setAttribute('aria-pressed', sound); $('bSnd').onclick = e => { sound = !sound; store.set('sound', sound ? 1 : 0); e.currentTarget.setAttribute('aria-pressed', sound); if (sound) sfx.snap() };
const fresh = () => { endDuel(); marks(); toSetup(); nextCover() }, retry = () => { marks(); toSetup() }; // retry: той самий виклик ще раз
$('bNew').onclick = () => { if (duel) return retry(); toSetup(); if (pic.fact) nextCover() };
$('wN').onclick = () => duel && $('wN').textContent === 'Ще раз' ? retry() : fresh();
$('wA').onclick = () => { if (duel) return $('wA').textContent === 'Ще раз' ? retry() : fresh(); const i = MODES.indexOf(M()); if (MODES[i + 1]) mode = MODES[i + 1].id; fresh() };
$('dN').onclick = fresh;
$('wD').onclick = () => { $('wRow').hidden = true; $('wF').hidden = true; $('duelForm').hidden = false; $('nm').value = store.get('name') || ''; $('dMsg').textContent = 'Друг отримає ту саму шпальту, ті самі деталі й ваш час.'; goView(300) };
$('dBack').onclick = () => { $('duelForm').hidden = true; $('wRow').hidden = false; $('wF').hidden = !pic.fact; goView(300) };
$('duelForm').onsubmit = async e => {
  e.preventDefault(); const n = nameOk($('nm').value), url = duelLink(n), text = `Breaking News: ${pic.name}, мій час ${mmss(tEnd)}. Складете швидше?`; store.set('name', n); track('challenge_create', { game: 'breaking', level: mode });
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Breaking News', text, url }); $('dMsg').textContent = 'Виклик надіслано.'; return } catch (x) { if (x.name === 'AbortError') return } }
  try { await navigator.clipboard.writeText(text + ' ' + url); $('dMsg').textContent = 'Скопійовано. Вставте повідомлення другові в будь-який месенджер.' }
  catch { $('dMsg').textContent = 'Скопіюйте посилання: '; const i = document.createElement('input'); i.readOnly = true; i.value = url; i.setAttribute('aria-label', 'Посилання на виклик'); $('dMsg').append(i); i.select() }
};

new ResizeObserver(() => { if ($('game').clientWidth !== vw || $('game').clientHeight !== vh) resize() }).observe($('game'));
// висота шапки сайту, щоб гра вміщалася на екран під нею
const shellH = () => { const t = document.body.classList.contains('play') ? null : $('game').getBoundingClientRect().top + scrollY; if (t !== null) document.documentElement.style.setProperty('--sh', Math.min(t, 200) + 'px') };
new MutationObserver(shellH).observe(document.body, { childList: true }); addEventListener('load', shellH); addEventListener('resize', shellH); setTimeout(shellH, 1500); shellH(); { const d = readDuel(); marks(); resize(); d ? startDuel(d) : nextCover() } frame();
addEventListener('hashchange', () => { if (readDuel()) location.reload() });
window.__game = { get s() { return { phase, groups, cut, view, sprites } }, drop, breakIt };
}
