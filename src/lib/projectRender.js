import { markdownToHtml, markdownToPlainText } from "./markdown.js";
import { normalizeUkrainianQuotes, normalizeUkrainianTitle } from "./typography.js";
import { normalizePolish, normalizeFrench, normalizeJapanese } from "./translateLang.js";

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

const LANGS = ["uk", "en", "crh", "de", "pl", "fr", "ja"];
const LANG_BUTTON = { uk: "UA", en: "EN", crh: "QT", de: "DE", pl: "PL", fr: "FR", ja: "JA" };

function langPrefix(lang) {
  return lang === "uk" ? "" : "/" + lang;
}

function correctCrhDisplay(value) {
  return String(value || "")
    .replace(/L[ьЬвВ]+ivte/g, "Lvivde")
    .replace(/\bUkraina\b/g, "Ukrayina")
    .replace(/\bUkrainada\b/g, "Ukrayinada");
}

function field(project, name, lang) {
  const normalize = name === "title" ? normalizeUkrainianTitle : normalizeUkrainianQuotes;
  if (lang === "en") return project[name + "_en"] || normalize(project[name] || "");
  if (lang === "crh") return correctCrhDisplay(project[name + "_crh"] || normalize(project[name] || ""));
  // Німецька (26.11.2026): переклад ШІ; поки його немає — англійський текст, а не український.
  if (lang === "de") return project[name + "_de"] || project[name + "_en"] || normalize(project[name] || "");
  // Польська (29.11.2026): так само — переклад ШІ, поки його немає — англійський текст.
  // Назви міст — польські (KSNG), зокрема в перекладах, зроблених до 29.11.2026 з формами Kyjiw/Lwiw.
  if (lang === "pl") return project[name + "_pl"] ? normalizePolish(project[name + "_pl"]) : (project[name + "_en"] || normalize(project[name] || ""));
  // Французька (30.11.2026): переклад ШІ, поки його немає — англійський текст.
  if (lang === "fr") return project[name + "_fr"] ? normalizeFrench(project[name + "_fr"]) : (project[name + "_en"] || normalize(project[name] || ""));
  // Японська (19.12.2026): переклад ШІ без вичитки, поки його немає — англійський текст.
  if (lang === "ja") return project[name + "_ja"] ? normalizeJapanese(project[name + "_ja"]) : (project[name + "_en"] || normalize(project[name] || ""));
  return normalize(project[name] || "");
}

function localizedUrls(canonical) {
  const u = new URL(canonical);
  const path = u.pathname.replace(/^\/(en|crh|de|pl|fr|ja)(?=\/|$)/, "") || "/";
  return {
    uk: u.origin + path,
    en: u.origin + "/en" + path,
    crh: u.origin + "/crh" + path,
    de: u.origin + "/de" + path,
    pl: u.origin + "/pl" + path,
    fr: u.origin + "/fr" + path,
    ja: u.origin + "/ja" + path
  };
}

function fmtDate(value, lang) {
  if (!value) return "";
  const d = new Date(value + (value.length === 10 ? "T00:00:00Z" : ""));
  if (Number.isNaN(d.getTime())) return value;
  if (lang === "crh") {
    const months = ["yanvar","fevral","mart","aprel","mayıs","iyün","iyül","avgust","sentâbr","oktâbr","noyabr","dekabr"];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  return d.toLocaleDateString(lang === "en" ? "en-GB" : lang === "de" ? "de-DE" : lang === "pl" ? "pl-PL" : lang === "fr" ? "fr-FR" : lang === "ja" ? "ja-JP" : "uk-UA", { year: "numeric", month: "long", day: "numeric" });
}

const LABELS = {
  uk: {
    eyebrow: "Проєкти ПроМедіа", title: "Проєкти ProMedia", active: "Триває", completed: "Завершено",
    upcoming: "Заплановано", partner: "Партнер", donor: "Донор", dates: "Період", about: "Про проєкт", work: "Що ми робили", results: "Результати",
    more: "Докладніше", back: "← Усі проєкти", empty: "Проєктів поки немає.",
    details: "Дані про організацію", officialName: "Офіційна назва", officialNameValue: "ГО «ПроМедіа»",
    registration: "Реєстраційний номер", address: "Юридична адреса", addressValue: "вул. Володимира Самійленка, 19/44, Київ, Україна, 03118",
    chair: "Голова правління", chairValue: "Андрій Яніцький", phone: "Телефон", email: "Електронна пошта",
    social: "Соціальні мережі", project: "Проєкт ПроМедіа", correction: "Побачили помилку?"
  },
  en: {
    eyebrow: "ProMedia projects", title: "ProMedia Projects", active: "Active", completed: "Completed",
    upcoming: "Upcoming", partner: "Partner", donor: "Donor", dates: "Period", about: "About the project", work: "What we did", results: "Results",
    more: "Learn more", back: "← All projects", empty: "No projects yet.",
    details: "Organization details", officialName: "Official name", officialNameValue: "ProMedia NGO",
    registration: "Registration number", address: "Registered address", addressValue: "19/44 Volodymyra Samiilenka St., Kyiv, Ukraine, 03118",
    chair: "Chair of the Board", chairValue: "Andrii Ianitskyi", phone: "Phone", email: "Email",
    social: "Social media", project: "A ProMedia project", correction: "Found an error?"
  },
  crh: {
    eyebrow: "ProMedia leyhaları", title: "ProMedia leyhaları", active: "Devam ete", completed: "Tamamlandı",
    upcoming: "Planlaştırılğan", partner: "Ortaq", donor: "Donor", dates: "Devir", about: "Layiha aqqında", work: "Ne yaptıq", results: "Neticeler",
    more: "Daa tafsilâtlı", back: "← Bütün leyhalar", empty: "Şimdilik leyha yoq.",
    details: "Teşkilât aqqında malümat", officialName: "Resmiy adı", officialNameValue: "«ProMedia» İCT",
    registration: "Qayd nomeri", address: "Yuridik adres", addressValue: "Volodymyr Samiylenko soqağı, 19/44, Kyiv, Ukrayina, 03118",
    chair: "İdare Keñeşi Reisi", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "Elektron poçta",
    social: "İçtimaiy şebekeler", project: "ProMedia leyhası", correction: "Hata taptıñızmı?"
  },
  de: {
    eyebrow: "Projekte von ProMedia", title: "Projekte von ProMedia", active: "Laufend", completed: "Abgeschlossen",
    upcoming: "Geplant", partner: "Partner", donor: "Förderer", dates: "Zeitraum", about: "Über das Projekt", work: "Was wir getan haben", results: "Ergebnisse",
    more: "Mehr erfahren", back: "← Alle Projekte", empty: "Noch keine Projekte auf Deutsch.",
    details: "Angaben zur Organisation", officialName: "Offizieller Name", officialNameValue: "NGO ProMedia",
    registration: "Registernummer", address: "Rechtliche Anschrift", addressValue: "Volodymyr-Samiilenko-Str. 19/44, 03118 Kyjiw, Ukraine",
    chair: "Vorstandsvorsitzender", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "E-Mail",
    social: "Soziale Medien", project: "Ein Projekt von ProMedia", correction: "Fehler gefunden?"
  },
  pl: {
    eyebrow: "Projekty ProMedia", title: "Projekty ProMedia", active: "W toku", completed: "Zakończony",
    upcoming: "Planowany", partner: "Partner", donor: "Darczyńca", dates: "Okres", about: "O projekcie", work: "Co zrobiliśmy", results: "Rezultaty",
    more: "Więcej", back: "← Wszystkie projekty", empty: "Brak jeszcze projektów po polsku.",
    details: "Dane organizacji", officialName: "Nazwa oficjalna", officialNameValue: "Organizacja pozarządowa ProMedia",
    registration: "Numer rejestracyjny", address: "Adres siedziby", addressValue: "ul. Wołodymyra Samijłenki 19/44, 03118 Kijów, Ukraina",
    chair: "Prezes zarządu", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "E-mail",
    social: "Media społecznościowe", project: "Projekt ProMedia", correction: "Widzisz błąd?"
  },
  fr: {
    eyebrow: "Projets de ProMedia", title: "Projets de ProMedia", active: "En cours", completed: "Terminé",
    upcoming: "À venir", partner: "Partenaire", donor: "Bailleur de fonds", dates: "Période", about: "À propos du projet", work: "Ce que nous avons fait", results: "Résultats",
    more: "En savoir plus", back: "← Tous les projets", empty: "Aucun projet en français pour le moment.",
    details: "Informations sur l’organisation", officialName: "Nom officiel", officialNameValue: "ONG ProMedia",
    registration: "Numéro d’enregistrement", address: "Adresse légale", addressValue: "19/44, rue Volodymyr-Samiilenko, 03118 Kyiv, Ukraine",
    chair: "Président du conseil d’administration", chairValue: "Andrii Ianitskyi", phone: "Téléphone", email: "E-mail",
    social: "Réseaux sociaux", project: "Un projet de ProMedia", correction: "Vous avez repéré une erreur ?"
  },
  ja: {
    eyebrow: "ProMediaのプロジェクト", title: "ProMediaのプロジェクト", active: "進行中", completed: "終了",
    upcoming: "予定", partner: "パートナー", donor: "資金提供者", dates: "期間", about: "プロジェクトについて", work: "私たちが行ったこと", results: "成果",
    more: "詳しく見る", back: "← すべてのプロジェクト", empty: "日本語のプロジェクトはまだありません。",
    details: "団体情報", officialName: "正式名称", officialNameValue: "NGO「ProMedia」",
    registration: "登録番号", address: "所在地", addressValue: "ウクライナ、キーウ、ヴォロディーミル・サミイレンコ通り19/44、03118",
    chair: "理事長", chairValue: "Andrii Ianitskyi", phone: "電話", email: "メール",
    social: "SNS", project: "ProMediaのプロジェクト", correction: "誤りを見つけましたか？"
  }
};

const NAV = {
  uk: { projects: "Проєкти", news: "Новини", communities: "Карта спільнот", ratings: "Рейтинг журфаків", research: "Дослідження", atlas: "Атлас Медіа" },
  en: { projects: "Projects", news: "News", communities: "Media communities", ratings: "Journalism schools", research: "Research", atlas: "Media Atlas" },
  crh: { projects: "Leyhalar", news: "Haberler", communities: "Cemaatlar haritası", ratings: "Jurnalistika fakülteleri reytingi", research: "Tedqiqatlar", atlas: "Mediya Atlası" },
  de: { projects: "Projekte", news: "Nachrichten", communities: "Medien-Communitys", ratings: "Journalistik-Ranking", research: "Forschung", atlas: "Medienatlas" },
  pl: { projects: "Projekty", news: "Wiadomości", communities: "Społeczności medialne", ratings: "Ranking kierunków dziennikarskich", research: "Badania", atlas: "Atlas mediów" },
  fr: { projects: "Projets", news: "Actualités", communities: "Communautés médiatiques", ratings: "Classement des écoles de journalisme", research: "Recherche", atlas: "Atlas des médias" },
  ja: { projects: "プロジェクト", news: "ニュース", communities: "コミュニティ・マップ", ratings: "ジャーナリズム学部ランキング", research: "研究", atlas: "メディア・アトラス" }
};

const URLS = {
  news: { uk: "https://news.promedia.report/", en: "https://news.promedia.report/en/", crh: "https://news.promedia.report/crh/" },
  communities: { uk: "https://communities.promedia.report/", en: "https://communities.promedia.report/en/", crh: "https://communities.promedia.report/crh/" },
  ratings: { uk: "https://ratings.promedia.report/", en: "https://ratings.promedia.report/en/", crh: "https://ratings.promedia.report/crh/" },
  research: { uk: "https://research.promedia.report/", en: "https://research.promedia.report/en/", crh: "https://research.promedia.report/crh/" },
  atlas: { uk: "https://atlas.promedia.report/", en: "https://atlas.promedia.report/en/", crh: "https://atlas.promedia.report/crh/" }
};

function header() {
  return `<promedia-global-header></promedia-global-header>`;
}

function footer() {
  return `<promedia-global-footer></promedia-global-footer>`;
}

function shell({ lang, title, description, canonical, body, ogImage, hasDe = true, hasPl = false, hasFr = false, hasJa = false }) {
  const urls = localizedUrls(canonical);
  const locale = lang === "en" ? "en_US" : lang === "crh" ? "crh_UA" : lang === "de" ? "de_DE" : lang === "pl" ? "pl_PL" : lang === "fr" ? "fr_FR" : lang === "ja" ? "ja_JP" : "uk_UA";
  const alternateLocales = ["uk_UA", "en_US", "crh_UA", ...(hasDe ? ["de_DE"] : []), ...(hasPl ? ["pl_PL"] : []), ...(hasFr ? ["fr_FR"] : []), ...(hasJa ? ["ja_JP"] : [])].filter((item) => item !== locale);
  const defaultOg = lang === "uk" ? "/img/og-share.png" : `/img/og-share-${lang === "de" || lang === "pl" || lang === "fr" || lang === "ja" ? "en" : lang}.png`;
  const socialImage = new URL(ogImage || defaultOg, canonical).toString();
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="ProMedia" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(socialImage)}" />
<meta property="og:image:secure_url" content="${esc(socialImage)}" />
<meta property="og:locale" content="${locale}" />
${alternateLocales.map((item) => `<meta property="og:locale:alternate" content="${item}" />`).join("\n")}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(socialImage)}" />
<link rel="alternate" hreflang="uk" href="${esc(urls.uk)}" />
<link rel="alternate" hreflang="en" href="${esc(urls.en)}" />
<link rel="alternate" hreflang="crh" href="${esc(urls.crh)}" />
${hasDe ? `<link rel="alternate" hreflang="de" href="${esc(urls.de)}" />` : ""}
${hasPl ? `<link rel="alternate" hreflang="pl" href="${esc(urls.pl)}" />` : ""}
${hasFr ? `<link rel="alternate" hreflang="fr" href="${esc(urls.fr)}" />` : ""}
${hasJa ? `<link rel="alternate" hreflang="ja" href="${esc(urls.ja)}" />` : ""}
<link rel="alternate" hreflang="x-default" href="${esc(urls.uk)}" />
<link rel="icon" href="/favicon.png" type="image/png" />
<link rel="stylesheet" href="/css/style.css" />
<script async src="https://news.promedia.report/js/promedia-analytics.js"></script>
</head>
<body>
${header(lang, canonical)}
${body}
${footer(lang)}
<script defer src="/js/promedia-language-suggest.js"></script>
<script defer src="/js/promedia-memorial-popup.js"></script>
<script defer src="/js/promedia-global-shell.js"></script>
</body>
</html>`;
}

function statusLabel(project, lang) {
  const l = LABELS[lang] || LABELS.uk;
  return l[project.project_status] || project.project_status || "";
}

function projectTags(project) {
  if (Array.isArray(project.tags)) return project.tags;
  try { return JSON.parse(project.tags || "[]"); } catch { return []; }
}

function tagLabel(tag, lang) {
  const map = {
    "навчання": { en: "training", crh: "talim", de: "Weiterbildung", pl: "szkolenia", fr: "formation", ja: "研修" },
    "спільнота": { en: "community", crh: "cemaat", de: "Community", pl: "społeczność", fr: "communauté", ja: "コミュニティ" },
    "спільноти": { en: "communities", crh: "cemaatlar", de: "Communitys", pl: "społeczności", fr: "communautés", ja: "コミュニティ" },
    "дослідження": { en: "research", crh: "tedqiqat", de: "Forschung", pl: "badania", fr: "recherche", ja: "研究" },
    "консалтинг": { en: "consulting", crh: "mesleat", de: "Beratung", pl: "doradztwo", fr: "conseil", ja: "コンサルティング" },
    "консультації": { en: "consultations", crh: "mesleatlar", de: "Beratungen", pl: "konsultacje", fr: "consultations", ja: "相談" },
    "медіа": { en: "media", crh: "mediya", de: "Medien", pl: "media", fr: "médias", ja: "メディア" },
    "штучний інтелект": { en: "artificial intelligence", crh: "suniy zekâ", de: "künstliche Intelligenz", pl: "sztuczna inteligencja", fr: "intelligence artificielle", ja: "人工知能" },
    "автоматизація": { en: "automation", crh: "avtomatlaştırma", de: "Automatisierung", pl: "automatyzacja", fr: "automatisation", ja: "自動化" },
    "фактчекінг": { en: "fact-checking", crh: "faktçeking", de: "Faktencheck", pl: "fact-checking", fr: "fact-checking", ja: "ファクトチェック" },
    "відео": { en: "video", crh: "video", de: "Video", pl: "wideo", fr: "vidéo", ja: "動画" },
    "модерація": { en: "moderation", crh: "moderatsiya", de: "Moderation", pl: "moderacja", fr: "modération", ja: "モデレーション" },
    "інструменти": { en: "tools", crh: "aletler", de: "Tools", pl: "narzędzia", fr: "outils", ja: "ツール" },
    "журналістика": { en: "journalism", crh: "jurnalistika", de: "Journalismus", pl: "dziennikarstwo", fr: "journalisme", ja: "ジャーナリズム" },
    "медіаграмотність": { en: "media literacy", crh: "mediya savatlılığı", de: "Medienkompetenz", pl: "edukacja medialna", fr: "éducation aux médias", ja: "メディアリテラシー" },
    "посібник": { en: "guide", crh: "rehber", de: "Leitfaden", pl: "poradnik", fr: "guide", ja: "ガイド" }
  };
  const value = String(tag || "").trim();
  if (lang === "uk") return value;
  const key = value.toLocaleLowerCase("uk-UA");
  return (map[key] && map[key][lang]) || value;
}

function tagUrl(baseUrl, lang, tag) {
  return `${baseUrl}${langPrefix(lang)}/?tag=${encodeURIComponent(tag)}`;
}

function projectFocalStyle(project, format, lang) {
  let data = (lang === "en" || lang === "de" || lang === "pl" || lang === "fr" || lang === "ja") && project.cover_image_url_en ? project.cover_crop_data_en : project.cover_crop_data;
  try { if (typeof data === "string") data = JSON.parse(data); } catch (_) { return ""; }
  const point = data && data[format];
  if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) return "";
  const clamped = (p) => Math.max(0, Math.min(100, Number(p.x))) + "% " + Math.max(0, Math.min(100, Number(p.y))) + "%";
  if (format === "desktop") {
    const mobile = data.mobile && Number.isFinite(Number(data.mobile.x)) && Number.isFinite(Number(data.mobile.y))
      ? clamped(data.mobile) : clamped(point);
    return ' style="--cover-desktop-position:' + clamped(point) + ';--cover-mobile-position:' + mobile + '"';
  }
  return ' style="object-position:' + clamped(point) + '"';
}

function projectImageUrl(project, baseUrl, lang) {
  const raw = String((lang === "en" || lang === "de" || lang === "pl" || lang === "fr" || lang === "ja") && project.cover_image_url_en ? project.cover_image_url_en : (project.cover_image_url || "")).trim();
  if (!raw) return "";

  const projectMarker = "/storage/app/media/projects/";
  const mediaMarker = "/storage/app/media/";
  const lower = raw.toLowerCase();

  let markerIndex = lower.indexOf(projectMarker);
  if (markerIndex >= 0) {
    const file = decodeURIComponent(raw.slice(markerIndex + projectMarker.length));
    return `${baseUrl}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  markerIndex = lower.indexOf(mediaMarker);
  if (markerIndex >= 0) {
    const file = decodeURIComponent(raw.slice(markerIndex + mediaMarker.length));
    return `${baseUrl}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  if (raw.startsWith("projects/")) {
    const file = decodeURIComponent(raw.slice("projects/".length));
    return `${baseUrl}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  if (raw.startsWith("/img/projects/")) return baseUrl + raw;

  try {
    return new URL(raw, baseUrl).toString();
  } catch {
    return "";
  }
}

function projectCard(project, lang, baseUrl) {
  const title = field(project, "title", lang);
  const excerpt = field(project, "excerpt", lang) || markdownToPlainText(field(project, "body_md", lang), 220);
  const href = `${baseUrl}${langPrefix(lang)}/project/${esc(project.slug)}`;
  const statusClass = project.project_status === "active" ? " project-status-active" : (project.project_status === "completed" ? " project-status-completed" : "");
  const tags = projectTags(project);
  const imageUrl = projectImageUrl(project, baseUrl, lang);
  return `<article class="article-card article-card--visual">
    ${imageUrl ? `<a class="article-card-media" href="${href}"><img class="article-card-img" src="${esc(imageUrl)}" alt="${esc(title)}"${projectFocalStyle(project, "feed", lang)} loading="lazy" /></a>` : ""}
    <div class="article-card-body">
      <div class="article-tags">
        <span class="article-tag project-status${statusClass}">${esc(statusLabel(project, lang))}</span>
        ${tags.map((tag) => `<a class="article-tag project-tag" href="${esc(tagUrl(baseUrl, lang, tag))}">${esc(tagLabel(tag, lang))}</a>`).join("")}
      </div>
      <h3><a href="${href}">${esc(title)}</a></h3>
      <p class="article-excerpt">${esc(excerpt)}</p>
      <p><a href="${href}">${LABELS[lang].more} →</a></p>
    </div>
  </article>`;
}

export function renderProjectsHomepage({ projects, lang, baseUrl, allTags = [], selectedTag = "" }) {
  const l = LABELS[lang] || LABELS.uk;
  const filterTitle = lang === "en" ? "Filter by tag" : lang === "crh" ? "Etiket boyunca süz" : lang === "de" ? "Nach Schlagwort filtern" : lang === "pl" ? "Filtruj według tagu" : lang === "fr" ? "Filtrer par mot-clé" : lang === "ja" ? "タグで絞り込む" : "Фільтр за тегом";
  const allLabel = lang === "en" ? "All" : lang === "crh" ? "Episi" : lang === "de" ? "Alle" : lang === "pl" ? "Wszystkie" : lang === "fr" ? "Tous" : lang === "ja" ? "すべて" : "Усі";
  const filters = allTags.length ? `<div class="project-filters" aria-label="${esc(filterTitle)}">
    <span class="project-filters-label">${esc(filterTitle)}:</span>
    <a class="article-tag project-filter${!selectedTag ? " active" : ""}" href="${baseUrl}${langPrefix(lang)}/">${esc(allLabel)}</a>
    ${allTags.map((tag) => `<a class="article-tag project-filter${selectedTag === tag ? " active" : ""}" href="${esc(tagUrl(baseUrl, lang, tag))}">${esc(tagLabel(tag, lang))}</a>`).join("")}
  </div>` : "";
  const body = `<section class="hero"><h1>${l.title}</h1></section>
<main class="wrap">
  ${filters}
  ${projects.length ? `<div class="article-grid">${projects.map((p) => projectCard(p, lang, baseUrl)).join("")}</div>` : `<p class="empty-state">${l.empty}</p>`}
</main>`;
  // hreflang pl на головній проєктів — лише коли вже є хоч один польський переклад.
  return shell({ lang, title: `${l.title} — ProMedia`, description: l.eyebrow, canonical: `${baseUrl}${langPrefix(lang)}/`, body, hasPl: projects.some((p) => p.title_pl), hasFr: projects.some((p) => p.title_fr), hasJa: projects.some((p) => p.title_ja) });
}

export function renderProjectPage({ project, lang, baseUrl }) {
  const l = LABELS[lang] || LABELS.uk;
  const title = field(project, "title", lang);
  const excerpt = field(project, "excerpt", lang) || markdownToPlainText(field(project, "body_md", lang), 220);
  const meta = [];
  if (project.partner || project.partner_en || project.partner_crh || project.partner_de || project.partner_pl || project.partner_fr || project.partner_ja) meta.push(`<div><strong>${l.partner}:</strong> ${esc(field(project, "partner", lang))}</div>`);
  if (project.donor || project.donor_en || project.donor_crh || project.donor_de || project.donor_pl || project.donor_fr || project.donor_ja) meta.push(`<div><strong>${l.donor}:</strong> ${esc(field(project, "donor", lang))}</div>`);
  const exactPeriod = field(project, "period_label", lang);
  if (exactPeriod) meta.push(`<div><strong>${l.dates}:</strong> ${esc(exactPeriod)}</div>`);
  else if (project.start_date || project.end_date) meta.push(`<div><strong>${l.dates}:</strong> ${esc(fmtDate(project.start_date, lang))}${project.end_date ? " — " + esc(fmtDate(project.end_date, lang)) : ""}</div>`);
  const suffix = lang === "uk" ? "" : `_${lang}`;
  const hasOwnTranslation = lang === "uk" || Boolean(String(project[`body_md${suffix}`] || "").trim());
  const hasStructuredContent = Boolean(String(project[`work_md${suffix}`] || "").trim() || String(project[`results_md${suffix}`] || "").trim());
  const fallbackWholeBody = !hasOwnTranslation && normalizeUkrainianQuotes([project.body_md, project.work_md, project.results_md].filter(Boolean).join("\n\n"));
  const overview = fallbackWholeBody || field(project, "body_md", lang);
  const work = hasStructuredContent ? field(project, "work_md", lang) : "";
  const results = hasStructuredContent ? field(project, "results_md", lang) : "";
  const canonical = `${baseUrl}${langPrefix(lang)}/project/${project.slug}`;
  const statusClass = project.project_status === "active" ? " project-status-active" : (project.project_status === "completed" ? " project-status-completed" : "");
  const imageUrl = projectImageUrl(project, baseUrl, lang);
  const body = `<main class="wrap article-page">
    <p class="article-back"><a href="${langPrefix(lang)}/">${l.back}</a></p>
    <div class="article-tags">
      <span class="article-tag project-status${statusClass}">${esc(statusLabel(project, lang))}</span>
      ${projectTags(project).map((tag) => `<a class="article-tag project-tag" href="${esc(tagUrl(baseUrl, lang, tag))}">${esc(tagLabel(tag, lang))}</a>`).join("")}
    </div>
    <h1>${esc(title)}</h1>
    <p class="article-excerpt">${esc(excerpt)}</p>
    ${imageUrl ? `<img class="article-cover" src="${esc(imageUrl)}" alt="${esc(title)}"${projectFocalStyle(project, "desktop", lang)} />` : ""}
    ${meta.length ? `<div class="admin-card" style="margin:24px 0">${meta.join("")}</div>` : ""}
    ${overview ? `<section class="article-body"><h2>${esc(l.about)}</h2>${markdownToHtml(overview)}</section>` : ""}
    ${work ? `<section class="article-body"><h2>${esc(l.work)}</h2>${markdownToHtml(work)}</section>` : ""}
    ${results ? `<section class="article-body"><h2>${esc(l.results)}</h2>${markdownToHtml(results)}</section>` : ""}
    ${project.website_url ? `<p><a class="admin-btn" href="${esc(project.website_url)}" target="_blank" rel="noopener">${l.more}</a></p>` : ""}
  </main>`;
  return shell({ lang, title: `${title} — ProMedia`, description: excerpt, canonical, body, ogImage: imageUrl || undefined, hasDe: Boolean(project.title_de), hasPl: Boolean(project.title_pl), hasFr: Boolean(project.title_fr), hasJa: Boolean(project.title_ja) });
}
