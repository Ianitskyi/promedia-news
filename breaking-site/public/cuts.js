'use strict';
/* Геометрія: ділить прямокутник W×H на деталі. Кожна деталь — замкнений полігон [[x,y],…].
   Усі способи повертають {pieces:[polygon], cuts?:[{a,b,d}]}; d — «покоління» розрізу для ножиць. */
const Cuts = (() => {
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const area = p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1] } return a / 2 };
  const centroid = p => { let a = 0, x = 0, y = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n], c = p[i][0] * q[1] - q[0] * p[i][1]; a += c; x += (p[i][0] + q[0]) * c; y += (p[i][1] + q[1]) * c } return a ? [x / 3 / a, y / 3 / a] : p[0] };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // опуклий полігон, розрізаний прямою через точку o в напрямку d → [ліва, права, відрізок]
  function split(p, o, d) {
    const s = p.map(v => (v[0] - o[0]) * d[1] - (v[1] - o[1]) * d[0]), L = [], R = [], hit = [];
    p.forEach((v, i) => {
      const j = (i + 1) % p.length, w = p[j];
      if (s[i] >= 0) L.push(v); if (s[i] <= 0) R.push(v);
      if (s[i] * s[j] < 0) { const m = mix(v, w, s[i] / (s[i] - s[j])); L.push(m); R.push(m); hit.push(m) } else if (s[i] === 0) hit.push(v);
    });
    return [L, R, hit];
  }
  const rect = (W, H) => [[0, 0], [W, 0], [W, H], [0, H]];
  const longest = p => { let m = 0, r = [1, 0]; p.forEach((a, i) => { for (let j = i + 1; j < p.length; j++) { const x = p[j][0] - a[0], y = p[j][1] - a[1], l = Math.hypot(x, y); if (l > m) { m = l; r = [x / l, y / l] } } }); return r };
  const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const biggest = L => { let k = 0, m = -1; L.forEach((o, i) => { const a = Math.abs(area(o.p)); if (a > m) { m = a; k = i } }); return k };

  // сітка зі спільними вершинами; edge(a,b,r,len) малює криву між вузлами, обидві сусідні деталі беруть ту саму
  function grid(W, H, cols, rows, jit, r, edge) {
    const cw = W / cols, ch = H / rows, V = [], memo = {};
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++)
      V.push([i * cw + (i % cols ? (r() - .5) * 2 * jit * cw : 0), j * ch + (j % rows ? (r() - .5) * 2 * jit * ch : 0)]);
    const id = (i, j) => j * (cols + 1) + i;
    const E = (a, b, border) => {
      const f = a < b, k = f ? a + '_' + b : b + '_' + a;
      const l = memo[k] || (memo[k] = border || !edge ? [V[Math.min(a, b)], V[Math.max(a, b)]] : edge(V[Math.min(a, b)], V[Math.max(a, b)], r, Math.min(cw, ch)));
      return (f ? l : [...l].reverse()).slice(0, -1);
    };
    const pieces = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      pieces.push([...E(a, b, !j), ...E(b, c, i === cols - 1), ...E(c, d, j === rows - 1), ...E(d, a, !i)]);
    }
    return { pieces };
  }
  const dims = (W, H, n, k = 1) => { const c = Math.max(2, Math.round(Math.sqrt(n * W / H / k))); return [c, Math.max(2, Math.round(n / c))] };

  // зубчик пазла: чотири криві Безьє в координатах ребра
  function knob(a, b, r, s) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], side = r() < .5 ? 1 : -1, n = [-u[1] * side, u[0] * side];
    const m = len * (.5 + (r() - .5) * .14), k = s * (.92 + r() * .16), w = (r() - .5) * .05 * k;
    const P = (t, h) => [a[0] + u[0] * t + n[0] * h, a[1] + u[1] * t + n[1] * h];
    const seg = [[[0, 0], [m * .55, w], [m - .02 * k, -.05 * k], [m - .075 * k, .05 * k]], [[m - .075 * k, .05 * k], [m - .1 * k, .1 * k], [m - .15 * k, .25 * k], [m, .25 * k]],
      [[m, .25 * k], [m + .15 * k, .25 * k], [m + .1 * k, .1 * k], [m + .075 * k, .05 * k]], [[m + .075 * k, .05 * k], [m + .02 * k, -.05 * k], [m + (len - m) * .45, w], [len, 0]]];
    const out = [a];
    seg.forEach(([p, q, x, y], g) => { for (let i = 1; i <= 9; i++) { const t = i / 9, e = 1 - t, f = z => e * e * e * p[z] + 3 * e * e * t * q[z] + 3 * e * t * t * x[z] + t * t * t * y[z]; out.push(g === 3 && i === 9 ? b : P(f(0), f(1))) } });
    return out;
  }
  // рваний край: випадкове блукання, що згасає до кінців ребра
  function tear(a, b, r, s) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(6, Math.round(len / 7)), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    const p1 = r() * 6.3, p2 = r() * 6.3, A = s * .07, out = [a];
    for (let i = 1; i < n; i++) { const t = i / n, h = Math.sin(t * Math.PI) ** .6 * (Math.sin(t * 5 + p1) * A + Math.sin(t * 13 + p2) * A * .45 + (r() - .5) * Math.min(7, s * .07)), m = mix(a, b, t); out.push([m[0] + nx * h, m[1] + ny * h]) }
    out.push(b); return out;
  }

  const make = {
    puzzle(W, H, n, r) { const [c, k] = dims(W, H, n); return grid(W, H, c, k, .035, r, knob) },
    paper(W, H, n, r) { const [c, k] = dims(W, H, n); return grid(W, H, c, k, .24, r, tear) },
    shred(W, H, n) { const rows = n < 20 ? 1 : n < 50 ? 2 : n < 100 ? 4 : 6; return grid(W, H, Math.round(n / rows), rows, 0, Math.random) },
    mosaic(W, H, n, r) {
      const [c, k] = dims(W, H, n), S = [];
      for (let j = 0; j < k; j++) for (let i = 0; i < c; i++) S.push([(i + .5 + (r() - .5) * .75) * W / c, (j + .5 + (r() - .5) * .75) * H / k]);
      const cells = () => S.map((s, i) => { let p = rect(W, H); S.forEach((q, j) => { if (j === i) return; const m = mix(s, q, .5), d = [-(q[1] - s[1]), q[0] - s[0]], [L, R] = split(p, m, d); const e = (s[0] - m[0]) * d[1] - (s[1] - m[1]) * d[0]; const z = e > 0 ? L : R; if (z.length > 2) p = z }); return p });
      cells().forEach((p, i) => S[i] = centroid(p));
      return { pieces: cells() };
    },
    scissors(W, H, n, r) {
      const L = [{ p: rect(W, H), d: 0 }], cuts = [];
      while (L.length < n) {
        const o = L.splice(biggest(L), 1)[0], c = centroid(o.p), l = longest(o.p); let best;
        for (let t = 0; t < 6; t++) { const s = split(o.p, [c[0] + l[0] * (r() - .5) * 20, c[1] + l[1] * (r() - .5) * 20], turn(l, Math.PI / 2 + (r() - .5) * .9)), q = Math.min(Math.abs(area(s[0])), Math.abs(area(s[1]))); if (!best || q > best.q) best = { s, q }; if (q > Math.abs(area(o.p)) * .38) break }
        const [A, B, h] = best.s; cuts.push({ a: h[0], b: h[1], d: o.d }); L.push({ p: A, d: o.d + 1 }, { p: B, d: o.d + 1 });
      }
      return { pieces: L.map(o => o.p), cuts };
    },
    glass(W, H, n, r, hit) {
      const c = hit || [W * (.3 + r() * .4), H * (.3 + r() * .4)], R = Math.max(5, Math.min(15, Math.round(Math.sqrt(n) * 1.35))), full = Math.PI * 2;
      const a0 = r() * full, an = Array.from({ length: R }, (_, i) => a0 + (i + (r() - .5) * .55) * full / R), L = [];
      an.forEach((a, i) => { // клин між двома променями
        const b = an[(i + 1) % R], da = [Math.cos(a), Math.sin(a)], db = [Math.cos(b), Math.sin(b)];
        let p = split(rect(W, H), c, da)[1]; p = split(p, c, db)[0]; if (p.length > 2) L.push({ p, d: 0 });
      });
      while (L.length < n) {
        const o = L.splice(biggest(L), 1)[0], A = Math.abs(area(o.p)), g = centroid(o.p); let best;
        for (let t = 0; t < 14; t++) {
          const ray = [g[0] - c[0], g[1] - c[1]], l = Math.hypot(...ray) || 1, long = longest(o.p), u = Math.abs(long[0] * ray[0] / l + long[1] * ray[1] / l) > .55 ? [ray[0] / l, ray[1] / l] : long;
          const sh = (r() - .62) * Math.sqrt(A) * .7, s = split(o.p, [g[0] + u[0] * sh, g[1] + u[1] * sh], turn(u, Math.PI / 2 + (r() - .5) * 1.1));
          const q = Math.min(Math.abs(area(s[0])), Math.abs(area(s[1]))); if (!best || q > best.q) best = { s, q }; if (q > A * .27) break;
        }
        L.push({ p: best.s[0], d: o.d + 1 }, { p: best.s[1], d: o.d + 1 });
      }
      return { pieces: L.map(o => o.p), hit: c };
    }
  };

  // сусіди: спільна ділянка межі, а не лише кут
  function neighbours(P) {
    const G = new Map(), Q = 4, pts = P.map((p, k) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 3)); for (let t = 0; t < m; t++) { const v = mix(a, b, t / m), key = Math.floor(v[0] / Q) + ',' + Math.floor(v[1] / Q); o.push(v); (G.get(key) || G.set(key, []).get(key)).push([v[0], v[1], k]) } }); return o });
    return pts.map((o, k) => {
      const c = {};
      for (const [x, y] of o) { const seen = new Set(), X = Math.floor(x / Q), Y = Math.floor(y / Q); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of G.get((X + i) + ',' + (Y + j)) || []) if (q[2] !== k && !seen.has(q[2]) && Math.hypot(q[0] - x, q[1] - y) < 2.4) { seen.add(q[2]); c[q[2]] = (c[q[2]] || 0) + 1 } }
      return Object.keys(c).filter(j => c[j] >= 5).map(Number);
    });
  }
  function cut(mode, W, H, n, seed, hit) {
    const r = rng(seed), o = make[mode](W, H, n, r, hit);
    o.pieces = o.pieces.map(p => { const c = centroid(p); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) } return { p, c, a: Math.abs(area(p)), box: [x0, y0, x1, y1] } });
    o.nb = neighbours(o.pieces.map(q => q.p)); o.mode = mode; o.W = W; o.H = H; return o;
  }
  return { cut, rng, area };
})();
