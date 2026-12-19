// Час публікації в місцевому часі читача (рішення Андрія Яніцького, 03.12.2026).
// Сервер віддає <time datetime="…" data-pm-time="…"> з київським часом як запасним варіантом;
// цей скрипт перераховує його в пояс браузера.
//   feed    — картки й головна: «12 хв тому» (до 3 год), «14:35», «Вчора, 21:10», «01.12, 21:10»;
//   list    — список заголовків: «12 хв тому» або «14:35», а дні розділяють підписи «Вчора, 2 грудня»;
//   article — сторінка новини: «03.12.2026, 14:35», а якщо пояс не київський — ще «(14:35 за Києвом)».
(function () {
  "use strict";
  if (window.PMTime) return;

  var KYIV = "Europe/Kyiv";
  var RELATIVE_MS = 3 * 60 * 60 * 1000;
  var LOCALES = { uk: "uk-UA", en: "en-GB", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP", crh: "uk-UA" };
  var WORDS = {
    uk: { now: "щойно", today: "Сьогодні", yesterday: "Вчора", kyiv: "за Києвом" },
    en: { now: "just now", today: "Today", yesterday: "Yesterday", kyiv: "Kyiv time" },
    de: { now: "gerade eben", today: "Heute", yesterday: "Gestern", kyiv: "Kyjiw" },
    pl: { now: "przed chwilą", today: "Dzisiaj", yesterday: "Wczoraj", kyiv: "czasu kijowskiego" },
    fr: { now: "à l’instant", today: "Aujourd’hui", yesterday: "Hier", kyiv: "heure de Kyiv" },
    ja: { now: "たった今", today: "今日", yesterday: "昨日", kyiv: "キーウ時間" },
    crh: { now: "şimdi", today: "Bugün", yesterday: "Dün", kyiv: "Kyiv vaqtı" }
  };
  var CRH_MONTHS = ["yanvar", "fevral", "mart", "aprel", "mayıs", "iyün", "iyül", "avgust", "sentâbr", "oktâbr", "noyabr", "dekabr"];

  function pageLang() {
    var l = (document.documentElement.lang || "uk").toLowerCase();
    for (var k in WORDS) if (l.indexOf(k) === 0) return k;
    return "uk";
  }
  function words(lang) { return WORDS[lang] || WORDS.uk; }
  function locale(lang) { return LOCALES[lang] || "uk-UA"; }

  function fmt(date, lang, opts, tz) {
    var o = {}; for (var k in opts) o[k] = opts[k];
    if (tz) o.timeZone = tz;
    return new Intl.DateTimeFormat(locale(lang), o).format(date);
  }
  function hm(date, lang, tz) { return fmt(date, lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, tz); }
  function dayKey(date) { return date.getFullYear() + "-" + date.getMonth() + "-" + date.getDate(); }
  function daysAgo(date, now) {
    var a = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((b - a) / 86400000);
  }

  function relative(date, now, lang) {
    var diff = now - date;
    if (diff < 0 || diff >= RELATIVE_MS) return "";
    var min = Math.floor(diff / 60000);
    if (min < 1) return words(lang).now;
    if (lang === "crh") return min < 60 ? min + " daqqa evel" : Math.floor(min / 60) + " saat evel";
    var rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: "always", style: "short" });
    return min < 60 ? rtf.format(-min, "minute") : rtf.format(-Math.floor(min / 60), "hour");
  }

  function shortDate(date, now, lang) {
    var same = date.getFullYear() === now.getFullYear();
    return fmt(date, lang, same ? { day: "2-digit", month: "2-digit" } : { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function feedText(date, now, lang) {
    var rel = relative(date, now, lang);
    if (rel) return rel;
    var ago = daysAgo(date, now);
    if (ago === 0) return hm(date, lang);
    if (ago === 1) return words(lang).yesterday + ", " + hm(date, lang);
    return shortDate(date, now, lang) + ", " + hm(date, lang);
  }

  function dayLabel(date, now, lang) {
    var ago = daysAgo(date, now);
    var dm = lang === "crh" ? date.getDate() + " " + CRH_MONTHS[date.getMonth()] : fmt(date, lang, { day: "numeric", month: "long" });
    if (date.getFullYear() !== now.getFullYear()) dm += " " + date.getFullYear();
    if (ago === 0) return words(lang).today + ", " + dm;
    if (ago === 1) return words(lang).yesterday + ", " + dm;
    if (ago < 7 && lang !== "crh") {
      var wd = fmt(date, lang, { weekday: "long" });
      return wd.charAt(0).toUpperCase() + wd.slice(1) + ", " + dm;
    }
    return dm.charAt(0).toUpperCase() + dm.slice(1);
  }

  function articleText(date, lang) {
    var text = fmt(date, lang, { day: "2-digit", month: "2-digit", year: "numeric" }) + ", " + hm(date, lang);
    var local = hm(date, lang), kyiv = hm(date, lang, KYIV);
    if (local !== kyiv) text += " (" + kyiv + " " + words(lang).kyiv + ")";
    return text;
  }

  function parse(el) {
    var d = new Date(el.getAttribute("datetime"));
    return isNaN(d.getTime()) ? null : d;
  }

  function isVisible(el) { return el.getClientRects().length > 0; }

  // Підписи днів у списку заголовків: перед першою видимою новиною не за сьогодні
  // і там, де змінюється день. Закріплена новина в розрахунок не йде.
  function layoutDays(list, now, lang) {
    var old = list.querySelectorAll(".pm-day-divider");
    for (var i = 0; i < old.length; i += 1) old[i].parentNode.removeChild(old[i]);
    var prev = dayKey(now);
    var items = list.children;
    for (var j = 0; j < items.length; j += 1) {
      var li = items[j];
      var t = li.querySelector('time[data-pm-time="list"]');
      if (!t || !isVisible(li)) continue;
      var d = parse(t);
      if (!d) continue;
      var key = dayKey(d);
      if (key !== prev) {
        var div = document.createElement("span");
        div.className = "pm-day-divider";
        div.textContent = dayLabel(d, now, lang);
        li.insertBefore(div, li.firstChild);
        li.classList.add("pm-has-day");
      } else {
        li.classList.remove("pm-has-day");
      }
      prev = key;
    }
  }

  function injectStyles() {
    if (document.getElementById("pm-time-styles")) return;
    var s = document.createElement("style");
    s.id = "pm-time-styles";
    s.textContent = ".pm-day-divider{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:.02em;color:#6b6a85}" +
      ".pm-day-divider::after{content:'';flex:1;height:1px;background:#e2e2ec}" +
      "time[data-pm-time]{font-variant-numeric:tabular-nums;white-space:nowrap}" +
      "time.pm-time--fresh{color:#b36a00}";
    document.head.appendChild(s);
  }

  function refresh(root) {
    root = root || document;
    var lang = pageLang();
    var now = new Date();
    var els = root.querySelectorAll("time[data-pm-time]");
    var lists = [];
    for (var i = 0; i < els.length; i += 1) {
      var el = els[i], d = parse(el);
      if (!d) continue;
      var mode = el.getAttribute("data-pm-time");
      var text;
      if (mode === "article") text = articleText(d, lang);
      else if (mode === "list") {
        text = relative(d, now, lang) || hm(d, lang);
        var list = el.closest("ol,ul");
        if (list && lists.indexOf(list) === -1) lists.push(list);
      } else text = feedText(d, now, lang);
      var fresh = mode !== "article" && !!relative(d, now, lang);
      if (el.textContent !== text) el.textContent = text;
      el.classList.toggle("pm-time--fresh", fresh);
      if (!el.title) el.title = articleText(d, lang);
    }
    for (var j = 0; j < lists.length; j += 1) layoutDays(lists[j], now, lang);
  }

  var timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(function () { refresh(); }, 80); }

  function start() {
    injectStyles();
    refresh();
    setInterval(refresh, 60000);
    if (window.matchMedia) {
      var mq = window.matchMedia("(max-width: 860px)");
      if (mq.addEventListener) mq.addEventListener("change", schedule);
    }
    window.addEventListener("resize", schedule);
    // Стрічка довантажує картки («Більше новин»), а головна promedia.report будує список скриптом.
    if (window.MutationObserver) {
      new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i += 1) {
          var added = records[i].addedNodes;
          for (var j = 0; j < added.length; j += 1) {
            var n = added[j];
            if (n.nodeType === 1 && (n.matches("time[data-pm-time]") || n.querySelector("time[data-pm-time]"))) { schedule(); return; }
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.PMTime = { refresh: refresh, feedText: feedText, articleText: articleText };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
