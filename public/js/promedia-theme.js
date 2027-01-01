/* Темна тема ProMedia (01.01.2027). Один файл для всіх розділів promedia.report.
 * Читає стилі сторінки й будує з них темну версію: фон темнішає, текст світлішає, фірмовий
 * помаранчевий лишається. Тому нові стилі сайту потрапляють у темну тему самі, без другої копії CSS.
 * Вибір читача — кука pm_theme (dark/light) на весь .promedia.report; типово сайт світлий.
 * Вантажиться лише тоді, коли обрано темну (src/lib/themeBoot.js) або натиснуто перемикач у шапці.
 */
(function (w, d) {
  "use strict";
  if (w.PMTheme) return;
  var root = d.documentElement, ID = "pm-theme-dark", cache = new WeakMap(), on = false, queued = false, out = null;

  // ---------- колір ----------
  var NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
  function parse(s) {
    s = s.toLowerCase();
    if (NAMED[s]) return NAMED[s].slice();
    var m;
    if (s[0] === "#") {
      var h = s.slice(1);
      if (h.length < 5) h = h.replace(/./g, "$&$&");
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
    }
    var n = s.slice(s.indexOf("(") + 1, -1).split(/[\s,\/]+/).filter(Boolean);
    if (n.length < 3 || /var|calc/.test(s)) return null;
    var a = n[3] == null ? 1 : /%$/.test(n[3]) ? parseFloat(n[3]) / 100 : parseFloat(n[3]);
    if (/^hsl/.test(s)) { m = rgb(parseFloat(n[0]) / 360, parseFloat(n[1]) / 100, parseFloat(n[2]) / 100); m.push(a); return m; }
    return [0, 1, 2].map(function (i) { return /%$/.test(n[i]) ? parseFloat(n[i]) * 2.55 : parseFloat(n[i]); }).concat(a);
  }
  function hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, k = x - n, h = 0;
    if (!k) return [0, 0, l];
    h = x === r ? (g - b) / k + (g < b ? 6 : 0) : x === g ? (b - r) / k + 2 : (r - g) / k + 4;
    return [h / 6, k / (1 - Math.abs(2 * l - 1)), l];
  }
  function rgb(h, s, l) {
    var a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(function (n) { var k = (n + h * 12) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
  }
  function str(h, s, l, a) { var c = rgb(h, Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, l))); return a < 1 ? "rgba(" + c.join(",") + "," + a + ")" : "rgb(" + c.join(",") + ")"; }

  // role: bg — фон, fg — текст та іконки, bd — рамки. Повертає новий колір або null (лишити як є).
  function convert(raw, role) {
    var c = parse(raw);
    if (!c || c.some(isNaN) || !c[3]) return null;
    var k = hsl(c), h = k[0], s = k[1], l = k[2], a = c[3], chroma = (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) / 255;
    if (role === "fg") {
      if (l >= 0.62) return null;                                   // світлий текст уже на темному
      if (chroma > 0.3 && l > 0.26) return str(h, Math.min(s, 0.95), Math.max(h > 0.55 && h < 0.85 ? 0.76 : 0.64, l), a); // акценти: помаранчевий, зелений, червоний
      return str(chroma < 0.04 ? 0.667 : h, Math.min(s, 0.5), 0.95 - l * 0.52, a);
    }
    if (role === "bd") {
      if (chroma > 0.45 && l > 0.3) return null;
      if (a < 0.5) return l < 0.5 ? "rgba(255,255,255," + Math.min(0.3, a * 1.2) + ")" : null;
      return l > 0.5 ? str(chroma < 0.04 ? 0.667 : h, Math.min(s, 0.22), 0.25, a) : str(h, Math.min(s, 0.45), 0.66, a);
    }
    if (a < 0.35) return l < 0.35 && chroma > 0.1 ? "rgba(255,255,255," + a + ")" : null; // напівпрозорі накладки
    if (l > 0.985) return str(0.667, 0.24, 0.135, a);                // картки
    if (chroma > 0.45 && l < 0.8) return l < 0.3 ? str(h, s * 0.62, l + 0.16 * (l > 0.15 ? 1 : 0), a) : null; // фірмові кольори
    if (l > 0.45) return str(chroma < 0.035 ? 0.667 : h, Math.min(s, chroma < 0.035 ? 0.24 : 0.38), 0.088 + (1 - l) * 0.5, a);
    return null;
  }

  // ---------- CSS ----------
  var TOKEN = /url\([^)]*\)|"[^"]*"|'[^']*'|#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)|var\(\s*(--[\w-]+)|(^|[\s,(])(white|black)(?=$|[\s,)!])/gi;
  function paint(value, role) {
    return value.replace(TOKEN, function (m, name, pre, word) {
      if (name) return "var(" + name + "--pm-" + role; // запасне значення далі обробиться окремо
      if (word) return pre + (convert(word, role) || word);
      return /^(url|"|')/i.test(m) ? m : convert(m, role) || m;
    });
  }
  // var(--x--pm-bg) без визначення (змінна з чужого CSS) має повернутися до var(--x).
  function fallback(value) {
    var o = "", i = 0, re = /var\((--[\w-]+)--pm-(bg|fg|bd)/g, m;
    while ((m = re.exec(value))) {
      var depth = 1, j = re.lastIndex;
      while (j < value.length && depth) { if (value[j] === "(") depth++; else if (value[j] === ")") depth--; j++; }
      var rest = value.slice(re.lastIndex, j - 1);
      o += value.slice(i, m.index) + "var(" + m[1] + "--pm-" + m[2] + ",var(" + m[1] + (rest ? fallback(rest) : "") + "))";
      i = re.lastIndex = j;
    }
    return o + value.slice(i);
  }
  function role(p) {
    if (/^background(-color|-image)?$/.test(p)) return "bg";
    if (/^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration(-color)?)$/.test(p)) return "fg";
    if (/^(border|outline|column-rule)(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?$/.test(p)) return "bd";
    return "";
  }
  function split(css) { // «a:b;c:d» з урахуванням дужок і лапок
    var r = [], depth = 0, q = "", from = 0;
    for (var i = 0; i <= css.length; i++) {
      var c = css[i];
      if (q) { if (c === q && css[i - 1] !== "\\") q = ""; } else if (c === '"' || c === "'") q = c;
      else if (c === "(") depth++; else if (c === ")") depth--;
      if (i === css.length || (c === ";" && !depth && !q)) {
        var part = css.slice(from, i), at = part.indexOf(":"); from = i + 1;
        if (at > 0) r.push([part.slice(0, at).trim(), part.slice(at + 1).trim()]);
      }
    }
    return r;
  }
  function bright(value) { // фон, який темна тема лишає яскравим (помаранчева кнопка) — текст на ньому не світлішає
    var m = value.match(/#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)/i), v = value.match(/^var\((--[\w-]+)/);
    var c = m ? m[0] : v ? getComputedStyle(root).getPropertyValue(v[1]).trim() : "";
    c = /^(#|rgb|hsl)/i.test(c) ? c : ""; if (!c) return false;
    var p = parse(c); if (!p || p[3] < 0.5 || convert(c, "bg")) return false;
    return (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) > 140;
  }
  function declarations(style) {
    var list = split(style.cssText), o = "", keep = list.some(function (x) { return /^background(-color)?$/.test(x[0]) && bright(x[1]); });
    list.forEach(function (x) {
      var p = x[0], v = x[1], r = role(p);
      if (p.slice(0, 2) === "--") {
        if (/--pm-(bg|fg|bd)$/.test(p) || !/^(#|rgb|hsl|var\(|white\b|black\b|linear-|radial-)/i.test(v)) return;
        ["bg", "fg", "bd"].forEach(function (k) { o += p + "--pm-" + k + ":" + fallback(paint(v, k)) + ";"; });
      } else if (r) o += p + ":" + (keep && r === "fg" ? v : fallback(paint(v, r))) + ";";
    });
    if (keep && !list.some(function (x) { return x[0] === "color" && !/^inherit/.test(x[1]); })) o += "color:#15142f;";
    return o;
  }
  function rules(list) {
    var o = "";
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 1) { var x = declarations(r.style); if (x) o += r.selectorText + "{" + x + "}"; if (r.cssRules && r.cssRules.length) o += nested(r); }
      else if (r.type === 4) { if (!/^\s*print\s*$/.test(r.conditionText || r.media.mediaText)) o += "@media " + (r.conditionText || r.media.mediaText) + "{" + rules(r.cssRules) + "}"; }
      else if (r.type === 12) o += "@supports " + r.conditionText + "{" + rules(r.cssRules) + "}";
      else if (r.type === 3) { try { if (r.styleSheet) o += rules(r.styleSheet.cssRules); } catch (e) { /* чужий домен */ } }
      else if (r.cssRules && r.name != null && r.type === 0) o += "@layer " + r.name + "{" + rules(r.cssRules) + "}";
    }
    return o;
  }
  function nested(r) { var inner = rules(r.cssRules); return inner ? r.selectorText + "{" + inner + "}" : ""; }

  // ---------- винятки, які не виводяться з кольорів ----------
  var EXTRA = "html{color-scheme:dark;background:#0f0f1a}" +
    // логотип у шапці темно-синій — у темній темі білий
    ".pm-global-logo img{content:url(https://news.promedia.report/img/promedia-logo-footer.svg)}" +
    ".pm-global-burger summary span,.pm-global-burger summary:before,.pm-global-burger summary:after{background:#e4e3f4}" +
    // темний текст на помаранчевому, колір якого заданий окремим правилом
    ".category-link--opportunities,.pm-format-chip--opportunities{--chip-fg--pm-fg:#0d0c5c!important}" +
    ".display-ad--guide :is(h2,.atlas-ad-eyebrow,.atlas-ad-eyebrow span,.atlas-ad-brand){color:#0d0c5c!important}" +
    // логотипи партнерів і діаграми намальовані для білого тла
    ".pm-global-footer .pm-global-partner{background:#fff}.pm-global-footer a.pm-global-partner-text{color:#2e3038!important}" +
    // кольори, записані просто в атрибуті style
    '[style*="background:#fff"]{background:#1a1a2b!important}[style*="color:var(--ink-soft)"]{color:#a9a8ee!important}' +
    ".impact-partner img{filter:invert(1)}" +
    "::selection{background:#4a48a8;color:#fff}";

  function build() {
    queued = false;
    if (!on) return;
    var css = "";
    Array.prototype.forEach.call(d.styleSheets, function (s) {
      var node = s.ownerNode, list;
      if (!node || node.id === ID || s.disabled) return;
      try { list = s.cssRules; } catch (e) { return; } // Bootstrap і шрифти з чужого домену
      var hit = cache.get(node);
      if (!hit || hit.n !== list.length || hit.s !== s) { hit = { n: list.length, s: s, css: rules(list) }; cache.set(node, hit); }
      var media = s.media && s.media.mediaText;
      if (media === "print") return;
      css += media && media !== "all" ? "@media " + media + "{" + hit.css + "}" : hit.css;
    });
    if (!out) { out = d.createElement("style"); out.id = ID; }
    var text = css + EXTRA;
    if (out.textContent !== text) out.textContent = text;
    // Завжди останнім: однакова специфічність, тож вирішує порядок.
    // Частина сторінок має <style> у тілі, тому стаємо після <body>, щойно він з'явився.
    var home = d.body ? root : d.head || root;
    if (out.parentNode !== home || home.lastElementChild !== out) home.appendChild(out);
  }
  function queue() { if (on && !queued) { queued = true; Promise.resolve().then(build); } }

  var observer = w.MutationObserver && new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].addedNodes.length; j++) {
      var n = list[i].addedNodes[j];
      if (n.id !== ID && (n.nodeName === "STYLE" || (n.nodeName === "LINK" && /stylesheet/.test(n.rel)))) return queue();
    }
  });
  // Під час розбору сторінки <style> може бути прочитаний не до кінця — перебудовуємо, коли все готово.
  d.addEventListener("DOMContentLoaded", function () { cache = new WeakMap(); queue(); });
  // Таблиця стилів, додана посиланням, читається лише після завантаження.
  d.addEventListener("load", function (e) { if (e.target && e.target.nodeName === "LINK") queue(); }, true);

  function apply(dark) {
    on = dark;
    if (dark) {
      root.setAttribute("data-theme", "dark"); root.setAttribute("data-bs-theme", "dark");
      build();
      if (observer) observer.observe(root, { childList: true, subtree: true });
    } else {
      root.removeAttribute("data-theme"); root.removeAttribute("data-bs-theme");
      if (observer) observer.disconnect();
      if (out && out.parentNode) out.parentNode.removeChild(out);
    }
    d.dispatchEvent(new CustomEvent("pm-theme", { detail: dark ? "dark" : "light" }));
  }
  function saved() { return /(?:^|;\s*)pm_theme=dark(?:;|$)/.test(d.cookie); }
  function set(dark) {
    var site = /(^|\.)promedia\.report$/.test(w.location.hostname);
    d.cookie = "pm_theme=" + (dark ? "dark" : "light") + ";path=/;max-age=31536000;SameSite=Lax" + (site ? ";domain=.promedia.report" : "") + (w.location.protocol === "https:" ? ";Secure" : "");
    apply(dark);
  }
  w.PMTheme = { set: set, isDark: function () { return on; }, convert: convert };
  if (saved()) apply(true);
  // Повернулися кнопкою «Назад», а тему тим часом змінили на іншій сторінці.
  w.addEventListener("pageshow", function (e) { if (e.persisted && saved() !== on) apply(saved()); });
})(window, document);
