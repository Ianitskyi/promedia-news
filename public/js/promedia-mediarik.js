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
      ".pm-mdr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(16px,3%,32px);width:100%;flex:none;margin:0 0 24px;padding:clamp(18px,3.4%,34px);border-radius:8px;background:#ffac33;color:#0d0c5c;font-family:Montserrat,Arial,sans-serif;cursor:pointer;text-align:left}" +
      ".pm-mdr:focus-visible{outline:3px solid #0d0c5c;outline-offset:3px}" +
      ".pm-mdr div{display:flex;flex-direction:column;align-items:flex-start;gap:12px}" +
      ".pm-mdr strong{font-size:clamp(38px,4.6vw,62px);font-weight:900;line-height:1;letter-spacing:-.04em}" +
      ".pm-mdr span{font-size:17px;font-weight:600;line-height:1.4}" +
      ".pm-mdr i{margin-top:auto;padding:14px 24px;border-radius:12px;background:#0d0c5c;color:#fff;font-style:normal;font-weight:700;font-size:16px;line-height:1.2}" +
      ".pm-mdr em{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:clamp(110px,12vw,165px);gap:8px;font-style:normal}" +
      ".pm-mdr b,.pm-mdr u{display:grid;place-items:center;border-radius:12px;text-decoration:none}" +
      ".pm-mdr b{background:#0d0c5c;color:#ffac33;font-weight:900;font-size:clamp(64px,7vw,100px);line-height:1;letter-spacing:-.06em}" +
      ".pm-mdr u{background:url(" + ORIGIN + "/mediarik/ki.jpg) 22% 60%/auto 190%;animation:pm-mdr 9s ease-in-out infinite alternate}.pm-mdr b+u+u{background-position:84% 60%;animation-direction:alternate-reverse}" +
      "@keyframes pm-mdr{from{background-position:8% 60%}to{background-position:94% 60%}}" +
      ".pm-mdr small{grid-column:1/-1;margin-top:-6px;font-size:12px;font-weight:500;line-height:1.35}" +
      "@media(max-width:620px){.pm-mdr{grid-template-columns:minmax(0,1fr);gap:16px}.pm-mdr em{grid-auto-rows:26vw}.pm-mdr b{font-size:24vw}.pm-mdr i{width:100%;box-sizing:border-box;text-align:center;margin-top:4px}}" +
      ".pm-mdr-ov{position:fixed;inset:0;z-index:2147483000;background:#ffac33;clip-path:inset(30% 6%);transition:clip-path .5s cubic-bezier(.7,0,.2,1)}.pm-mdr-ov.on{clip-path:inset(0)}" +
      ".pm-mdr-ov iframe{display:block;width:100%;height:100%;border:0}" +
      "@media(prefers-reduced-motion:reduce){.pm-mdr u{animation:none}.pm-mdr-ov{transition:none}}";
    document.head.appendChild(s);
  }
  function hide() { if (banner) { banner.remove(); banner = null; } }
  function show() {
    var box = main();
    if (banner || !box) return;
    styles();
    banner = document.createElement("button");
    banner.type = "button";
    banner.className = "pm-mdr";
    banner.setAttribute("aria-label", "Медіарік 2026. Що запам’ятала ProMedia. Поглянути");
    banner.innerHTML = "<div><strong>Медіарік 2026</strong><span>Що запам’ятала ProMedia. Вгадайте цифри й слово року та отримайте свій заголовок.</span><i>Поглянути →</i></div>" +
      "<em aria-hidden='true'><b>20</b><u></u><u></u><b>26</b></em><small>На фото команда The Kyiv Independent. Фото: Богдана Фергюсон</small>";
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
