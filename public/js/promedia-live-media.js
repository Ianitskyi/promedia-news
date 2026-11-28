// Беззвучні зациклені відео (обкладинки й [loop] у тексті), 29.11.2026.
// Вмикаються лише на екрані; при «зменшити рух» або режимі економії трафіку лишається постер
// і кнопка ▶. Кнопка ⏸/▶ — для доступності (рух довший за 5 секунд має зупинятися).
(function () {
  var videos = document.querySelectorAll("video[data-pm-autoplay]");
  if (!videos.length) return;
  var lang = (document.documentElement.lang || "uk").slice(0, 3);
  var L = {
    uk: ["Пауза", "Відтворити"], en: ["Pause", "Play"], crh: ["Toqtat", "Oynat"], de: ["Pause", "Abspielen"], pl: ["Pauza", "Odtwórz"]
  };
  var labels = L[lang] || L[lang.slice(0, 2)] || L.en;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var conn = navigator.connection || {};
  var saveData = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
  var auto = !reduce && !saveData;

  function setState(btn, playing) {
    if (!btn) return;
    btn.hidden = false;
    btn.setAttribute("data-state", playing ? "playing" : "paused");
    btn.setAttribute("aria-label", playing ? labels[0] : labels[1]);
  }

  Array.prototype.forEach.call(videos, function (v) {
    v.muted = true;
    var btn = v.nextElementSibling && v.nextElementSibling.hasAttribute("data-pm-video-toggle") ? v.nextElementSibling : null;
    var userPaused = !auto;
    function play() { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () { setState(btn, false); }); }
    v.addEventListener("playing", function () { setState(btn, true); });
    v.addEventListener("pause", function () { setState(btn, false); });
    setState(btn, false);
    if (btn) btn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
    });
    if (!("IntersectionObserver" in window)) { if (!userPaused) play(); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && en.intersectionRatio >= 0.5) { if (!userPaused) play(); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: [0, 0.5] }).observe(v);
  });
})();
