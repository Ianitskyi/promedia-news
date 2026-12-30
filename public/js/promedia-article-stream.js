// Безкінечна стрічка на телефоні (рішення Андрія Яніцького, 30.12.2026): коли читач наближається до кінця,
// під новиною з'являється наступна — у порядку стрічки, тією самою мовою. Адреса, заголовок вкладки,
// мовні версії й перегляд у GA4 (promedia-analytics.js стежить за history) змінюються разом із новиною на екрані.
(function () {
  "use strict";
  var page = document.querySelector(".article-page");
  var first = page && page.querySelector(".article-main");
  if (!first || !first.querySelector(".article-swipe-nav") || !window.matchMedia || !window.fetch || !window.DOMParser) return;
  var PHONE = window.matchMedia("(max-width: 899px)");
  if ((navigator.connection || {}).saveData) return; // економія трафіку: лишається картка «Наступна новина»

  // Що змінюється в <head>, коли на екрані інша новина (потрібно для перемикача мов, «Поширити» й аналітики).
  var HEAD = 'link[rel="canonical"], link[rel="alternate"][hreflang], script[type="application/ld+json"], meta[name="description"], meta[property^="article:"], meta[property^="og:"]';
  // Що лишаємо після тексту доданої новини; пожертва, підписка, коментарі та промо є під першою.
  var AFTER_BODY = ".article-ai-translation, .article-tags-bottom, .story-box, .article-swipe-nav, .people-box";
  var MAX_FAILS = 3;

  function headOf(doc) {
    return Array.prototype.map.call(doc.head.querySelectorAll(HEAD), function (n) { return document.importNode(n, true); });
  }

  var items = [{ el: first, url: location.pathname + location.search + location.hash, title: document.title, head: headOf(document) }];
  var current = items[0], loading = false, fails = 0, retryAt = 0;

  function path(url) { return url.replace(/[?#].*$/, "").replace(/^.*(\/article\/)/, "$1"); }

  function show(item) {
    // Перемикач мов у липкій шапці має вести на переклад новини, яка зараз на екрані.
    // Якщо перекладу ще немає, сервер сам переадресує на англійську.
    var from = path(current.url), to = path(item.url);
    Array.prototype.forEach.call(document.querySelectorAll(".pm-global-lang a[href]"), function (a) {
      if (path(a.href) === from) a.href = a.href.replace(from, to);
    });
    current = item;
    Array.prototype.forEach.call(document.head.querySelectorAll(HEAD), function (n) { n.remove(); });
    item.head.forEach(function (n) { document.head.appendChild(n); });
    document.title = item.title;
    history.replaceState(history.state, "", item.url);
  }

  function trim(main, doc, url) {
    Array.prototype.forEach.call(main.querySelectorAll("script, .article-back, .google-source-cta"), function (n) { n.remove(); });
    var body = main.querySelector(".article-body");
    if (!body) return null;
    for (var n = body.nextElementSibling; n;) {
      var following = n.nextElementSibling;
      if (!n.matches(AFTER_BODY)) n.remove();
      n = following;
    }
    var comments = doc.getElementById("comments-title");
    if (comments) {
      var p = document.createElement("p"), a = document.createElement("a");
      p.className = "article-next-comments";
      a.href = url + "#comments";
      a.textContent = comments.textContent + " →";
      p.appendChild(a);
      main.insertBefore(p, main.querySelector(".article-swipe-nav"));
    }
    return main;
  }

  function loadNext() {
    var last = items[items.length - 1], nav = last.el.querySelector(".article-swipe-nav");
    var url = nav && nav.getAttribute("data-next-url");
    if (!url || loading || fails >= MAX_FAILS || Date.now() < retryAt) return;
    if (items.some(function (i) { return i.url === url; })) return;
    loading = true;
    fetch(url).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var source = doc.querySelector(".article-main");
      var main = source && trim(document.importNode(source, true), doc, url);
      if (!main) throw new Error("no article");
      var mark = document.createElement("p");
      mark.className = "article-next-mark";
      mark.textContent = nav.getAttribute("data-next-label") || "";
      main.classList.add("article-main--next");
      main.insertBefore(mark, main.firstChild);
      last.el.insertAdjacentElement("afterend", main);
      if (last.el !== first) nav.hidden = true; // новина вже нижче — картка її лише повторювала б
      items.push({ el: main, url: url, title: doc.title, head: headOf(doc) });
      document.dispatchEvent(new CustomEvent("pm:article-added", { detail: main }));
      fails = 0;
      loading = false;
      check();
    }).catch(function () { fails += 1; retryAt = Date.now() + 4000; loading = false; });
  }

  function check() {
    if (!PHONE.matches) return;
    var line = window.innerHeight * 0.4, visible = items[0];
    for (var i = 1; i < items.length; i += 1) if (items[i].el.getBoundingClientRect().top <= line) visible = items[i];
    if (visible !== current) show(visible);
    if (items[items.length - 1].el.getBoundingClientRect().bottom < window.innerHeight * 2.5) loadNext();
  }

  var queued = false;
  window.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; check(); });
  }, { passive: true });
})();
