// Медіарік 2026: банер на місці великого фото, відкриває сторіз /mediarik/ (docs/mediarik.md).
// Рішення Андрія Яніцького 28.12.2026: з 12:00 до 20:00 за Києвом; якщо о 16:00 вийшов матеріал
// з великим фото — до його виходу. Хто вже подивився, банера більше не бачить.
(function () {
  "use strict";
  if (window.__PM_MEDIARIK__) return;
  window.__PM_MEDIARIK__ = true;
  var ORIGIN = "https://news.promedia.report";
  var DAYS = ["2026-12-29", "2026-12-30", "2026-12-31"];
  var FROM = 12, TO = 20;
  var query = new URLSearchParams(location.search);
  var preview = query.get("mediarik") === "1"; // перегляд поза розкладом
  if (["promedia.report", "www.promedia.report", "news.promedia.report"].indexOf(location.hostname) < 0) return;
  if (location.pathname !== "/" || query.has("tag") || query.has("sort") || query.has("q") || query.has("page")) return;

  function kyiv(date) {
    var p = {};
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + "-" + p.month + "-" + p.day, hour: Number(p.hour) };
  }
  function seen() { return /(^|;\s*)pm_mediarik=1/.test(document.cookie); }
  function markSeen() { document.cookie = "pm_mediarik=1;path=/;domain=.promedia.report;max-age=2592000;SameSite=Lax;Secure"; }
  function main() { return document.querySelector(".feed-lead-main, .pm-news-lead-main"); }
  // Чи вийшов сьогодні після 12:00 новий великий матеріал: тоді місце його.
  function newHero(now) {
    var time = main() && main().querySelector("time[datetime]");
    var d = time && new Date(time.getAttribute("datetime"));
    if (!d || isNaN(d.getTime())) return false;
    var k = kyiv(d);
    return k.day === now.day && k.hour >= FROM;
  }
  function due() {
    if (preview) return true;
    var now = kyiv(new Date());
    return !seen() && DAYS.indexOf(now.day) >= 0 && now.hour >= FROM && now.hour < TO && !newHero(now);
  }

  var banner = null, overlay = null, before = null;
  function styles() {
    if (document.getElementById("pm-mediarik-css")) return;
    var s = document.createElement("style");
    s.id = "pm-mediarik-css";
    s.textContent =
      ".pm-mdr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0 clamp(16px,3%,28px);width:100%;flex:none;margin:0 0 24px;padding:clamp(16px,2.6%,26px);background:#f3f1ea;border:1px solid #171611;color:#171611;font-family:Montserrat,Arial,sans-serif;cursor:pointer;text-align:left}" +
      ".pm-mdr:focus-visible{outline:3px solid #0d0c5c;outline-offset:3px}" +
      ".pm-mdr b{grid-column:1/-1;display:block;font-weight:800;font-size:clamp(50px,7.6vw,104px);line-height:1;letter-spacing:-.05em;text-align:center;padding-bottom:10px;border-bottom:5px double #171611}" +
      ".pm-mdr small{grid-column:1/-1;display:flex;justify-content:space-between;gap:12px;padding:7px 0;margin-bottom:16px;border-bottom:1px solid #171611;font-size:13px;font-weight:600;line-height:1.3}" +
      ".pm-mdr div{display:flex;flex-direction:column;align-items:flex-start;gap:14px}" +
      ".pm-mdr strong{font-size:clamp(22px,2.7vw,34px);font-weight:700;line-height:1.15;letter-spacing:-.015em}" +
      ".pm-mdr span{font-size:15px;font-weight:500;line-height:1.45}" +
      ".pm-mdr i{margin-top:auto;padding:13px 20px;background:#171611;color:#f3f1ea;font-style:normal;font-weight:700;font-size:16px;line-height:1.2}" +
      ".pm-mdr em{display:block;min-height:clamp(190px,21vw,270px);border:1px solid rgba(23,22,17,.4);background-size:cover;background-position:50% 0;animation:pm-mdr 14s ease-in-out infinite alternate}" +
      "@keyframes pm-mdr{to{background-position:50% 45%}}" +
      "@media(max-width:620px){.pm-mdr{grid-template-columns:minmax(0,1fr)}.pm-mdr b{font-size:17vw}.pm-mdr small{margin-bottom:12px}.pm-mdr em{order:1;min-height:180px;margin-bottom:14px}.pm-mdr div{order:2}.pm-mdr i{width:100%;box-sizing:border-box;text-align:center}}" +
      ".pm-mdr-ov{position:fixed;inset:0;z-index:2147483000;background:#f3f1ea;clip-path:inset(30% 6%);transition:clip-path .5s cubic-bezier(.7,0,.2,1)}.pm-mdr-ov.on{clip-path:inset(0)}" +
      ".pm-mdr-ov iframe{display:block;width:100%;height:100%;border:0}" +
      "@media(prefers-reduced-motion:reduce){.pm-mdr em{animation:none}.pm-mdr-ov{transition:none}}";
    document.head.appendChild(s);
  }
  function hide() { if (banner) { banner.remove(); banner = null; } }
  function show() {
    var box = main();
    if (banner || !box) return;
    styles();
    var pages = ["sputnik", "lindbergh", "armistice", "veday", "titanic"], day = Number(kyiv(new Date()).day.slice(8));
    banner = document.createElement("button");
    banner.type = "button";
    banner.className = "pm-mdr";
    banner.setAttribute("aria-label", "Медіарік 2026. Що запам’ятала ProMedia. Поглянути");
    var date = new Intl.DateTimeFormat("uk", { timeZone: "Europe/Kyiv", day: "numeric", month: "long", year: "numeric" }).format(new Date()).replace(/\s*р\.$/, "");
    banner.innerHTML = "<b>Медіарік</b><small><u style='text-decoration:none'>" + date + "</u><u style='text-decoration:none'>Ціна: 3 хвилини</u></small>" +
      "<div><strong>Рік у медіа: що запам’ятала ProMedia</strong><span>Вгадайте цифри й слово року та отримайте шпальту зі своїм заголовком.</span><i>Читати номер →</i></div>" +
      '<em style="background-image:url(' + ORIGIN + "/mediarik/" + pages[day % 5] + '.jpg)"></em>';
    banner.addEventListener("click", open);
    // На телефоні — над усім блоком, на комп'ютері — у колонці великого фото.
    (window.matchMedia("(max-width:620px)").matches ? box.parentNode : box).prepend(banner);
  }
  function open() {
    if (overlay) return;
    markSeen();
    if (typeof window.gtag === "function") window.gtag("event", "mediarik_open", { mediarik_site: location.hostname });
    before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    overlay = document.createElement("div");
    overlay.className = "pm-mdr-ov";
    var f = document.createElement("iframe");
    f.title = "Медіарік 2026";
    f.allow = "autoplay; web-share; clipboard-write";
    f.src = ORIGIN + "/mediarik/";
    f.addEventListener("load", function () { f.focus(); });
    overlay.appendChild(f);
    document.body.appendChild(overlay);
    void overlay.offsetWidth;
    overlay.classList.add("on");
  }
  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    document.documentElement.style.overflow = before || "";
    preview = false;
    hide();
  }
  window.addEventListener("message", function (e) {
    if (e.origin === ORIGIN && e.data === "pm-mediarik-close") close();
  });
  function tick() { if (overlay) return; if (due()) show(); else hide(); }
  tick();
  // Блок новин на promedia.report з'являється після відповіді API.
  var tries = 0, wait = setInterval(function () { tick(); if (banner || ++tries > 20) clearInterval(wait); }, 500);
  setInterval(tick, 30000);
})();
