(function () {
  "use strict";

  var NEWS_ORIGIN = "https://news.promedia.report";
  // Головна новина (card_style "hero", інакше найсвіжіша) + п'ять наступних заголовків.
  var API_URL = NEWS_ORIGIN + "/api/articles?limit=12&withHero=1";
  // Німецька головна бере більше новин, бо показує лише перекладені.
  var API_URL_DE = NEWS_ORIGIN + "/api/articles?limit=40&withHero=1";
  var LIST_SIZE = 9; // на комп'ютері видно 5, на мобільному всі 9
  // «Показати ще» на телефоні (рішення Андрія Яніцького, 02.01.2027): по 10 заголовків без переходу на news.promedia.report.
  var MORE_STEP = 10;
  var MORE_LABEL = { uk: "Показати ще", en: "Show more", crh: "Daa köster", de: "Mehr anzeigen", pl: "Pokaż więcej", fr: "Afficher plus", ja: "もっと見る" };
  var MORE_KEY = "pm-home-more:" + window.location.pathname;
  var expanded = restoreExpanded(); // { count, slug }: скільки заголовків розгорнуто і який відкрили останнім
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
    // Японська головна (з 19.12.2026): лише перекладені новини; поки їх менше трьох — англійські.
    if (htmlLang.indexOf("ja") === 0 || path === "/ja" || path.indexOf("/ja/") === 0) return "ja";
    return "uk";
  }

  // Після «Назад» із новини показуємо стільки ж заголовків, скільки було; нове відвідування — згорнута стрічка.
  function restoreExpanded() {
    try {
      var nav = window.performance.getEntriesByType("navigation")[0];
      var saved = nav && nav.type === "back_forward" ? JSON.parse(window.sessionStorage.getItem(MORE_KEY)) : null;
      if (saved && saved.count > 0) return { count: Math.min(saved.count, 100), slug: String(saved.slug || "") };
    } catch (err) { /* сховище недоступне */ }
    return { count: 0, slug: "" };
  }
  function saveExpanded() {
    try { window.sessionStorage.setItem(MORE_KEY, JSON.stringify(expanded)); } catch (err) { /* сховище недоступне */ }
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
    return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang === "de" ? "de-DE" : lang === "pl" ? "pl-PL" : lang === "fr" ? "fr-FR" : lang === "ja" ? "ja-JP" : "uk-UA", {
      day: "2-digit", month: "2-digit", year: "numeric"
    }).format(date);
  }

  var RUBRICS = {
    "Пресреліз": { uk: "Пресреліз", en: "Press release", crh: "Basın bildirisi", de: "Pressemitteilung", pl: "Komunikat prasowy", fr: "Communiqué de presse", ja: "プレスリリース" },
    "Можливості": { uk: "Можливості", en: "Opportunities", crh: "İmkânlar", de: "Chancen", pl: "Możliwości", fr: "Opportunités", ja: "募集・機会" },
    "Новини": { uk: "Новини", en: "News", crh: "Haberler", de: "Nachrichten", pl: "Wiadomości", fr: "Actualités", ja: "ニュース" },
    "Статті": { uk: "Статті", en: "Articles", crh: "Maqaleler", de: "Artikel", pl: "Artykuły", fr: "Articles", ja: "記事" },
    "Заяви": { uk: "Заяви", en: "Statements", crh: "Beyanatlar", de: "Stellungnahmen", pl: "Oświadczenia", fr: "Déclarations", ja: "声明" }
  };

  function localized(item, field, lang) {
    var suffix = lang === "en" ? "En" : lang === "crh" ? "Crh" : lang === "de" ? "De" : lang === "pl" ? "Pl" : lang === "fr" ? "Fr" : lang === "ja" ? "Ja" : "";
    // Німецькою фото беремо англійське, якщо воно є (на ньому може бути текст).
    if ((lang === "de" || lang === "pl" || lang === "fr" || lang === "ja") && field === "coverImageUrl") return item.coverImageUrlEn || item.coverImageUrl || "";
    return (suffix && item[field + suffix]) || item[field] || "";
  }

  function rubric(item, lang) {
    var tags = Array.isArray(item.tags) ? item.tags : [];
    // A press release is labelled as such even if it also carries a regular rubric.
    if (tags.indexOf("Пресреліз") !== -1) return { key: "Пресреліз", label: RUBRICS["Пресреліз"][lang] || "Пресреліз" };
    // «Анонс» об'єднано з «Можливостями» (12.12.2026); старий тег показуємо як «Можливості».
    if (tags.indexOf("Можливості") !== -1 || tags.indexOf("Анонс") !== -1) return { key: "Можливості", label: RUBRICS["Можливості"][lang] || "Можливості" };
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

  // Серія «Різдвяні історії ❄» (як на news.promedia.report, src/lib/render.js): плашка в рядку дати
  // і зимова рамка на фото (рішення Андрія Яніцького 04.12.2026).
  var SERIES_RE = /^Різдвяні історії(?: (\d+)\/(\d+))?$/;
  var SERIES_LABEL = { uk: "Різдвяні історії", en: "Christmas stories", crh: "Milad hikâyeleri", de: "Weihnachtsgeschichten", pl: "Historie świąteczne", fr: "Histoires de Noël", ja: "クリスマスの物語" };
  var SNOWFLAKE_SVG = '<svg class="pm-series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4l2 1l2 -1"/><path d="M12 2v6.5l3 1.72"/><path d="M17.928 6.268l.134 2.232l1.866 1.232"/><path d="M20.66 7l-5.629 3.25l.01 3.458"/><path d="M19.928 14.268l-1.866 1.232l-.134 2.232"/><path d="M20.66 17l-5.629 -3.25l-2.99 1.738"/><path d="M14 20l-2 -1l-2 1"/><path d="M12 22v-6.5l-3 -1.72"/><path d="M6.072 17.732l-.134 -2.232l-1.866 -1.232"/><path d="M3.34 17l5.629 -3.25l-.01 -3.458"/><path d="M4.072 9.732l1.866 -1.232l.134 -2.232"/><path d="M3.34 7l5.629 3.25l2.99 -1.738"/></svg>';
  // Рубрика «Перші шпальти» (01.01.2027): така сама плашка, без номера й зимової рамки.
  var COVERS_TAG = "Перші шпальти";
  var COVERS_LABEL = { uk: "Перші шпальти", en: "Front covers", crh: "Birinci saifeler", de: "Titelseiten", pl: "Pierwsze strony", fr: "À la une", ja: "表紙を読む" };
  var COVERS_SVG = '<svg class="pm-series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11"/><path d="M8 8h4M8 12h4M8 16h4"/></svg>';
  function coversBadge(item, lang) {
    if (!Array.isArray(item.tags) || item.tags.indexOf(COVERS_TAG) === -1) return null;
    var a = el("a", "pm-series-badge");
    a.href = NEWS_ORIGIN + (lang && lang !== "uk" ? "/" + lang : "") + "/?tag=" + encodeURIComponent(COVERS_TAG);
    a.innerHTML = COVERS_SVG;
    a.appendChild(el("span", "", COVERS_LABEL[lang] || COVERS_LABEL.uk));
    return a;
  }
  function seriesTags(item) {
    return (Array.isArray(item.tags) ? item.tags : []).filter(function (t) { return SERIES_RE.test(String(t || "")); });
  }
  function isSeries(item) { return seriesTags(item).length > 0; }
  function seriesBadge(item, lang) {
    var list = seriesTags(item);
    if (!list.length) return null;
    var num = null;
    list.forEach(function (t) { var m = String(t).match(SERIES_RE); if (m && m[1] && !num) num = m; });
    var a = el("a", "pm-series-badge");
    a.href = NEWS_ORIGIN + (lang && lang !== "uk" ? "/" + lang : "") + "/?tag=" + encodeURIComponent("Різдвяні історії");
    a.innerHTML = SNOWFLAKE_SVG;
    a.appendChild(el("span", "", (SERIES_LABEL[lang] || SERIES_LABEL.uk) + (num ? " " + num[1] + "/" + num[2] : "")));
    return a;
  }

  // Сюжети (30.12.2026): та сама плашка, що на news.promedia.report; назву дає /api/articles (src/data/stories.js).
  var STORY_SVG = '<svg class="pm-series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="5" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 7v10M11 5h10M11 19h10M11 12h7"/></svg>';
  function storyBadge(item, lang) {
    var story = item.story;
    if (!story || !story.name || !/^[a-z0-9-]+$/.test(String(story.id || ""))) return null;
    var a = el("a", "pm-series-badge pm-story-badge");
    a.href = NEWS_ORIGIN + (lang && lang !== "uk" ? "/" + lang : "") + "/siuzhet/" + story.id + "/";
    a.innerHTML = STORY_SVG;
    a.appendChild(el("span", "", story.name[lang] || story.name.en || story.name.uk));
    return a;
  }

  // Рядок «Стежимо» (30.12.2026): активні сюжети під головною новиною; на телефоні прокручується вбік.
  var FOLLOW_LABEL = { uk: "Стежимо", en: "Following", crh: "Taqip etemiz", de: "Wir verfolgen", pl: "Śledzimy", fr: "À suivre", ja: "注目" };
  function storiesRow(stories, lang) {
    var badges = (Array.isArray(stories) ? stories : []).filter(function (story) { return !Array.isArray(story.langs) || story.langs.indexOf(lang) !== -1; }).map(function (story) { return storyBadge({ story: story }, lang); }).filter(Boolean);
    if (!badges.length) return null;
    var label = FOLLOW_LABEL[lang] || FOLLOW_LABEL.uk;
    var nav = el("nav", "pm-stories-row");
    nav.setAttribute("aria-label", label);
    nav.appendChild(el("span", "pm-stories-label", label));
    badges.forEach(function (badge) { nav.appendChild(badge); });
    return nav;
  }

  function metaLine(item, lang, mode) {
    var line = el("p", "pm-news-lead-meta");
    var r = rubric(item, lang);
    if (r) {
      line.appendChild(el("span", "pm-news-lead-rubric" + (r.key === "Пресреліз" ? " pm-news-lead-rubric--press" : r.key === "Можливості" ? " pm-news-lead-rubric--announce" : r.key === "Новини" ? "" : " pm-news-lead-rubric--alt"), r.label));
      line.appendChild(document.createTextNode(" · "));
    }
    // Час у поясі читача рахує promedia-time.js (03.12.2026); тут — запасний текст.
    var time = document.createElement("time");
    var d = new Date(item.publishedAt);
    if (!isNaN(d.getTime())) time.setAttribute("datetime", d.toISOString());
    time.setAttribute("data-pm-time", mode || "feed");
    time.textContent = formatDate(item.publishedAt, lang);
    line.appendChild(time);
    var series = seriesBadge(item, lang) || coversBadge(item, lang);
    if (series) { line.appendChild(document.createTextNode(" ")); line.appendChild(series); }
    var story = storyBadge(item, lang);
    if (story) { line.appendChild(document.createTextNode(" ")); line.appendChild(story); }
    return line;
  }

  function loadTimeScript() {
    if (window.PMTime || document.getElementById("pm-time-script")) return;
    var s = document.createElement("script");
    s.id = "pm-time-script";
    s.defer = true;
    s.src = NEWS_ORIGIN + "/js/promedia-time.js?v=20261203tm";
    document.head.appendChild(s);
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
      ".pm-series-badge{display:inline-flex;align-items:center;gap:4px;margin-left:4px;padding:1px 8px 1px 6px;border-radius:4px;background:#e6effb;color:#1f5aa6!important;font-family:'Montserrat',sans-serif;font-size:11px;font-weight:600;line-height:1.6;text-decoration:none!important;vertical-align:middle;white-space:nowrap}",
      ".pm-series-badge:hover{color:#0d0c5c!important}",
      ".pm-series-badge.pm-story-badge{background:#eaecfa;color:#0d0c5c!important;margin-left:0;font-size:11px!important;font-weight:600!important;line-height:1.6!important;white-space:normal;max-width:100%;box-sizing:border-box}",
      ".pm-series-badge.pm-story-badge:hover{text-decoration:underline!important}",
      ".pm-news-lead-col{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:22px}",
      ".pm-news-lead-col>.pm-news-lead-main{flex:none}",
      ".pm-stories-row{display:flex;align-items:center;gap:8px;margin:0;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}",
      ".pm-stories-row::-webkit-scrollbar{display:none}",
      ".pm-stories-label{flex:none;margin-right:2px;color:#66667d;font-family:'Montserrat',sans-serif;font-size:12px;font-weight:600}",
      ".pm-stories-row .pm-series-badge.pm-story-badge{flex:none;padding:6px 10px 6px 8px;font-size:12px!important;line-height:1.5!important;white-space:nowrap;max-width:none}",
      "@media (min-width:621px){.pm-stories-row{flex-wrap:wrap;overflow:visible}}",
      ".pm-series-badge-icon{flex:none}",
      ".pm-news-lead .pm-xmas-frame{position:relative;overflow:hidden;border-radius:8px}",
      ".pm-news-lead .pm-xmas-frame img{border-radius:0}",
      ".pm-xmas-frame::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;border:11px solid #bcd8f3;border-radius:inherit;box-shadow:inset 0 0 0 4px rgba(255,255,255,.55);outline:1.5px dashed rgba(255,255,255,.95);outline-offset:-19px}",
      ".pm-xmas-frame::before { content: \"\"; position: absolute; inset: 0; z-index: 3; pointer-events: none; background: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10 4l2 1l2 -1M12 2v6.5l3 1.72M17.928 6.268l.134 2.232l1.866 1.232M20.66 7l-5.629 3.25l.01 3.458M19.928 14.268l-1.866 1.232l-.134 2.232M20.66 17l-5.629 -3.25l-2.99 1.738M14 20l-2 -1l-2 1M12 22v-6.5l-3 -1.72M6.072 17.732l-.134 -2.232l-1.866 -1.232M3.34 17l5.629 -3.25l-.01 -3.458M4.072 9.732l1.866 -1.232l.134 -2.232M3.34 7l5.629 3.25l2.99 -1.738'/%3E%3C/svg%3E\") left 5px top 5px / 36px no-repeat, url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10 4l2 1l2 -1M12 2v6.5l3 1.72M17.928 6.268l.134 2.232l1.866 1.232M20.66 7l-5.629 3.25l.01 3.458M19.928 14.268l-1.866 1.232l-.134 2.232M20.66 17l-5.629 -3.25l-2.99 1.738M14 20l-2 -1l-2 1M12 22v-6.5l-3 -1.72M6.072 17.732l-.134 -2.232l-1.866 -1.232M3.34 17l5.629 -3.25l-.01 -3.458M4.072 9.732l1.866 -1.232l.134 -2.232M3.34 7l5.629 3.25l2.99 -1.738'/%3E%3C/svg%3E\") right 7px bottom 7px / 26px no-repeat; filter: drop-shadow(0 0 2px rgba(12,68,124,.5)); }",
      "@media (max-width:640px){.pm-xmas-frame::after{border-width:7px;outline-offset:-13px}.pm-xmas-frame::before{background-size:28px,20px}}",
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
      // Картки з текстом (…social-card….png, 1200×630) показуємо цілими, без обрізання (31.12.2026, картка BRIEF).
      '.pm-news-lead .pm-news-lead-media img[src*="social-card"]{aspect-ratio:1200/630}',
      '.pm-news-lead .pm-news-lead-item--photo .pm-news-lead-item-photo:has(img[src*="social-card"]){aspect-ratio:1200/630}',
      ".pm-news-lead-title{margin:0;font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:clamp(22px,2.2vw,30px);line-height:1.18;font-weight:700}",
      ".pm-news-lead-title a,.pm-news-lead-item a{color:#0d0c5c;text-decoration:none}",
      "@media (hover:hover){.pm-news-lead-title a:hover,.pm-news-lead-item a:hover{color:#9a5b00}}",
      ".pm-news-lead-item--important a,.pm-news-lead-title--important a{color:#9a5b00}",
      "@media (hover:hover){.pm-news-lead-item--important a:hover,.pm-news-lead-title--important a:hover{color:#8a5200}}",
      ".pm-news-lead-excerpt{margin:0;font-size:16px;line-height:1.6;color:#44435e;max-width:720px}",
      ".pm-news-lead-meta{margin:0;font-size:12px;color:#6b6a85}",
      ".pm-news-lead-rubric{font-weight:400;color:#7d6236}",
      ".pm-news-lead-rubric--alt{color:#62628a}",
      ".pm-news-lead-rubric--press{color:#8a5550}",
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
      // «Показати ще» — лише на телефоні, у стилі такої самої кнопки на news.promedia.report.
      ".pm-news-lead-more{display:none}",
      "@media (max-width:620px){.pm-news-lead-more{display:block;box-sizing:border-box;width:100%;margin:16px 0 0;padding:14px;font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:16px;line-height:1.3;font-weight:700;color:#0d0c5c;background:#fff;border:1.5px solid #e7e7ef;border-radius:999px;cursor:pointer}.pm-news-lead-more[aria-busy=true]{opacity:.6}}",
      // Компактний стиль головної promedia.report (.pm-news-lead-side{padding:14px 16px!important}) звужував список під головною:
      // на телефоні він має бути тієї самої ширини, що й список над нею.
      "@media (max-width:620px){body.homepage .pm-news-lead .pm-news-lead-side{padding:0!important}}",
      "body .pm-news-lead .pm-news-lead-list .pm-news-lead-item.pm-news-lead-item--blog{flex-direction:row;gap:14px;align-items:flex-start;background:#e4e6fa;border-radius:12px;border-bottom:0;padding:14px!important;margin:10px 0}",
      ".pm-news-lead .pm-news-lead-side .pm-news-lead-item--blog.pm-news-lead-item--extra{display:none}",
      "@media (max-width:620px){.pm-news-lead .pm-news-lead-side .pm-news-lead-item--blog.pm-news-lead-item--extra{display:flex}.pm-news-lead .pm-news-lead-side .pm-news-lead-item--blog.pm-news-lead-item--newer{display:none}}",
      ".pm-news-lead-avatar{position:relative;flex:none;display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;overflow:hidden;background:#b8c0ee;color:#0d0c5c;font-weight:700}",
      ".pm-news-lead-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
      ".pm-news-lead-blog-text{min-width:0}",
      ".pm-news-lead-blog-name{margin:0;font-size:14px;line-height:1.3;font-weight:700;color:#0d0c5c}",
      ".pm-news-lead-blog-role{margin:2px 0 6px;font-size:12px;line-height:1.35;color:#45446a}",
      ".pm-news-lead-item--blog a{font-weight:500}",
      ".pm-news-lead-item-photo{display:none}",
      "@media (max-width:620px){.pm-news-lead-main--no-mobile-photo .pm-news-lead-media{display:none}.pm-news-lead-main--media.pm-news-lead-main--no-mobile-photo{background:transparent;border:0;box-shadow:none;padding:0}.pm-news-lead-main--no-mobile-photo>:not(.pm-news-lead-media){padding:0}}",
      "@media (max-width:620px){.pm-news-lead .pm-news-lead-item.pm-news-lead-item--photo{background:#fff;border:1.5px solid #e7e7ef;border-radius:16px;box-shadow:0 18px 40px -26px rgba(23,19,33,.35);padding:16px 16px 20px;margin:14px 0;gap:10px}.pm-news-lead-item--photo>:not(.pm-news-lead-item-photo){padding:0 6px}.pm-news-lead .pm-news-lead-item--photo a{font-size:20px;line-height:1.2}.pm-news-lead-item--photo .pm-news-lead-item-photo{display:block;overflow:hidden;border-radius:10px;aspect-ratio:4/3;background:#eceaf3}.pm-news-lead-item--photo .pm-news-lead-item-photo img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  // pageEnd — час найстаршої новини першої порції: звідти довантажуємо наступні.
  function renderLead(items, lang, pageEnd) {
    var heroes = items.filter(function (item) { return item.cardStyle === "hero"; });
    var hero = heroes.length ? heroes.reduce(function (latest, item) {
      return (item.publishedAt || "") > (latest.publishedAt || "") ? item : latest;
    }) : (items.filter(function (item) { return !item.blog; })[0] || items[0]);
    // 📌 Закріплена новина — першою в списку заголовків (на телефоні — над головною), як на news.promedia.report.
    var pinned = items.filter(function (item) { return item.isPinned && item.slug !== hero.slug; })[0] || null;
    var others = items.filter(function (item) { return item.slug !== hero.slug && (!pinned || item.slug !== pinned.slug); });
    others.sort(function (a, b) { return (b.publishedAt || "") > (a.publishedAt || "") ? 1 : -1; });
    var rest = (pinned ? [pinned].concat(others) : others).slice(0, LIST_SIZE);

    var wrap = el("div", "pm-news-lead");
    function isPinned(item) { return Boolean(pinned) && item.slug === pinned.slug; }
    function isNewer(item) { return isPinned(item) || (item.publishedAt || "") > (hero.publishedAt || ""); }
    function listItem(item, extra, plain) {
      if (item.blog && item.blog.name && !isPinned(item)) return blogItem(item, extra);
      var li = el("li", "pm-news-lead-item" + (item.isImportant ? " pm-news-lead-item--important" : "") + (isPinned(item) ? " pm-news-lead-item--pinned" : "") + extra);
      if (isPinned(item)) {
        var pinLabel = lang === "en" ? "Pinned" : lang === "crh" ? "Bekitilgen" : lang === "de" ? "Angeheftet" : lang === "pl" ? "Przypięte" : lang === "fr" ? "Épinglé" : lang === "ja" ? "固定" : "Закріплено";
        var pin = el("span", "pm-news-lead-pin");
        pin.title = pinLabel;
        pin.setAttribute("role", "img");
        pin.setAttribute("aria-label", pinLabel);
        pin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg>';
        li.appendChild(pin);
      }
      // «З фото на першій»: на смартфоні кожна така новина — з фото (на комп'ютері фото сховане).
      var photo = !plain && item.cardStyle === "hero" && !item.coverHideMobile ? localized(item, "coverImageUrl", lang) : "";
      if (photo) {
        li.className += " pm-news-lead-item--photo";
        var pa = el("a", "pm-news-lead-item-photo" + (isSeries(item) ? " pm-xmas-frame" : ""));
        pa.href = articleUrl(item, lang);
        pa.setAttribute("tabindex", "-1");
        pa.setAttribute("aria-hidden", "true");
        var pimg = document.createElement("img");
        pimg.src = absoluteNewsUrl(item.coverMobile && photo === item.coverImageUrl ? item.coverMobile : photo); pimg.alt = ""; pimg.loading = "lazy";
        if (item.coverPosition) pimg.style.objectPosition = item.coverPosition.mobile;
        pa.appendChild(pimg);
        li.appendChild(pa);
      }
      li.appendChild(metaLine(item, lang, isPinned(item) ? "feed" : "list"));
      var a = el("a", "", localized(item, "title", lang));
      a.href = articleUrl(item, lang);
      li.appendChild(a);
      return li;
    }
    // Авторський блог (30.12.2026): портрет, ім'я й заголовок на світло-синьому, як на news.promedia.report.
    function blogItem(item, extra) {
      var b = item.blog;
      var t = function (d) { return (d && (d[lang] || (lang !== "uk" && d.en) || d.uk)) || ""; };
      var li = el("li", "pm-news-lead-item pm-news-lead-item--blog" + extra);
      var avatar = el("span", "pm-news-lead-avatar");
      avatar.setAttribute("aria-hidden", "true");
      avatar.appendChild(el("span", "", t(b.name).split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join("")));
      var img = document.createElement("img");
      img.alt = ""; img.loading = "lazy";
      img.onerror = function () { img.remove(); };
      img.src = absoluteNewsUrl(b.photo);
      avatar.appendChild(img);
      li.appendChild(avatar);
      var box = el("div", "pm-news-lead-blog-text");
      box.appendChild(el("p", "pm-news-lead-blog-name", t(b.name)));
      box.appendChild(el("p", "pm-news-lead-blog-role", (lang === "uk" ? "Блог" : lang === "ja" ? "ブログ" : "Blog") + " · " + t(b.role)));
      var a = el("a", "", localized(item, "title", lang));
      a.href = articleUrl(item, lang);
      box.appendChild(a);
      li.appendChild(box);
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
      var media = el("a", "pm-news-lead-media" + (motions.length ? " pm-live" + motions.map(function (m) { return " pm-live--" + m; }).join("") : "") + (isSeries(hero) ? " pm-xmas-frame" : ""));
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
      // Окрема версія для телефона (cover.variants.mobile): до 620 px браузер бере її замість широкого колажу.
      if (hero.coverMobile && cover === hero.coverImageUrl) {
        var pic = document.createElement("picture");
        pic.style.display = "contents";
        var source = document.createElement("source");
        source.media = "(max-width: 620px)";
        source.srcset = absoluteNewsUrl(hero.coverMobile);
        pic.appendChild(source);
        pic.appendChild(img);
        media.appendChild(pic);
      } else {
        media.appendChild(img);
      }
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
        img.parentNode.replaceChild(video, img);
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
        img.parentNode.insertBefore(blur, img);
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
      side.setAttribute("aria-label", lang === "en" ? "Latest" : lang === "crh" ? "Soñki" : lang === "de" ? "Neueste" : lang === "pl" ? "Najnowsze" : lang === "fr" ? "Les plus récents" : lang === "ja" ? "最新" : "Останні");
      var list = el("ol", "pm-news-lead-list");
      rest.forEach(function (item, i) {
        list.appendChild(listItem(item, (isNewer(item) ? " pm-news-lead-item--newer" : "") + (i >= 5 ? " pm-news-lead-item--extra" : "")));
      });
      side.appendChild(list);
      addMore(side, list);
      wrap.appendChild(side);
    }
    return wrap;

    function addMore(side, list) {
      var seen = {};
      [hero].concat(rest).forEach(function (item) { seen[item.slug] = true; });
      var queue = [];
      function enqueue(found) {
        found.forEach(function (item) {
          if (seen[item.slug]) return;
          seen[item.slug] = true;
          queue.push(item);
        });
      }
      enqueue(others);
      var cursor = pageEnd;
      var ended = !cursor;
      var button = el("button", "pm-news-lead-more", MORE_LABEL[lang] || MORE_LABEL.uk);
      button.type = "button";

      // Набираємо в чергу щонайменше count новин або доходимо до кінця архіву.
      function fill(count) {
        if (queue.length >= count || ended) return Promise.resolve();
        var limit = Math.min(100, Math.max(20, count - queue.length));
        var url = NEWS_ORIGIN + "/api/articles?limit=" + limit + "&before=" + encodeURIComponent(cursor) + (/^(de|pl|fr|ja)$/.test(lang) ? "&lang=" + lang : "");
        return window.fetch(url, { mode: "cors", credentials: "omit", cache: "no-store" }).then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.json();
        }).then(function (data) {
          var found = Array.isArray(data.items) ? data.items : [];
          if (found.length) cursor = found[found.length - 1].publishedAt;
          ended = found.length < limit;
          enqueue(found);
          return fill(count);
        });
      }
      function show(count) {
        button.setAttribute("aria-busy", "true");
        return fill(count).then(function () {
          var added = queue.splice(0, count).map(function (item) {
            return list.appendChild(listItem(item, " pm-news-lead-item--extra", true));
          });
          if (ended && !queue.length) button.remove();
          if (added.length && window.PMTime && typeof window.PMTime.refresh === "function") window.PMTime.refresh(list);
          return added;
        }).finally(function () { button.removeAttribute("aria-busy"); });
      }

      button.addEventListener("click", function () {
        if (button.getAttribute("aria-busy") === "true") return;
        show(MORE_STEP).then(function (added) {
          expanded.count += added.length;
          saveExpanded();
          // Клавіатура й скрінрідер продовжують з першого нового заголовка.
          var first = added[0] && added[0].querySelector("a:not([tabindex]):not(.pm-series-badge)");
          if (first) first.focus({ preventScroll: true });
        }).catch(function () { /* немає мережі — кнопка лишається, можна натиснути ще раз */ });
      });
      list.addEventListener("click", function (event) {
        var a = event.target.closest && event.target.closest("a[href*='/article/']");
        if (!a || !expanded.count) return;
        expanded.slug = a.pathname.split("/article/")[1] || "";
        saveExpanded();
      });
      side.appendChild(button);

      if (expanded.count && window.matchMedia("(max-width: 620px)").matches) {
        show(expanded.count).then(function () {
          var a = /^[a-z0-9-]+$/.test(expanded.slug) && list.querySelector("a[href$='/article/" + expanded.slug + "']");
          if (a && list.isConnected) a.scrollIntoView({ block: "center" });
          expanded.slug = "";
        }).catch(function () {});
      }
    }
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

    window.fetch(lang === "de" || lang === "pl" || lang === "fr" || lang === "ja" ? API_URL_DE : API_URL, { mode: "cors", credentials: "omit", cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var items = Array.isArray(data.items) ? data.items : [];
        // Після звичайних новин API може додати старшу головну чи закріплену — точкою відліку вони бути не можуть.
        var page = items.slice(0, /^(de|pl|fr|ja)$/.test(lang) ? 40 : 12);
        var pageEnd = page.length ? page[page.length - 1].publishedAt : "";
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
        if (lang === "ja") {
          var ja = items.filter(function (item) { return item.titleJa; });
          if (ja.length >= 3) items = ja; else lang = "en";
        }
        if (!items.length) return;

        injectStyles();
        loadTimeScript();
        grid.classList.add("pm-news-lead-active");
        grid.replaceChildren(renderLead(items, lang, pageEnd));
        // Під головною новиною, а не над стрічкою: другий ряд кнопок угорі тіснив екран (Андрій Яніцький, 30.12.2026).
        var row = storiesRow(data.stories, lang);
        var lead = grid.querySelector(".pm-news-lead-main");
        if (row && lead) {
          var col = el("div", "pm-news-lead-col");
          lead.parentNode.insertBefore(col, lead);
          col.appendChild(lead);
          col.appendChild(row);
        }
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
