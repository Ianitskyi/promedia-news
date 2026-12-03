(function () {
  "use strict";

  var NEWS_ORIGIN = "https://news.promedia.report";
  // Головна новина (card_style "hero", інакше найсвіжіша) + п'ять наступних заголовків.
  var API_URL = NEWS_ORIGIN + "/api/articles?limit=12&withHero=1";
  // Німецька головна бере більше новин, бо показує лише перекладені.
  var API_URL_DE = NEWS_ORIGIN + "/api/articles?limit=40&withHero=1";
  var LIST_SIZE = 9; // на комп'ютері видно 5, на мобільному всі 9
  var retryCount = 0;
  var maxRetries = 3;

  // "en", "crh" (кримськотатарська латинкою) або "uk".
  function pageLang() {
    var htmlLang = document.documentElement.lang.toLowerCase();
    var path = window.location.pathname;
    if (htmlLang.indexOf("crh") === 0 || path === "/crh" || path.indexOf("/crh/") === 0) return "crh";
    if (htmlLang.indexOf("en") === 0 || path === "/en" || path.indexOf("/en/") === 0) return "en";
    if (htmlLang.indexOf("de") === 0 || path === "/de" || path.indexOf("/de/") === 0) return "de";
    // Польська головна: польські новини (з 29.11.2026); поки їх менше трьох — англійські (див. нижче).
    if (htmlLang.indexOf("pl") === 0 || path === "/pl" || path.indexOf("/pl/") === 0) return "pl";
    // Французька головна (з 29.11.2026, етап 1): французьких новин ще немає — показуємо англійські й ведемо на /en/.
    if (htmlLang.indexOf("fr") === 0 || path === "/fr" || path.indexOf("/fr/") === 0) return "fr"; // з 30.11.2026; поки французьких менше трьох — англійські
    return "uk";
  }

  function absoluteNewsUrl(path) {
    try { return new URL(path, NEWS_ORIGIN).href; }
    catch (err) { return NEWS_ORIGIN; }
  }

  // Мова — перший сегмент шляху: /en/article/<slug>, /crh/article/<slug>.
  function articleUrl(item, lang) {
    var url = new URL(absoluteNewsUrl(item.url || ("/article/" + item.slug)));
    if (lang !== "uk") url.pathname = "/" + lang + url.pathname;
    return url.href;
  }

  function formatDate(value, lang) {
    var date = new Date(value);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang === "de" ? "de-DE" : lang === "pl" ? "pl-PL" : lang === "fr" ? "fr-FR" : "uk-UA", {
      day: "2-digit", month: "2-digit", year: "numeric"
    }).format(date);
  }

  var RUBRICS = {
    "Пресреліз": { uk: "Пресреліз", en: "Press release", crh: "Basın bildirisi", de: "Pressemitteilung", pl: "Komunikat prasowy", fr: "Communiqué de presse" },
    "Анонс": { uk: "Анонс", en: "Announcement", crh: "İlân", de: "Ankündigung", pl: "Zapowiedź", fr: "Annonce" },
    "Новини": { uk: "Новини", en: "News", crh: "Haberler", de: "Nachrichten", pl: "Wiadomości", fr: "Actualités" },
    "Статті": { uk: "Статті", en: "Articles", crh: "Maqaleler", de: "Artikel", pl: "Artykuły", fr: "Articles" },
    "Заяви": { uk: "Заяви", en: "Statements", crh: "Beyanatlar", de: "Stellungnahmen", pl: "Oświadczenia", fr: "Déclarations" }
  };

  function localized(item, field, lang) {
    var suffix = lang === "en" ? "En" : lang === "crh" ? "Crh" : lang === "de" ? "De" : lang === "pl" ? "Pl" : lang === "fr" ? "Fr" : "";
    // Німецькою фото беремо англійське, якщо воно є (на ньому може бути текст).
    if ((lang === "de" || lang === "pl" || lang === "fr") && field === "coverImageUrl") return item.coverImageUrlEn || item.coverImageUrl || "";
    return (suffix && item[field + suffix]) || item[field] || "";
  }

  function rubric(item, lang) {
    var tags = Array.isArray(item.tags) ? item.tags : [];
    // A press release is labelled as such even if it also carries a regular rubric.
    if (tags.indexOf("Пресреліз") !== -1) return { key: "Пресреліз", label: RUBRICS["Пресреліз"][lang] || "Пресреліз" };
    if (tags.indexOf("Анонс") !== -1) return { key: "Анонс", label: RUBRICS["Анонс"][lang] || "Анонс" };
    for (var i = 0; i < tags.length; i += 1) {
      if (RUBRICS[tags[i]]) return { key: tags[i], label: RUBRICS[tags[i]][lang] || tags[i] };
    }
    return null;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function metaLine(item, lang) {
    var line = el("p", "pm-news-lead-meta");
    var r = rubric(item, lang);
    if (r) {
      line.appendChild(el("span", "pm-news-lead-rubric" + (r.key === "Пресреліз" ? " pm-news-lead-rubric--press" : r.key === "Анонс" ? " pm-news-lead-rubric--announce" : r.key === "Новини" ? "" : " pm-news-lead-rubric--alt"), r.label));
      line.appendChild(document.createTextNode(" · "));
    }
    line.appendChild(document.createTextNode(formatDate(item.publishedAt, lang)));
    return line;
  }

  function injectStyles() {
    if (document.getElementById("pm-news-lead-styles")) return;
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Montserrat:wght@400..800&display=swap";
    document.head.appendChild(font);
    var style = document.createElement("style");
    style.id = "pm-news-lead-styles";
    style.textContent = [
      ".pm-featured-news-grid.pm-news-lead-active{display:block!important;grid-template-columns:none!important}",
      ".pm-news-lead{display:flex;flex-wrap:wrap;gap:40px;align-items:flex-start;color:#15142f;text-align:left}",
      ".pm-news-lead-main{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px}",
      ".pm-news-lead-media{display:block}",
      ".pm-news-lead-media video{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;object-position:var(--pm-pos-d,50% 20%);border-radius:8px}",
      "@media (max-width:620px){.pm-news-lead-media video{aspect-ratio:4/3;object-position:var(--pm-pos-m,50% 20%)}}",
      ".pm-news-lead-badge{position:absolute;left:10px;top:10px;z-index:3;padding:3px 8px;border-radius:4px;background:rgba(20,20,30,.62);color:#fff;font:600 12px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;pointer-events:none}",
      // «Живе» фото (поле coverMotion з API; src/lib/liveMedia.js): рух лише поверх кадру, скінченний.
      ".pm-news-lead-media.pm-live{position:relative;overflow:hidden;border-radius:8px;isolation:isolate}",
      ".pm-live--zoom .pm-news-lead-photo{animation:pm-live-zoom 16s cubic-bezier(.25,.1,.25,1) .4s 1 both}",
      "@keyframes pm-live-zoom{from{transform:scale(1)}to{transform:scale(1.07)}}",
      ".pm-live--glint::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(115deg,transparent 0%,transparent 38%,rgba(255,255,255,.08) 44%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.08) 56%,transparent 62%,transparent 100%);background-size:250% 100%;background-repeat:no-repeat;mix-blend-mode:soft-light;animation:pm-live-glint 6.5s ease-in-out 1.2s 3 both}",
      "@keyframes pm-live-glint{0%{background-position:130% 0}45%,100%{background-position:-30% 0}}",
      ".pm-live--shimmer .pm-news-lead-photo{animation:pm-live-shimmer 4.5s ease-in-out .6s 4 both}",
      ".pm-live--zoom.pm-live--shimmer .pm-news-lead-photo{animation:pm-live-zoom 16s cubic-bezier(.25,.1,.25,1) .4s 1 both,pm-live-shimmer 4.5s ease-in-out .6s 4 both}",
      "@keyframes pm-live-shimmer{0%,100%{filter:none}50%{filter:brightness(1.07) saturate(1.12) contrast(1.02)}}",
      "@media (prefers-reduced-motion:reduce){.pm-live .pm-news-lead-photo,.pm-live::after{animation:none!important;transform:none!important;filter:none!important}.pm-live--glint::after{display:none}}",
      // Без точки фокусу з адмінки тримаємо верхню частину кадру: на портретах там обличчя.
      ".pm-news-lead-media img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;object-position:var(--pm-pos-d,50% 20%);border-radius:8px}",
      "@media (max-width:620px){.pm-news-lead-media img{aspect-ratio:4/3;object-position:var(--pm-pos-m,50% 20%)}}",
      // Вертикальне фото на десктопі: показуємо його цілим, а по боках — розмита копія того ж фото,
      // інакше в кадрі 16:9 лишається завелике обличчя.
      "@media (min-width:621px){.pm-news-lead-media--portrait{position:relative;overflow:hidden;border-radius:8px;aspect-ratio:16/9}" +
        ".pm-news-lead-media--portrait .pm-news-lead-blur{position:absolute;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px);object-fit:cover;filter:blur(24px) brightness(.9);aspect-ratio:auto;border-radius:0}" +
        ".pm-news-lead-media--portrait .pm-news-lead-photo{position:relative;height:100%;width:auto;max-width:100%;margin:0 auto;object-fit:contain;aspect-ratio:auto;border-radius:0}}",
      "@media (max-width:620px){.pm-news-lead-blur{display:none!important}}",
      ".pm-news-lead-title{margin:0;font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:clamp(22px,2.2vw,30px);line-height:1.18;font-weight:700}",
      ".pm-news-lead-title a,.pm-news-lead-item a{color:#0d0c5c;text-decoration:none}",
      "@media (hover:hover){.pm-news-lead-title a:hover,.pm-news-lead-item a:hover{color:#b36a00}}",
      ".pm-news-lead-item--important a,.pm-news-lead-title--important a{color:#b36a00}",
      "@media (hover:hover){.pm-news-lead-item--important a:hover,.pm-news-lead-title--important a:hover{color:#8a5200}}",
      ".pm-news-lead-excerpt{margin:0;font-size:16px;line-height:1.6;color:#44435e;max-width:720px}",
      ".pm-news-lead-meta{margin:0;font-size:12px;color:#6b6a85}",
      ".pm-news-lead-rubric{font-weight:400;color:#a88a5e}",
      ".pm-news-lead-rubric--alt{color:#7f7ea3}",
      ".pm-news-lead-rubric--press{color:#ad7d78}",
      ".pm-news-lead-rubric--announce{color:#739a7d}",
      ".pm-news-lead-side{flex:1 1 300px;min-width:0;background:#fff;border:1px solid #e7e7ef;border-radius:12px;padding:20px 24px;box-sizing:border-box}",
      ".pm-news-lead-side-title{margin:0;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0d0c5c;padding-bottom:12px;border-bottom:3px solid #ffac33}",
      ".pm-news-lead-list{list-style:none;margin:0;padding:0}",
      ".pm-news-lead-item{padding:14px 0;border-bottom:1px solid #e7e7ef;display:flex;flex-direction:column;gap:6px}",
      ".pm-news-lead-item:first-child{padding-top:0}",
      ".pm-news-lead-item:last-child{border-bottom:0}",
      ".pm-news-lead-item a{font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:16px;line-height:1.3;font-weight:700}",
      // 📌 Закріплена: світла заливка й булавка в кутку, без підпису (як на news.promedia.report).
      ".pm-news-lead-list .pm-news-lead-item--pinned{position:relative;background:#eef0fb;border-radius:10px;padding:12px 36px 12px 14px;margin:0 -14px 6px;border-bottom:0}",
      ".pm-news-lead-list .pm-news-lead-item--pinned:first-child{padding-top:12px}",
      ".pm-news-lead-pin{position:absolute;top:11px;right:11px;display:inline-flex;color:#0d0c5c}",
      ".pm-news-lead-pin svg{width:18px;height:18px;fill:currentColor;transform:rotate(30deg)}",
      "@media (max-width:620px){.pm-news-lead-newer .pm-news-lead-list .pm-news-lead-item--pinned{margin:0 0 6px}}",
      // Мобільний стиль головної promedia.report (padding:10px 0!important) з'їдав внутрішні відступи закріпленої картки.
      "body.homepage .pm-news-lead .pm-news-lead-list .pm-news-lead-item--pinned{padding:12px 36px 12px 14px!important}",
      "@media (max-width:620px){.pm-news-lead{gap:24px}.pm-news-lead-excerpt{font-size:15px}.pm-news-lead-side{padding:16px 20px}}",
      // Мобільний: новини, що вийшли після головної, — над нею; у списку 9 заголовків замість 5.
      ".pm-news-lead-newer,.pm-news-lead-item--extra{display:none}",
      ".pm-news-lead-newer{flex:1 1 100%;min-width:0}",
      // Мобільний: головна з фото — на білій картці, список під нею — без рамки (як на news.promedia.report).
      "@media (max-width:620px){.pm-news-lead-main--media{background:#fff;border:1.5px solid #e7e7ef;border-radius:16px;box-shadow:0 18px 40px -26px rgba(23,19,33,.35);padding:16px 16px 20px;gap:12px}.pm-news-lead-main--media>:not(.pm-news-lead-media){padding:0 6px}.pm-news-lead-side{background:transparent;border:0;border-radius:0;padding:0}}",
      "@media (max-width:620px){.pm-news-lead-newer{display:block}.pm-news-lead-item--extra{display:flex}.pm-news-lead-side .pm-news-lead-item--newer{display:none}.pm-news-lead-side .pm-news-lead-item{padding:14px 0;border-bottom:1px solid #e7e7ef}}",
      ".pm-news-lead-item-photo,.pm-news-lead-item-excerpt{display:none}",
      "@media (max-width:620px){.pm-news-lead-main--no-mobile-photo .pm-news-lead-media{display:none}.pm-news-lead-main--media.pm-news-lead-main--no-mobile-photo{background:transparent;border:0;box-shadow:none;padding:0}.pm-news-lead-main--no-mobile-photo>:not(.pm-news-lead-media){padding:0}}",
      "@media (max-width:620px){.pm-news-lead .pm-news-lead-item.pm-news-lead-item--photo{background:#fff;border:1.5px solid #e7e7ef;border-radius:16px;box-shadow:0 18px 40px -26px rgba(23,19,33,.35);padding:16px 16px 20px;margin:14px 0;gap:10px}.pm-news-lead-item--photo>:not(.pm-news-lead-item-photo){padding:0 6px}.pm-news-lead .pm-news-lead-item--photo a{font-size:20px;line-height:1.2}.pm-news-lead-item--photo .pm-news-lead-item-photo{display:block;overflow:hidden;border-radius:10px;aspect-ratio:4/3;background:#eceaf3}.pm-news-lead-item--photo .pm-news-lead-item-photo img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%}}",
      // Головна promedia.report (мобільний стиль з !important) з'їдала відступи й зменшувала заголовок карток з фото —
      // вирівнюємо їх з головною новиною: ті самі відступи, фото, заголовок і лід.
      "@media (max-width:620px){body.homepage .pm-news-lead .pm-news-lead-list .pm-news-lead-item.pm-news-lead-item--photo{padding:16px 16px 20px!important;gap:10px!important;margin:14px 0!important;border-bottom:1.5px solid #e7e7ef!important}" +
        ".pm-news-lead .pm-news-lead-item--photo .pm-news-lead-item-photo{border-radius:8px}" +
        "body.homepage .pm-news-lead .pm-news-lead-item--photo>a:not(.pm-news-lead-item-photo),.pm-news-lead .pm-news-lead-item--photo>a:not(.pm-news-lead-item-photo){font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',sans-serif!important;font-size:22px!important;line-height:1.18!important;font-weight:700!important}" +
        ".pm-news-lead-item--photo .pm-news-lead-item-excerpt{display:block}" +
        "body.homepage .pm-news-lead-item--photo .pm-news-lead-item-excerpt{display:-webkit-box}" +
        // Бічні відступи списку (padding:14px 16px з мобільного стилю головної) робили картку з фото вужчою за головну.
        "body.homepage .pm-news-lead .pm-news-lead-side{padding:0!important}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function renderLead(items, lang) {
    var heroes = items.filter(function (item) { return item.cardStyle === "hero"; });
    var hero = heroes.length ? heroes.reduce(function (latest, item) {
      return (item.publishedAt || "") > (latest.publishedAt || "") ? item : latest;
    }) : items[0];
    // 📌 Закріплена новина — першою в списку заголовків (на телефоні — над головною), як на news.promedia.report.
    var pinned = items.filter(function (item) { return item.isPinned && item.slug !== hero.slug; })[0] || null;
    var others = items.filter(function (item) { return item.slug !== hero.slug && (!pinned || item.slug !== pinned.slug); });
    others.sort(function (a, b) { return (b.publishedAt || "") > (a.publishedAt || "") ? 1 : -1; });
    var rest = (pinned ? [pinned].concat(others) : others).slice(0, LIST_SIZE);

    var wrap = el("div", "pm-news-lead");
    function isPinned(item) { return Boolean(pinned) && item.slug === pinned.slug; }
    function isNewer(item) { return isPinned(item) || (item.publishedAt || "") > (hero.publishedAt || ""); }
    function listItem(item, extra) {
      var li = el("li", "pm-news-lead-item" + (item.isImportant ? " pm-news-lead-item--important" : "") + (isPinned(item) ? " pm-news-lead-item--pinned" : "") + extra);
      if (isPinned(item)) {
        var pinLabel = lang === "en" ? "Pinned" : lang === "crh" ? "Bekitilgen" : lang === "de" ? "Angeheftet" : lang === "pl" ? "Przypięte" : lang === "fr" ? "Épinglé" : "Закріплено";
        var pin = el("span", "pm-news-lead-pin");
        pin.title = pinLabel;
        pin.setAttribute("aria-label", pinLabel);
        pin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg>';
        li.appendChild(pin);
      }
      // «З фото на першій»: на смартфоні кожна така новина — з фото (на комп'ютері фото сховане).
      var photo = item.cardStyle === "hero" && !item.coverHideMobile ? localized(item, "coverImageUrl", lang) : "";
      if (photo) {
        li.className += " pm-news-lead-item--photo";
        var pa = el("a", "pm-news-lead-item-photo");
        pa.href = articleUrl(item, lang);
        pa.setAttribute("tabindex", "-1");
        pa.setAttribute("aria-hidden", "true");
        var pimg = document.createElement("img");
        pimg.src = absoluteNewsUrl(photo); pimg.alt = ""; pimg.loading = "lazy";
        if (item.coverPosition) pimg.style.objectPosition = item.coverPosition.mobile;
        pa.appendChild(pimg);
        li.appendChild(pa);
      }
      li.appendChild(metaLine(item, lang));
      var a = el("a", "", localized(item, "title", lang));
      a.href = articleUrl(item, lang);
      li.appendChild(a);
      // Картка з фото на смартфоні виглядає так само, як головна: з лідом під заголовком.
      var itemExcerpt = photo ? localized(item, "excerpt", lang) : "";
      if (itemExcerpt) li.appendChild(el("p", "pm-news-lead-excerpt pm-news-lead-item-excerpt", itemExcerpt));
      return li;
    }
    var newer = rest.filter(isNewer);
    if (newer.length) {
      var newerBox = el("aside", "pm-news-lead-newer");
      var newerList = el("ol", "pm-news-lead-list");
      newer.forEach(function (item) { newerList.appendChild(listItem(item, "")); });
      newerBox.appendChild(newerList);
      wrap.appendChild(newerBox);
    }
    var main = el("article", "pm-news-lead-main");
    var href = articleUrl(hero, lang);
    var title = localized(hero, "title", lang);
    var cover = localized(hero, "coverImageUrl", lang);
    if (cover) {
      main.classList.add("pm-news-lead-main--media");
      if (hero.coverHideMobile) main.classList.add("pm-news-lead-main--no-mobile-photo");
      var motions = String(hero.coverMotion || "").split("+").filter(function (m) { return /^(zoom|glint|shimmer)$/.test(m); });
      var media = el("a", "pm-news-lead-media" + (motions.length ? " pm-live" + motions.map(function (m) { return " pm-live--" + m; }).join("") : ""));
      media.href = href;
      var img = document.createElement("img");
      img.src = absoluteNewsUrl(cover);
      img.alt = hero.coverAlt || title;
      img.loading = "lazy";
      if (hero.coverPosition) {
        img.style.setProperty("--pm-pos-d", hero.coverPosition.desktop);
        img.style.setProperty("--pm-pos-m", hero.coverPosition.mobile);
      }
      if (hero.coverFit === "contain") { img.style.objectFit = "contain"; img.style.background = "#f1f2fa"; }
      img.className = "pm-news-lead-photo";
      media.appendChild(img);
      // Відео-обкладинка (беззвучна петля): фото лишається постером; не вмикаємо при «зменшити рух» і економії трафіку.
      var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var saveData = navigator.connection && navigator.connection.saveData;
      if (hero.coverVideo && !reduceMotion && !saveData) {
        var video = document.createElement("video");
        video.className = "pm-news-lead-photo";
        video.muted = true; video.loop = true; video.autoplay = true; video.playsInline = true;
        video.setAttribute("muted", ""); video.setAttribute("playsinline", "");
        video.poster = img.src;
        video.src = absoluteNewsUrl(hero.coverVideo);
        video.setAttribute("aria-label", img.alt);
        video.style.cssText = img.style.cssText;
        media.replaceChild(video, img);
        img = video;
        media.style.position = "relative";
        if (hero.coverAnimated) {
          var badge = el("span", "pm-news-lead-badge");
          badge.textContent = { uk: "Анімоване фото", en: "Animated photo", crh: "Animatsiyalı fotoresim", de: "Animiertes Foto", pl: "Animowane zdjęcie" }[lang] || "Animated photo";
          media.appendChild(badge);
        }
      }
      img.addEventListener("load", function () {
        if (!img.naturalWidth || img.naturalHeight / img.naturalWidth < 0.9 || media.querySelector(".pm-news-lead-blur")) return;
        var blur = document.createElement("img");
        blur.className = "pm-news-lead-blur";
        blur.src = img.src; blur.alt = ""; blur.setAttribute("aria-hidden", "true");
        media.insertBefore(blur, img);
        media.classList.add("pm-news-lead-media--portrait");
      });
      main.appendChild(media);
    }
    main.appendChild(metaLine(hero, lang));
    var h = el("h3", "pm-news-lead-title" + (hero.isImportant ? " pm-news-lead-title--important" : ""));
    var link = el("a", "", title);
    link.href = href;
    h.appendChild(link);
    main.appendChild(h);
    var excerpt = localized(hero, "excerpt", lang);
    if (excerpt) main.appendChild(el("p", "pm-news-lead-excerpt", excerpt));
    wrap.appendChild(main);

    if (rest.length) {
      var side = el("aside", "pm-news-lead-side");
      side.setAttribute("aria-label", lang === "en" ? "Latest" : lang === "crh" ? "Soñki" : lang === "de" ? "Neueste" : lang === "pl" ? "Najnowsze" : lang === "fr" ? "Les plus récents" : "Останні");
      var list = el("ol", "pm-news-lead-list");
      rest.forEach(function (item, i) {
        list.appendChild(listItem(item, (isNewer(item) ? " pm-news-lead-item--newer" : "") + (i >= 5 ? " pm-news-lead-item--extra" : "")));
      });
      side.appendChild(list);
      wrap.appendChild(side);
    }
    return wrap;
  }

  function init() {
    loadLanguageSuggest();
    loadMemorialPopup();
    // Дзвіночок push-сповіщень вимкнено (18.11.2026).

    var grid = document.querySelector(".pm-featured-news-grid");
    if (!grid) {
      if (retryCount < maxRetries) {
        retryCount += 1;
        window.setTimeout(init, 700);
      }
      return;
    }
    if (typeof window.fetch !== "function" || grid.dataset.pmFeaturedNewsLoading === "true") return;
    grid.dataset.pmFeaturedNewsLoading = "true";

    var lang = pageLang();
    var allNewsLink = document.querySelector(".pm-featured-news-all");
    if (allNewsLink) allNewsLink.href = NEWS_ORIGIN + (lang === "uk" ? "/" : "/" + lang + "/");

    window.fetch(lang === "de" || lang === "pl" || lang === "fr" ? API_URL_DE : API_URL, { mode: "cors", credentials: "omit", cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var items = Array.isArray(data.items) ? data.items : [];
        // Німецькою — лише вже перекладені новини (переклад ШІ з'являється через ~2 години).
        if (lang === "de") items = items.filter(function (item) { return item.titleDe; });
        // Польською — лише перекладені; поки їх менше трьох (архів перекладається поступово) — англійські новини.
        if (lang === "pl") {
          var pl = items.filter(function (item) { return item.titlePl; });
          if (pl.length >= 3) items = pl; else lang = "en";
        }
        if (lang === "fr") {
          var fr = items.filter(function (item) { return item.titleFr; });
          if (fr.length >= 3) items = fr; else lang = "en";
        }
        if (!items.length) return;

        injectStyles();
        grid.classList.add("pm-news-lead-active");
        grid.replaceChildren(renderLead(items, lang));
        grid.dataset.pmFeaturedNewsStatus = "updated";
      })
      .catch(function () {
        // Якщо API тимчасово недоступний, залишаємо чинний серверний добір.
        grid.dataset.pmFeaturedNewsStatus = "fallback";
        if (retryCount < maxRetries) {
          retryCount += 1;
          window.setTimeout(function () {
            grid.dataset.pmFeaturedNewsLoading = "";
            init();
          }, 1200);
        }
      })
      .finally(function () {
        grid.dataset.pmFeaturedNewsLoading = "";
      });
  }

  function loadMemorialPopup() {
    if (document.querySelector('script[data-promedia-memorial-popup]')) return;
    var script = document.createElement("script");
    script.src = NEWS_ORIGIN + "/js/promedia-memorial-popup.js";
    script.defer = true;
    script.dataset.promediaMemorialPopup = "true";
    document.head.appendChild(script);
  }

  function loadLanguageSuggest() {
    if (window.__PROMEDIA_LANGUAGE_SUGGEST__ || document.querySelector('script[data-promedia-language-suggest]')) return;
    var script = document.createElement("script");
    script.src = NEWS_ORIGIN + "/js/promedia-language-suggest.js";
    script.defer = true;
    script.dataset.promediaLanguageSuggest = "true";
    document.head.appendChild(script);
  }

  function loadPushBell() {
    if (window.__PROMEDIA_PUSH_BELL__ || document.querySelector('script[data-promedia-push-bell]')) return;
    var script = document.createElement("script");
    script.src = NEWS_ORIGIN + "/js/promedia-push-bell.js";
    script.defer = true;
    script.dataset.promediaPushBell = "true";
    document.head.appendChild(script);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  window.addEventListener("load", init, { once: true });
})();
