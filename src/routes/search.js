// Пошук по сайту: сторінка /search/ (і мовні версії) та GET /api/search (01.01.2027).
// Повертає лише опубліковане. Запити читачів ніде не зберігаємо: ні в базі, ні в аналітиці
// (на сторінці пошуку скрипту аналітики немає навмисно).
import { escapeHtml as esc } from "../lib/markdown.js";
import { search, searchParams, SECTIONS, PERIODS } from "../lib/searchQuery.js";
import { SEARCH_LANGS } from "../lib/searchIndex.js";

const NAMES = { uk: "Українська", en: "English", crh: "Qırımtatarca", de: "Deutsch", pl: "Polski", fr: "Français", ja: "日本語" };
const LOCALES = { uk: "uk-UA", en: "en-GB", crh: "crh-UA", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP" };
const T = {
  uk: { title: "Пошук", ph: "Що шукаємо?", go: "Знайти", lang: "Мова", section: "Рубрика", period: "Період", any: "Усі", anyTime: "За весь час", week: "За тиждень", month: "За місяць", year: "За рік", news: "Новини", articles: "Статті", opportunities: "Можливості", press: "Пресрелізи", blogs: "Блоги", projects: "Проєкти", none: "Нічого не знайдено", tip: "Перевірте, чи немає одруківки, спробуйте коротший запит або інший період.", loose: "Усіх слів разом немає ніде. Ось матеріали, де є хоча б одне з них.", next: "Далі", prev: "Назад", start: "Введіть слово, ім'я або назву медіа.", profiles: "Люди, бренди й проєкти", results: "Результати", failed: "Пошук зараз не працює. Спробуйте за кілька хвилин.", many: "Забагато запитів. Зачекайте хвилину." },
  en: { title: "Search", ph: "What are you looking for?", go: "Search", lang: "Language", section: "Section", period: "Period", any: "All", anyTime: "Any time", week: "Past week", month: "Past month", year: "Past year", news: "News", articles: "Articles", opportunities: "Opportunities", press: "Press releases", blogs: "Blogs", projects: "Projects", none: "Nothing found", tip: "Check the spelling, try a shorter query or a different period.", loose: "No story has all of these words. These have at least one of them.", next: "Next", prev: "Back", start: "Type a word, a name or a media outlet.", profiles: "People, brands and projects", results: "Results", failed: "Search is not working right now. Please try again in a few minutes.", many: "Too many requests. Please wait a minute." },
  crh: { title: "Qıdıruv", ph: "Ne qıdıramız?", go: "Tapmaq", lang: "Til", section: "Bölük", period: "Devir", any: "Episi", anyTime: "Bütün vaqıt", week: "Bir afta", month: "Bir ay", year: "Bir yıl", news: "Haberler", articles: "Maqaleler", opportunities: "İmkânlar", press: "Press-relizler", blogs: "Bloglar", projects: "Leyhalar", none: "İç bir şey tapılmadı", tip: "Yazılışını teşkeriñiz, daa qısqa söz ya da başqa devir saylañız.", loose: "Bütün sözler bir yerde yoq. Mında olardan iç olmağanda birisi bar.", next: "İleri", prev: "Keri", start: "Söz, ad ya da mediya adını yazıñız.", profiles: "İnsanlar ve brendler", results: "Neticeler", failed: "Qıdıruv şimdi çalışmay. Bir qaç daqqadan soñ tekrarlañız.", many: "Pek çoq soratma. Bir daqqa bekleñiz." },
  de: { title: "Suche", ph: "Wonach suchen Sie?", go: "Suchen", lang: "Sprache", section: "Rubrik", period: "Zeitraum", any: "Alle", anyTime: "Gesamter Zeitraum", week: "Letzte Woche", month: "Letzter Monat", year: "Letztes Jahr", news: "Nachrichten", articles: "Artikel", opportunities: "Ausschreibungen", press: "Pressemitteilungen", blogs: "Blogs", projects: "Projekte", none: "Nichts gefunden", tip: "Prüfen Sie die Schreibweise, suchen Sie kürzer oder in einem anderen Zeitraum.", loose: "Kein Beitrag enthält alle Wörter. Diese enthalten mindestens eines davon.", next: "Weiter", prev: "Zurück", start: "Geben Sie ein Wort, einen Namen oder ein Medium ein.", profiles: "Personen und Marken", results: "Ergebnisse", failed: "Die Suche funktioniert gerade nicht. Bitte versuchen Sie es in einigen Minuten erneut.", many: "Zu viele Anfragen. Bitte warten Sie eine Minute." },
  pl: { title: "Szukaj", ph: "Czego szukasz?", go: "Szukaj", lang: "Język", section: "Dział", period: "Okres", any: "Wszystkie", anyTime: "Cały okres", week: "Ostatni tydzień", month: "Ostatni miesiąc", year: "Ostatni rok", news: "Wiadomości", articles: "Artykuły", opportunities: "Możliwości", press: "Komunikaty prasowe", blogs: "Blogi", projects: "Projekty", none: "Nic nie znaleziono", tip: "Sprawdź pisownię, wpisz krótsze zapytanie lub zmień okres.", loose: "Żaden tekst nie zawiera wszystkich słów. Te zawierają co najmniej jedno z nich.", next: "Dalej", prev: "Wstecz", start: "Wpisz słowo, nazwisko lub nazwę medium.", profiles: "Ludzie i marki", results: "Wyniki", failed: "Wyszukiwarka teraz nie działa. Spróbuj za kilka minut.", many: "Zbyt wiele zapytań. Poczekaj minutę." },
  fr: { title: "Recherche", ph: "Que cherchez-vous ?", go: "Rechercher", lang: "Langue", section: "Rubrique", period: "Période", any: "Toutes", anyTime: "Toute la période", week: "Dernière semaine", month: "Dernier mois", year: "Dernière année", news: "Actualités", articles: "Articles", opportunities: "Opportunités", press: "Communiqués", blogs: "Blogs", projects: "Projets", none: "Aucun résultat", tip: "Vérifiez l’orthographe, essayez une recherche plus courte ou une autre période.", loose: "Aucun texte ne contient tous ces mots. Ceux-ci en contiennent au moins un.", next: "Suivant", prev: "Retour", start: "Saisissez un mot, un nom ou un média.", profiles: "Personnes et marques", results: "Résultats", failed: "La recherche ne fonctionne pas pour le moment. Réessayez dans quelques minutes.", many: "Trop de requêtes. Patientez une minute." },
  ja: { title: "検索", ph: "キーワードを入力", go: "検索", lang: "言語", section: "セクション", period: "期間", any: "すべて", anyTime: "全期間", week: "1週間以内", month: "1か月以内", year: "1年以内", news: "ニュース", articles: "記事", opportunities: "募集情報", press: "プレスリリース", blogs: "ブログ", projects: "プロジェクト", none: "見つかりませんでした", tip: "表記を確認するか、短い言葉や別の期間でお試しください。", loose: "すべての語を含む記事はありません。いずれかの語を含む記事を表示しています。", next: "次へ", prev: "戻る", start: "言葉、人名、メディア名を入力してください。", profiles: "人物とブランド", results: "検索結果", failed: "現在検索を利用できません。数分後にもう一度お試しください。", many: "リクエストが多すぎます。1分ほどお待ちください。" }
};

const marked = parts => parts.map(p => p.hit ? `<mark>${esc(p.text)}</mark>` : esc(p.text)).join("");
const plain = parts => parts.map(p => p.text).join("");

// М'яке обмеження: 40 запитів на хвилину з однієї адреси. Лічильник живе лише в пам'яті
// воркера, адреси нікуди не записуються.
const hits = new Map();
export function tooMany(ip, now = Date.now(), max = 40) {
  if (!ip) return false;
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now - h.at > 60000) { hits.set(ip, { at: now, n: 1 }); return false; }
  return ++h.n > max;
}

export function renderSearchPage(pageLang, params, result, problem) {
  const t = T[pageLang], lp = pageLang === "uk" ? "" : `/${pageLang}`, path = `${lp}/search/`;
  const opt = (value, label, current) => `<option value="${value}"${value === current ? " selected" : ""}>${esc(label)}</option>`;
  const link = page => {
    const u = new URLSearchParams({ q: params.q });
    if (params.lang !== pageLang) u.set("lang", params.lang);
    for (const k of ["section", "period", "from", "to"]) if (params[k]) u.set(k, params[k]);
    if (page > 1) u.set("page", page);
    return esc(`${path}?${u}`);
  };
  const date = v => { const d = new Date(v || ""); return Number.isNaN(d.getTime()) ? "" : `<time datetime="${esc(d.toISOString())}">${esc(d.toLocaleDateString(LOCALES[pageLang], { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Kyiv" }))}</time>`; };
  let out;
  if (problem) out = `<p class="search-note" role="alert">${esc(t[problem])}</p>`;
  else if (!params.q) out = `<p class="search-note">${esc(t.start)}</p>`;
  else if (!result.items.length && !result.profiles.length) out = `<div class="search-empty" role="status"><h2>${esc(t.none)}</h2><p>${esc(t.tip)}</p></div>`;
  else out = (result.profiles.length ? `<section class="search-profiles" aria-label="${esc(t.profiles)}">${result.profiles.map(p => `<a href="${esc(p.url)}"><strong>${esc(p.name)}</strong><span>${esc(p.note)}</span></a>`).join("")}</section>` : "")
    + (result.loose ? `<p class="search-note" role="status">${esc(t.loose)}</p>` : "")
    + (result.items.length ? `<ol class="search-results" aria-label="${esc(t.results)}">${result.items.map(i => `<li><p class="search-meta">${i.kind === "project" ? `${esc(t.projects)}${i.publishedAt ? " · " : ""}` : ""}${date(i.publishedAt)}</p><h2><a href="${esc(i.url)}">${marked(i.title)}</a></h2><p class="search-text">${marked(i.snippet)}</p></li>`).join("")}</ol>` : "")
    + (params.page > 1 || result.more ? `<nav class="search-pages">${params.page > 1 ? `<a rel="prev" href="${link(params.page - 1)}">← ${esc(t.prev)}</a>` : ""}${result.more ? `<a rel="next" href="${link(params.page + 1)}">${esc(t.next)} →</a>` : ""}</nav>` : "");
  return `<!doctype html>
<html lang="${pageLang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${params.q ? `${esc(params.q)} — ` : ""}${esc(t.title)} | ProMedia</title>
<meta name="robots" content="noindex, follow" />
<link rel="icon" href="/favicon.png" type="image/png" />
<link rel="stylesheet" href="/css/style.css?v=20270101m2" />
<link rel="stylesheet" href="/css/search.css?v=20270101" />
</head>
<body>
<promedia-global-header></promedia-global-header>
<main class="wrap search-page" id="main">
<h1>${esc(t.title)}</h1>
<form class="search-form" role="search" action="${path}" method="get">
<div class="search-row"><input type="search" name="q" value="${esc(params.q)}" placeholder="${esc(t.ph)}" aria-label="${esc(t.title)}" maxlength="120" autocomplete="off"${params.q ? "" : " autofocus"} /><button type="submit">${esc(t.go)}</button></div>
<div class="search-filters">
<label>${esc(t.section)} <select name="section">${opt("", t.any, params.section)}${Object.keys(SECTIONS).map(s => opt(s, t[s], params.section)).join("")}</select></label>
<label>${esc(t.period)} <select name="period">${opt("", t.anyTime, params.period)}${Object.keys(PERIODS).map(p => opt(p, t[p], params.period)).join("")}</select></label>
<label>${esc(t.lang)} <select name="lang">${SEARCH_LANGS.map(l => opt(l, NAMES[l], params.lang)).join("")}</select></label>
</div>
</form>
${out}
</main>
<promedia-global-footer></promedia-global-footer>
<script>document.querySelectorAll(".search-filters select").forEach(function(s){s.addEventListener("change",function(){if(s.form.q.value.trim())s.form.submit()})})</script>
<script defer src="/js/promedia-global-shell.js"></script>
</body>
</html>`;
}

export async function handleSearchRoute(request, env, url) {
  const m = url.pathname.match(/^(?:\/(en|crh|de|pl|fr|ja))?\/search(\/?)$/);
  const api = url.pathname === "/api/search";
  if ((!m && !api) || (request.method !== "GET" && request.method !== "HEAD")) return null;
  const pageLang = m?.[1] || "uk";
  // Одна адреса пошуку для всіх розділів — на news.promedia.report.
  if (m && (url.hostname === "projects.promedia.report" || !m[2])) {
    const host = url.hostname === "projects.promedia.report" ? "https://news.promedia.report" : url.origin;
    return Response.redirect(`${host}${pageLang === "uk" ? "" : `/${pageLang}`}/search/${url.search}`, 301);
  }
  const params = searchParams(url, pageLang);
  let result = { items: [], profiles: [], more: false, loose: false }, problem = "", status = 200;
  if (params.q && tooMany(request.headers.get("CF-Connecting-IP"))) { problem = "many"; status = 429; }
  else if (params.q) {
    try { result = await search(env.DB, params); }
    // Текст запиту в журнал не пишемо.
    catch (err) { console.error("search", err?.message); problem = "failed"; status = 503; }
  }
  const cache = status === 200 ? "public, max-age=60" : "no-store";
  if (api) {
    const items = result.items.map(i => ({ type: i.kind, url: i.url, title: plain(i.title), excerpt: plain(i.snippet), publishedAt: i.publishedAt }));
    return new Response(JSON.stringify(problem ? { error: problem } : { items, profiles: result.profiles, more: result.more, partial: result.loose }), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": cache } });
  }
  return new Response(renderSearchPage(pageLang, params, result, problem), { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": cache, "X-Robots-Tag": "noindex", "Referrer-Policy": "strict-origin-when-cross-origin" } });
}
