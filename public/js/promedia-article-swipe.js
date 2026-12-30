// Гортання новин свайпом на телефоні (рішення Андрія Яніцького, 30.12.2026):
// уліво — наступна (старіша) новина, управо — попередня (новіша), у порядку стрічки й тією самою мовою.
// Гортається та новина, якої торкнулися: у безкінечній стрічці їх на сторінці кілька.
// Сусідів дає сервер у .article-swipe-nav кожної новини. Без цього скрипта картка «Наступна новина» працює як звичайне посилання.
(function () {
  "use strict";
  var page = document.querySelector(".article-page");
  var nav = null, main = null;
  if (!page || !document.querySelector(".article-swipe-nav") || !("ontouchstart" in window) || !window.matchMedia) return;

  var PHONE = window.matchMedia("(max-width: 899px)");
  var CALM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var EDGE = 32;      // біля краю екрана — системний жест «назад»
  var LOCK = 12;      // з якого зсуву вирішуємо, це гортання вбік чи прокручування
  var IGNORE = "input, textarea, select, button, audio, video, iframe, canvas, [contenteditable], [data-gallery], .article-comments";

  var start = null, dx = 0, mode = "", leaving = false, hint = null;

  function neighbour(dir) {
    var url = nav.getAttribute("data-" + dir + "-url");
    return url ? { url: url, title: nav.getAttribute("data-" + dir + "-title") || "", label: nav.getAttribute("data-" + dir + "-label") || "" } : null;
  }

  // Галереї, таблиці та інші блоки, що самі гортаються вбік, не чіпаємо.
  function blocked(target) {
    var el = target && target.nodeType === 1 ? target : target && target.parentElement;
    main = el && el.closest(".article-main");
    nav = main && main.querySelector(".article-swipe-nav");
    if (!nav || el.closest(IGNORE)) return true;
    for (; el && el !== main; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    }
    return false;
  }

  function track(name, params) {
    try { if (window.ProMediaAnalytics) window.ProMediaAnalytics.track(name, params); } catch (_) { /* аналітика не має заважати гортанню */ }
  }

  function showHint(dir, item, ready) {
    if (!hint) {
      hint = document.createElement("div");
      hint.setAttribute("aria-hidden", "true");
      hint.appendChild(document.createElement("span"));
      hint.appendChild(document.createElement("strong"));
      document.body.appendChild(hint);
    }
    hint.className = "article-swipe-hint article-swipe-hint--" + dir + (ready ? " is-ready" : "");
    hint.firstChild.textContent = item.label;
    hint.lastChild.textContent = item.title;
  }

  function reset() {
    if (hint) { hint.remove(); hint = null; }
    main.style.transition = CALM.matches ? "" : "transform .18s ease-out";
    main.style.transform = "";
    start = null; dx = 0; mode = "";
  }

  function threshold() { return Math.min(110, window.innerWidth * 0.26); }
  function open(url) { window.location.href = url; }

  page.addEventListener("touchstart", function (e) {
    if (leaving) return;
    if (start) { reset(); return; } // другий палець — це збільшення, а не гортання
    if (e.touches.length !== 1 || !PHONE.matches) return;
    if (window.visualViewport && window.visualViewport.scale > 1.05) return;
    var t = e.touches[0];
    if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE || blocked(e.target)) return;
    start = { x: t.clientX, y: t.clientY };
    dx = 0; mode = "";
  }, { passive: true });

  page.addEventListener("touchmove", function (e) {
    if (!start || leaving) return;
    if (e.touches.length !== 1) { reset(); return; }
    var x = e.touches[0].clientX - start.x, y = e.touches[0].clientY - start.y;
    if (!mode) {
      if (Math.abs(x) < LOCK && Math.abs(y) < LOCK) return;
      // Читач виділяє текст або прокручує сторінку — не гортаємо.
      if (Math.abs(x) < Math.abs(y) * 1.5 || String(window.getSelection && window.getSelection())) { start = null; return; }
      mode = "swipe";
    }
    if (e.cancelable) e.preventDefault();
    dx = x;
    var dir = dx < 0 ? "next" : "prev", item = neighbour(dir);
    main.style.transition = "none";
    // Немає куди гортати — сторінка лише трохи пружинить.
    if (!CALM.matches) main.style.transform = "translateX(" + (item ? dx : dx * 0.15) + "px)";
    if (item) showHint(dir, item, Math.abs(dx) >= threshold());
    else if (hint) { hint.remove(); hint = null; }
  }, { passive: false });

  page.addEventListener("touchend", function () {
    if (!start || leaving) return;
    var dir = dx < 0 ? "next" : "prev", item = mode === "swipe" && neighbour(dir);
    if (!item || Math.abs(dx) < threshold()) { reset(); return; }
    leaving = true;
    track("article_swipe", { direction: dir });
    if (!CALM.matches) {
      main.style.transition = "transform .18s ease-in";
      main.style.transform = "translateX(" + (dx < 0 ? "-100%" : "100%") + ")";
    }
    setTimeout(function () { open(item.url); }, CALM.matches ? 0 : 160);
  });
  page.addEventListener("touchcancel", function () { if (start && !leaving) reset(); });

  page.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".article-swipe-nav a")) track("next_article_click", { direction: "next" });
  });

  // Повернення кнопкою «назад»: браузер відновлює сторінку зі зсувом — прибираємо його.
  window.addEventListener("pageshow", function (e) { if (e.persisted && main) { leaving = false; reset(); } });
})();
