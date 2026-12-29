// Мови мережі після німецької (28.11.2026: польська; 29.11.2026: французька) — один модуль на всі.
// Німецька лишається у src/lib/translateDe.js без змін, щоб не зачепити те, що вже працює.
//
// Нова мова = запис у LANGUAGES (правила, нормалізація, примітка про ШІ) + колонки *_<код>
// (міграція за зразком migrations/0037_polish.sql і scripts/ensure-language-columns.mjs).
// Що саме перекладати автоматично, вирішує ENABLED: етапи вмикаються окремо (спершу проєкти, потім новини).
// Ключ — той самий OPENAI_API_KEY, що й для німецької; модель — OPENAI_TRANSLATE_MODEL або OPENAI_MODEL.

import { outsideUrls, fixTruexa } from "./urlSafe.js";
import { pinActiveSql } from "./pinning.js";
import { logAiUsage } from "./aiUsage.js";
import { translateArticleDelta, saveSnapshot } from "./translateDelta.js";

const SETTLE_SQL = "datetime('now', '-2 hours')";
const LOCK_MINUTES = 12;
const RETRY_AFTER_HOURS = 6;
const STATE_TABLE_SQL = "CREATE TABLE IF NOT EXISTS scheduler_state (key TEXT PRIMARY KEY, value TEXT)";
const ERRORS_TABLE_SQL =
  "CREATE TABLE IF NOT EXISTS translation_errors (kind TEXT NOT NULL, item_id INTEGER NOT NULL, lang TEXT NOT NULL, failed_at TEXT NOT NULL, error TEXT, PRIMARY KEY (kind, item_id, lang))";

// Що перекладає cron. Етап PL 3/3 (29.11.2026): проєкти (не більше 3 за запуск) і новини — з ДЕННИМ ЛІМІТОМ,
// щоб масова поява машинних сторінок не виглядала для Google як «scaled content»:
// articlesPerDay — скільки новин на добу (київська доба), maxArticlesPerRun — скільки за один запуск cron.
// Від найсвіжіших до найстаріших, через 2 години після останньої правки. Нові новини, опубліковані через код
// одразу з польським текстом (titlePl…), у ліміт не входять — їх перекладати не треба.
// Рішення Андрія Яніцького 01.12.2026: OpenAI перекладає лише НОВІ новини (опубліковані за останні
// OPENAI_NEW_ONLY_DAYS дні) — якщо на балансі є гроші. Архів і все, що OpenAI не зміг перекласти,
// перекладають сесії Claude (scripts/export-translation-queue.mjs → content/translations/).
export const OPENAI_NEW_ONLY_DAYS = 3;
export const NEW_ONLY_SQL = (alias) => `datetime(${alias}.published_at) >= datetime('now', '-${OPENAI_NEW_ONLY_DAYS} days')`;
export const PL_ARTICLES_PER_DAY = 25;
export const FR_ARTICLES_PER_DAY = 25;
// Японська (рішення Андрія Яніцького, 19.12.2026): новини й проєкти («Роби по черзі» — головна, проєкти, «Про нас»),
// тільки переклад ШІ без людської вичитки, архів — з тим самим денним лімітом, що й польська та французька.
export const JA_ARTICLES_PER_DAY = 25;
export const ENABLED = {
  pl: { projects: true, articles: true, maxItemsPerRun: 3, maxArticlesPerRun: 2, articlesPerDay: PL_ARTICLES_PER_DAY },
  // Французька, етап 3/3 (30.11.2026): проєкти й новини з тим самим денним лімітом архіву, що й у польської
  // (окремий лічильник). Разом польська й французька — не більше 4 новин за один запуск cron.
  fr: { projects: true, articles: true, maxItemsPerRun: 3, maxArticlesPerRun: 2, articlesPerDay: FR_ARTICLES_PER_DAY },
  ja: { projects: true, articles: true, maxItemsPerRun: 2, maxArticlesPerRun: 2, articlesPerDay: JA_ARTICLES_PER_DAY }
};

// ---------- Польська ----------
// Назви міст — рішення Андрія Яніцького 29.11.2026: офіційні польські назви, як їх зараз пише Польща
// (рекомендації KSNG): Kijów, Lwów, Charków, Odessa. (27.11 було Kyjiw/Lwiw — скасовано.)
const PL_RULES = [
  "You are a senior Polish-language news editor and translator for ProMedia, a Ukrainian NGO that publishes news about media, journalism and communications.",
  "When the English reference gives a US dollar equivalent next to a hryvnia or rouble amount (e.g. „304 billion hryvnias (about $6.8 billion)“), keep the same dollar equivalent in brackets in your translation, and translate the note about the exchange rate after the --- line. This is required even though the Ukrainian original has no dollars. In the headline give the amount in US dollars only, as the English headline does, without hryvnias. Never calculate an equivalent yourself (decision of Andrii Ianitskyi, 29.12.2026).",
  "Translate the Ukrainian original into natural, idiomatic literary Polish in a clear journalistic register for Polish journalists, researchers, media-development organisations and donors.",
  "An English version of the same text is attached as a reference only: follow its spelling of personal names, organisations and media brands, and its short explanations of Ukrainian realities. If the Ukrainian original and the English reference differ, the Ukrainian original wins.",
  "Write Ukrainian personal names exactly as in the English reference (passport-style Latin, e.g. Andrii Ianitskyi); never re-transliterate them into Polish conventions. Media brands keep the spelling of their own logo (Texty.org.ua, Suspilne, Ukrainska Pravda).",
  "Names of Ukrainian media, studios, organisations, projects and products are ALWAYS written in Latin letters exactly as in the English reference (e.g. Intent, not «Інтент»; Detector Media, not «Детектор медіа»). Never leave any Cyrillic in the Polish text — not in names, not in quotes, not in titles. If the English reference has no Latin form, transliterate the Ukrainian name into Latin as the English version would.",
  "Ukrainian place names: use the official Polish names recommended by the Polish Commission on Standardization of Geographical Names Outside Poland (KSNG), as Polish media and institutions write them today: Kijów, Lwów, Charków, Odessa, Dniepr (the city and the river), Mikołajów, Zaporoże, Czernihów, Czarnobyl, Chersoń, Iwano-Frankiwsk, Krym, Ukraina; decline them by Polish grammar (w Kijowie, z Kijowa, we Lwowie, ze Lwowa, w Charkowie, w Odessie). For places without a Polish exonym, transliterate the Ukrainian name into Polish letters. Never use names imposed by Russia (Soviet or occupation names) or Russian spellings of places without a Polish exonym.",
  "Crimea (Krym) is part of Ukraine; never describe it otherwise.",
  "At the first mention, briefly explain Ukrainian institutions or realities a Polish reader may not know (e.g. „Suspilne, ukraiński nadawca publiczny”), as the English reference does. Keep such explanations short and add no new facts.",
  "When a Ukrainian media outlet, publisher or newsroom is mentioned, make clear at the first mention that it is Ukrainian (e.g. „ukraiński portal Texty.org.ua”, „ukraińskie wydawnictwo …”) — the Ukrainian original omits this because its readers know it. Foreign media need no such label.",
  "ProMedia's joke tarot game «Вероніка Феншуй» (tarot.promedia.report) is called Media Tarot in every language except Ukrainian and Crimean Tatar: write Media Tarot, not Veronika Fenshui (decision of Andrii Ianitskyi, 14.12.2026). Veronika Fenshui may appear only when the text explicitly talks about the Ukrainian name of the game or the fictional fortune-teller.",
  "The Ukrainian Telegram network «Труха» is always written Truexa in Latin script, as it spells itself (truexa.com); never Trukha or Truha.",
  "ГО «ПроМедіа» / ProMedia is always „ProMedia” (the organisation: „ukraińska organizacja pozarządowa ProMedia”, later simply „ProMedia”). Keep „ProMedia Report” and other product names unchanged.",
  "Use Polish quotation marks „…” for every quotation and every name or title in quotes — never Ukrainian or French «…» and never English \"…\" as the outer quotes; «…» is allowed only for a quotation nested inside „…”. Names of media written in Latin need no quotes at all (Intent, Suspilne). Use feminine forms for women's roles (dziennikarka, redaktorka naczelna, badaczka). For mixed groups use pair forms or neutral wording (dziennikarki i dziennikarze, środowisko medialne); never use gender stars or slashes.",
  "Attribute sources in the sentence (who reports or says it), e.g. „…, informuje Texty.org.ua”.",
  "Block markers stay on their own lines exactly as they are (:::note Label, :::fold Title, :::soundtrack Label | Title, closing :::); translate only the label or title and the text inside. Preserve Markdown exactly: headings, lists, blockquotes, tables, **bold**, *italics*, ==highlighted phrases== (keep the == markers around the corresponding Polish phrase) Word notes {{word::short note}} stay as notes: translate both the word and the note, keep the {{ :: }} markers., links [text](url) with unchanged URLs, images ![alt](url) with unchanged URLs (translate alt text and captions), embedded video lines and the notes block after a line with ---. Keep paragraph breaks.",
  "Translate everything that is Ukrainian prose; leave no Ukrainian or Russian words except proper names already in Latin. Do not add, drop or soften facts, numbers, dates, quotes, links or legal caveats (allegations stay attributed: „rzekomo”, „według …”).",
  "The excerpt is a Polish SEO teaser under 170 characters. If the Ukrainian excerpt is empty, write one from the text.",
  "Return empty strings for fields whose Ukrainian source is empty."
].join("\n");

// Польські назви (KSNG) замість транслітерації з української та англійських форм, з відмінками.
// Порядок важливий: довші форми — першими. \b у JS не знає польських літер, тож межу слова задаємо явно.
const PL_PLACES = [
  ["Kyjiwem", "Kijowem"], ["Kyjiwie", "Kijowie"], ["Kyjiwa", "Kijowa"], ["Kyjiwowi", "Kijowowi"], ["Kyjiw", "Kijów"],
  ["Lwiwem", "Lwowem"], ["Lwiwie", "Lwowie"], ["Lwiwa", "Lwowa"], ["Lwiwowi", "Lwowowi"], ["Lwiw", "Lwów"],
  ["Charkiwem", "Charkowem"], ["Charkiwie", "Charkowie"], ["Charkiwa", "Charkowa"], ["Charkiwowi", "Charkowowi"], ["Charkiw", "Charków"],
  ["Odesą", "Odessą"], ["Odesie", "Odessie"], ["Odesy", "Odessy"], ["Odesę", "Odessę"], ["Odesa", "Odessa"],
  ["Mykołajiwie", "Mikołajowie"], ["Mykołajiwa", "Mikołajowa"], ["Mykołajiw", "Mikołajów"],
  ["Czernihiwie", "Czernihowie"], ["Czernihiwa", "Czernihowa"], ["Czernihiw", "Czernihów"],
  ["Czornobylu", "Czarnobylu"], ["Czornobyl", "Czarnobyl"],
  ["Kyiv", "Kijów"], ["Kiev", "Kijów"], ["Kiew", "Kijów"], ["Lviv", "Lwów"], ["Kharkiv", "Charków"]
];
const PL_LETTER = "A-Za-zĄąĆćĘęŁłŃńÓóŚśŹźŻż";
const PL_PLACE_RES = PL_PLACES.map(([from, to]) => [new RegExp(`(^|[^${PL_LETTER}])${from}(?![${PL_LETTER}])`, "g"), to]);

// Мінімальні виправлення того, що модель іноді пише по-своєму. Застосовується й до ручних перекладів.
export function normalizePolish(text) {
  const s = outsideUrls(text, (part) => {
    for (const [re, to] of PL_PLACE_RES) part = part.replace(re, (_, pre) => pre + to);
    return fixTruexa(part).replace(/\bYanitskyi\b/g, "Ianitskyi");
  });
  return polishQuotes(s).trim();
}

// Польські лапки (правило Андрія Яніцького 30.11.2026): зовнішні «…» → „…”; «…» лишаються лише всередині „…”.
// Markdown-посилання й код не чіпаємо — лапки там рідкісні, а сканер іде по символах, не ламаючи розмітки.
export function polishQuotes(text) {
  let out = "";
  let depth = 0; // скільки відкритих „
  const stack = []; // що відкрили: "pl" („) чи "fr" («)
  for (const ch of String(text || "")) {
    if (ch === "„") { stack.push("pl"); depth++; out += ch; continue; }
    if (ch === "”" && stack.length && stack[stack.length - 1] === "pl") { stack.pop(); depth--; out += ch; continue; }
    if (ch === "«") { if (depth > 0) { stack.push("fr"); out += ch; } else { stack.push("pl-from-fr"); depth++; out += "„"; } continue; }
    if (ch === "»") {
      const top = stack[stack.length - 1];
      if (top === "fr") { stack.pop(); out += ch; continue; }
      if (top === "pl-from-fr") { stack.pop(); depth--; out += "”"; continue; }
    }
    out += ch;
  }
  return out;
}

// Кирилиця в польському перекладі — помилка (назви медіа мають бути латиницею, як в англійській версії).
export const CYRILLIC_RE = /[\u0400-\u04FF]/;

// Перевірка якості перекладу тексту (03.12.2026, після перевірки PL/FR: автопереклад OpenAI губив посилання
// на джерела й лишав неперекладені українські фрази). Повертає список проблем; порожній — гаразд.
// Кирилиця допустима лише як коротка цитата (до 3 слів поспіль, напр. „Вперёд, Россия!”).
const LINK_RE = /\]\(([^)\s]+)/g;
const CYR_RUN_RE = /[\u0400-\u04FF]+(?:[\s«»„”“"'’.,:;!?()–—-]+[\u0400-\u04FF]+){3,}/;
// Інфографіка мовами (рішення Андрія Яніцького, 14.12.2026): в українському тексті — українська версія
// діаграми (файл «…-uk.png»), у всіх інших мовах — англійська («…-en.png»). Автопереклад DE/PL/FR іде
// з українського тексту, тож після перекладу підставляємо англійські файли.
const IMG_LANG_RE = /(\]\([^)\s]*?)-(uk|en|crh|de|pl|fr|ja)\.(png|jpe?g|webp|svg)(?=[)\s])/gi;
export function localizeInfographics(md) {
  return String(md || "").replace(/(\]\([^)\s]*?)-uk\.(png|jpe?g|webp|svg)(?=[)\s])/gi, "$1-en.$2");
}
const sameInfographic = (md) => String(md || "").replace(IMG_LANG_RE, "$1-uk.$3");

export function translationProblems(sourceBody, body) {
  const problems = [];
  sourceBody = sameInfographic(sourceBody);
  body = sameInfographic(body);
  const have = new Set([...String(body || "").matchAll(LINK_RE)].map((m) => m[1]));
  const lost = [...String(sourceBody || "").matchAll(LINK_RE)].map((m) => m[1]).filter((u) => !have.has(u));
  if (lost.length) problems.push(`links lost: ${lost.slice(0, 5).join(", ")}`);
  const run = String(body || "").match(CYR_RUN_RE);
  if (run) problems.push(`untranslated Cyrillic: ${run[0].slice(0, 80)}`);
  return problems;
}

// ---------- Французька ----------
// Назви міст (29.11.2026, на погодження Андрієві): Kyiv, Lviv, Kharkiv — як пише МЗС Франції (#KyivNotKiev),
// а не «Kiev» з французьких словників; Odessa — усталена французька форма.
const FR_RULES = [
  "You are a senior French-language news editor and translator for ProMedia, a Ukrainian NGO that publishes news about media, journalism and communications.",
  "When the English reference gives a US dollar equivalent next to a hryvnia or rouble amount (e.g. „304 billion hryvnias (about $6.8 billion)“), keep the same dollar equivalent in brackets in your translation, and translate the note about the exchange rate after the --- line. This is required even though the Ukrainian original has no dollars. In the headline give the amount in US dollars only, as the English headline does, without hryvnias. Never calculate an equivalent yourself (decision of Andrii Ianitskyi, 29.12.2026).",
  "Translate the Ukrainian original into natural, idiomatic French in a clear journalistic register for French-speaking journalists, researchers, media-development organisations and donors in France, Belgium, Switzerland, Canada and elsewhere. Use standard international French, not regional usage.",
  "An English version of the same text is attached as a reference only: follow its spelling of personal names, organisations and media brands, and its short explanations of Ukrainian realities. If the Ukrainian original and the English reference differ, the Ukrainian original wins.",
  "Write Ukrainian personal names exactly as in the English reference (passport-style Latin, e.g. Andrii Ianitskyi); never re-transliterate them into French conventions. Media brands keep the spelling of their own logo (Texty.org.ua, Suspilne, Ukrainska Pravda).",
  "Ukrainian place names: Kyiv (never Kiev), Lviv, Kharkiv, Odessa, Dnipro, Zaporijjia, Mykolaïv, Tchernihiv, Tchernobyl, Kherson, Ivano-Frankivsk, la Crimée, l'Ukraine; for other places transliterate the Ukrainian name in the French way. Never use names imposed by Russia (Soviet or occupation names) or Russian spellings.",
  "Crimea (la Crimée) is part of Ukraine; never describe it otherwise.",
  "At the first mention, briefly explain Ukrainian institutions or realities a French reader may not know (e.g. « Suspilne, le diffuseur public ukrainien »), as the English reference does. Keep such explanations short and add no new facts.",
  "When a Ukrainian media outlet, publisher or newsroom is mentioned, make clear at the first mention that it is Ukrainian (e.g. « le média ukrainien Texty.org.ua », « la maison d'édition ukrainienne … ») — the Ukrainian original omits this because its readers know it. Foreign media need no such label.",
  "ProMedia's joke tarot game «Вероніка Феншуй» (tarot.promedia.report) is called Media Tarot in every language except Ukrainian and Crimean Tatar: write Media Tarot, not Veronika Fenshui (decision of Andrii Ianitskyi, 14.12.2026). Veronika Fenshui may appear only when the text explicitly talks about the Ukrainian name of the game or the fictional fortune-teller.",
  "The Ukrainian Telegram network «Труха» is always written Truexa in Latin script, as it spells itself (truexa.com); never Trukha or Truha.",
  "ГО «ПроМедіа» / ProMedia is always « ProMedia » (the organisation: « l'ONG ukrainienne ProMedia », later simply « ProMedia »). Keep « ProMedia Report » and other product names unchanged.",
  "Follow French typography: guillemets « … » with non-breaking spaces inside, a non-breaking space before : ; ! ? and », the apostrophe ’. Use feminine forms for women's roles (journaliste, rédactrice en chef, chercheuse). For mixed groups use neutral or doubled wording (les journalistes, journalistes et chercheurs et chercheuses); never use the point médian.",
  "Attribute sources in the sentence (who reports or says it), e.g. « …, rapporte Texty.org.ua ».",
  "Block markers stay on their own lines exactly as they are (:::note Label, :::fold Title, :::soundtrack Label | Title, closing :::); translate only the label or title and the text inside. Preserve Markdown exactly: headings, lists, blockquotes, tables, **bold**, *italics*, ==highlighted phrases== (keep the == markers around the corresponding French phrase) Word notes {{word::short note}} stay as notes: translate both the word and the note, keep the {{ :: }} markers., links [text](url) with unchanged URLs, images ![alt](url) with unchanged URLs (translate alt text and captions), embedded video lines and the notes block after a line with ---. Keep paragraph breaks.",
  "Translate everything that is Ukrainian prose; leave no Ukrainian or Russian words except proper names already in Latin. Do not add, drop or soften facts, numbers, dates, quotes, links or legal caveats (allegations stay attributed: « selon … », « présumé »).",
  "The excerpt is a French SEO teaser under 170 characters. If the Ukrainian excerpt is empty, write one from the text.",
  "Return empty strings for fields whose Ukrainian source is empty."
].join("\n");

const FR_LETTER = "A-Za-zÀ-ÖØ-öø-ÿŒœ";
const FR_PLACES = [["Kiev", "Kyiv"], ["Kiew", "Kyiv"], ["Kyïv", "Kyiv"], ["Lvov", "Lviv"], ["Kharkov", "Kharkiv"], ["Odesa", "Odessa"], ["Dnipropetrovsk", "Dnipro"]];
const FR_PLACE_RES = FR_PLACES.map(([from, to]) => [new RegExp(`(^|[^${FR_LETTER}])${from}(?![${FR_LETTER}])`, "g"), to]);

// Мінімальні виправлення того, що модель іноді пише по-своєму. Застосовується й до ручних перекладів.
export function normalizeFrench(text) {
  return outsideUrls(text, (part) => {
    for (const [re, to] of FR_PLACE_RES) part = part.replace(re, (_, pre) => pre + to);
    return fixTruexa(part).replace(/\bYanitskyi\b/g, "Ianitskyi");
  }).trim();
}

// ---------- Японська (19.12.2026) ----------
// Назви міст — за рішенням уряду Японії від 31.03.2022 (МЗС Японії, press1_000813): за українською вимовою —
// キーウ, ハルキウ, オデーサ, ドニプロ, ルハンシク, チョルノービリ; マリウポリ і クリミア не змінювалися.
const JA_RULES = [
  "You are a senior Japanese-language news editor and translator for ProMedia, a Ukrainian NGO that publishes news about media, journalism and communications.",
  "When the English reference gives a US dollar equivalent next to a hryvnia or rouble amount (e.g. „304 billion hryvnias (about $6.8 billion)“), keep the same dollar equivalent in brackets in your translation, and translate the note about the exchange rate after the --- line. This is required even though the Ukrainian original has no dollars. In the headline give the amount in US dollars only, as the English headline does, without hryvnias. Never calculate an equivalent yourself (decision of Andrii Ianitskyi, 29.12.2026).",
  "Translate the Ukrainian original into natural Japanese in the plain written style of Japanese newspapers (である/だ調 in the body, concise headlines) for Japanese journalists, researchers, students and readers interested in Ukraine and media.",
  "An English version of the same text is attached as a reference only: follow its spelling of organisations and media brands and its short explanations of Ukrainian realities. If the Ukrainian original and the English reference differ, the Ukrainian original wins.",
  "Write Ukrainian personal names in katakana by their Ukrainian pronunciation, with ・ between given name and surname, in the order of the original (e.g. アンドリー・ヤニツキー). Japanese personal names are written in their usual kanji when the source makes them unambiguous; otherwise in katakana. Media brands written in Latin letters stay in Latin letters (Texty.org.ua, Suspilne, NHK, Yomiuri Shimbun may be written 読売新聞).",
  "Ukrainian place names follow the decision of the Government of Japan of 31 March 2022 to use Ukrainian-based names: キーウ (never キエフ), ハルキウ (never ハリコフ), オデーサ (never オデッサ), ドニプロ (the city), ルハンシク (never ルガンスク), チョルノービリ (never チェルノブイリ), マリウポリ, クリミア, ウクライナ. For other places transliterate the Ukrainian (not Russian) pronunciation into katakana. Never use names imposed by Russia.",
  "Crimea (クリミア) is part of Ukraine; never describe it otherwise.",
  "At the first mention, briefly explain Ukrainian institutions or realities a Japanese reader may not know (e.g. ウクライナの公共放送局Suspilne), as the English reference does. Keep such explanations short and add no new facts.",
  "When a Ukrainian media outlet, publisher or newsroom is mentioned, make clear at the first mention that it is Ukrainian (e.g. ウクライナのメディアTexty.org.ua). Foreign media need no such label.",
  "ProMedia's joke tarot game «Вероніка Феншуй» (tarot.promedia.report) is called Media Tarot in every language except Ukrainian and Crimean Tatar.",
  "The Ukrainian Telegram network «Труха» is always written Truexa in Latin script, as it spells itself (truexa.com); never Trukha or Truha.",
  "ГО «ПроМедіа» / ProMedia is always ProMedia in Latin letters (the organisation at the first mention: ウクライナのNGO「ProMedia」, later simply ProMedia).",
  "Use Japanese punctuation 、 and 。, and Japanese quotation marks 「…」 for quotations (『…』 for a quotation inside a quotation and for titles of books, films and programmes). Numbers in Arabic numerals; large amounts with 万 and 億 where natural (e.g. 380万ドル). Dates as 2026年12月19日.",
  "Attribute sources in the sentence (who reports or says it), e.g. …とTexty.org.uaが報じた.",
  "Block markers stay on their own lines exactly as they are (:::note Label, :::fold Title, :::soundtrack Label | Title, closing :::); translate only the label or title and the text inside. Preserve Markdown exactly: headings, lists, blockquotes, tables, **bold**, *italics*, ==highlighted phrases== (keep the == markers around the corresponding Japanese phrase), word notes {{word::short note}} (translate both the word and the note, keep the {{ :: }} markers), links [text](url) with unchanged URLs, images ![alt](url) with unchanged URLs (translate alt text and captions), embedded video lines and the notes block after a line with ---. Keep paragraph breaks.",
  "Translate everything that is Ukrainian prose; leave no Ukrainian or Russian words. Do not add, drop or soften facts, numbers, dates, quotes, links or legal caveats (allegations stay attributed: …とされる, …によると).",
  "The excerpt is a Japanese SEO teaser under 90 characters. If the Ukrainian excerpt is empty, write one from the text.",
  "Return empty strings for fields whose Ukrainian source is empty."
].join("\n");

// Російські форми назв, які модель іноді пише за старою звичкою, → форми уряду Японії (31.03.2022).
const JA_PLACES = [["キエフ", "キーウ"], ["ハリコフ", "ハルキウ"], ["オデッサ", "オデーサ"], ["ルガンスク", "ルハンシク"], ["チェルノブイリ", "チョルノービリ"], ["ドニエプロペトロフスク", "ドニプロ"]];

// Мінімальні виправлення того, що модель іноді пише по-своєму. Застосовується й до ручних перекладів.
export function normalizeJapanese(text) {
  return outsideUrls(text, (part) => {
    for (const [from, to] of JA_PLACES) part = part.split(from).join(to);
    return fixTruexa(part).replace(/\bYanitskyi\b/g, "Ianitskyi");
  }).trim();
}

export const LANGUAGES = {
  pl: {
    code: "pl",
    name: "Polish",
    rules: PL_RULES,
    normalize: normalizePolish,
    aiNote: "Tekst przetłumaczono z pomocą AI"
  },
  fr: {
    code: "fr",
    name: "French",
    rules: FR_RULES,
    normalize: normalizeFrench,
    aiNote: "Texte traduit avec l’aide de l’IA"
  },
  ja: {
    code: "ja",
    name: "Japanese",
    rules: JA_RULES,
    normalize: normalizeJapanese,
    aiNote: "この記事はAIの支援によりウクライナ語から翻訳されました",
    // Японський текст значно коротший в знаках, ніж український: «обрізаним» вважаємо коротший за 20%.
    minLengthRatio: 0.2
  }
};

const ARTICLE_FIELDS = ["title", "excerpt", "body_md"];
const PROJECT_FIELDS = ["title", "excerpt", "body_md", "work_md", "results_md", "partner", "donor", "period_label"];
const keyOf = (col) => col.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

function schemaFor(cols) {
  const properties = Object.fromEntries(cols.map((col) => [keyOf(col), { type: "string" }]));
  return { type: "object", additionalProperties: false, required: cols.map(keyOf), properties };
}

function responseText(data) {
  if (typeof data.output_text === "string") return data.output_text;
  const chunks = [];
  for (const item of data.output || []) {
    for (const content of item.content || []) if (typeof content.text === "string") chunks.push(content.text);
  }
  return chunks.join("");
}

function coverMetaOf(row) {
  try { const m = typeof row.cover_crop_data === "string" ? JSON.parse(row.cover_crop_data) : row.cover_crop_data; return m && typeof m === "object" ? m : {}; } catch { return {}; }
}
function coverCaptionOf(row) {
  const c = coverMetaOf(row).caption;
  return c && typeof c === "object" ? c : null;
}

export async function translateTo(env, lang, kind, source) {
  const cfg = LANGUAGES[lang];
  if (!cfg) throw new Error(`Unknown language ${lang}`);
  const apiKey = String(env.OPENAI_API_KEY || "").trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  let cols = kind === "project" ? PROJECT_FIELDS : ARTICLE_FIELDS;
  const original = Object.fromEntries(cols.map((col) => [col, String(source[col] || "")]));
  const english = Object.fromEntries(cols.map((col) => [col, String(source[`${col}_en`] || "")]));
  const caption = kind === "article" ? coverCaptionOf(source) : null;
  if (caption?.uk && !caption[lang]) {
    cols = [...cols, "cover_caption"];
    original.cover_caption = String(caption.uk);
    english.cover_caption = String(caption.en || "");
  }
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OPENAI_TRANSLATE_MODEL || env.OPENAI_MODEL || "gpt-6-luna",
      store: false,
      reasoning: { effort: "low" },
      input: [
        { role: "system", content: [{ type: "input_text", text: cfg.rules + "\n" + "When adapting a story into any non-Ukrainian language (including Crimean Tatar), make the headline standalone for that audience. If the story concerns Ukraine, Ukrainian institutions, legislation or local events, explicitly name the relevant country or city in the headline whenever needed for understanding. Use only geographic context established in the source article; this is clarification, not a new fact. Apply the same rule to SEO headlines and descriptions. Before returning the translation, independently read the headline without the body and correct any missing geographic context." }] },
        { role: "user", content: [{ type: "input_text", text: JSON.stringify({ kind, ukrainianOriginal: original, englishReference: english }) }] }
      ],
      text: { format: { type: "json_schema", name: `promedia_${kind}_${lang}`, strict: true, schema: schemaFor(cols) } }
    })
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { throw new Error(`OpenAI returned non-JSON (HTTP ${response.status})`); }
  if (!response.ok) throw new Error(data?.error?.message || `OpenAI API ${response.status}`);
  await logAiUsage(env, `translate-${lang}`, data);
  const parsed = JSON.parse(responseText(data));
  const out = {};
  for (const col of cols) out[`${col}_${lang}`] = original[col].trim() ? cfg.normalize(parsed[keyOf(col)]) : "";
  if (!out[`title_${lang}`]) throw new Error(`Empty ${cfg.name} title`);
  // Польська: кирилиця в заголовку чи лиді — переклад бракуємо (повтор через 6 годин).
  if ((lang === "pl" || lang === "ja") && (CYRILLIC_RE.test(out[`title_${lang}`]) || CYRILLIC_RE.test(out[`excerpt_${lang}`] || ""))) {
    throw new Error(`${cfg.name} title or excerpt contains Cyrillic`);
  }
  if (original.body_md.trim() && out[`body_md_${lang}`].length < original.body_md.length * (cfg.minLengthRatio || 0.5)) {
    throw new Error(`${cfg.name} body looks truncated`);
  }
  return out;
}

const lockKey = (lang) => `${lang}_translate_lock`;
const dayKey = (lang) => `${lang}_articles_translated_day`;
// Київська дата (YYYY-MM-DD) — лічильник денного ліміту скидається опівночі за Києвом.
export function kyivDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
async function articlesToday(db, lang) {
  const row = await db.prepare("SELECT value FROM scheduler_state WHERE key = ?").bind(dayKey(lang)).first();
  const [date, count] = String(row?.value || "").split(":");
  return date === kyivDate() ? Number(count) || 0 : 0;
}
async function countArticle(db, lang) {
  const n = (await articlesToday(db, lang)) + 1;
  await db.prepare(
    "INSERT INTO scheduler_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).bind(dayKey(lang), `${kyivDate()}:${n}`).run();
}
async function takeLock(db, lang) {
  await db.prepare(STATE_TABLE_SQL).run();
  const row = await db.prepare("SELECT value FROM scheduler_state WHERE key = ?").bind(lockKey(lang)).first();
  if (row?.value && Date.parse(row.value) > Date.now() - LOCK_MINUTES * 60 * 1000) return false;
  await db.prepare(
    "INSERT INTO scheduler_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).bind(lockKey(lang), new Date().toISOString()).run();
  return true;
}
async function releaseLock(db, lang) {
  await db.prepare("UPDATE scheduler_state SET value = '' WHERE key = ?").bind(lockKey(lang)).run();
}

const notFailedRecently = (kind, alias, lang) => `NOT EXISTS (SELECT 1 FROM translation_errors e WHERE e.kind = '${kind}' AND e.item_id = ${alias}.id AND e.lang = '${lang}' AND datetime(e.failed_at) > datetime('now', '-${RETRY_AFTER_HOURS} hours'))`;
// Польські переклади з кирилицею в заголовку чи лиді (до 30.11.2026) перекладаються наново — у межах денного ліміту.
const PL_CYRILLIC = (alias) => ` OR ${alias}.title_pl GLOB '*[А-ЯЁЄІЇҐа-яёєіїґ]*' OR ${alias}.excerpt_pl GLOB '*[А-ЯЁЄІЇҐа-яёєіїґ]*'`;
const needsSql = (alias, lang) => `(${alias}.title_${lang} IS NULL OR ${alias}.title_${lang} = '' OR ${alias}.${lang}_translated_at IS NULL OR datetime(${alias}.${lang}_translated_at) < datetime(COALESCE(${alias}.updated_at, ${alias}.published_at))${lang === "pl" ? PL_CYRILLIC(alias) : ""})`;

export async function pendingFor(db, lang, { projects = true, articles = true } = {}) {
  if (!LANGUAGES[lang]) return null;
  await db.prepare(ERRORS_TABLE_SQL).run();
  if (projects) {
    const project = await db.prepare(
      `SELECT p.* FROM projects p WHERE p.publication_status = 'published' AND p.deleted_at IS NULL
         AND ${needsSql("p", lang)}
         AND datetime(COALESCE(p.updated_at, p.published_at, p.created_at)) <= ${SETTLE_SQL} AND ${notFailedRecently("project", "p", lang)}
       ORDER BY p.id DESC LIMIT 1`
    ).first().catch(() => null);
    if (project) return { kind: "project", row: project };
  }
  if (articles) {
    const article = await db.prepare(
      `SELECT a.* FROM articles a WHERE a.status = 'published' AND a.deleted_at IS NULL
         AND ${needsSql("a", lang)} AND ${NEW_ONLY_SQL("a")}
         AND datetime(COALESCE(a.updated_at, a.published_at, a.created_at)) <= ${SETTLE_SQL} AND ${notFailedRecently("article", "a", lang)}
       ORDER BY ${pinActiveSql("a.")} DESC, (a.card_style = 'hero') DESC, a.published_at DESC LIMIT 1`
    ).first();
    if (article) return { kind: "article", row: article };
  }
  return null;
}

// Перекладає до maxItems матеріалів однією мовою. Повертає перекладені slug.
export async function runTranslation(env, lang, { projects = false, articles = false, maxItems = 3, maxArticlesPerRun = 2, articlesPerDay = 0, budgetMs = 4 * 60 * 1000 } = {}) {
  const db = env.DB;
  if (!LANGUAGES[lang] || (!projects && !articles)) return [];
  if (!String(env.OPENAI_API_KEY || "").trim()) return [];
  if (!(await takeLock(db, lang))) return [];
  const started = Date.now();
  const done = [];
  let articlesThisRun = 0;
  try {
    for (let n = 0; n < maxItems && Date.now() - started < budgetMs; n++) {
      // Денний ліміт новин (0 = без ліміту) і ліміт за запуск.
      const articlesAllowed = articles && articlesThisRun < maxArticlesPerRun
        && (!articlesPerDay || (await articlesToday(db, lang)) < articlesPerDay);
      if (!projects && !articlesAllowed) break;
      const job = await pendingFor(db, lang, { projects, articles: articlesAllowed });
      if (!job) break;
      const { kind, row } = job;
      const table = kind === "project" ? "projects" : "articles";
      try {
        // Новини: після правки перекладаємо лише змінені абзаци (рішення Андрія Яніцького, 17.12.2026).
        const tr = kind === "article"
          ? (await translateArticleDelta(db, lang, row, (src) => translateTo(env, lang, kind, src))).out
          : await translateTo(env, lang, kind, row);
        if (tr[`body_md_${lang}`]) tr[`body_md_${lang}`] = localizeInfographics(tr[`body_md_${lang}`]);
        if (kind === "article") {
          const problems = translationProblems(row.body_md, tr[`body_md_${lang}`]);
          if (problems.length) throw new Error(`Translation rejected: ${problems.join("; ")}`);
        }
        const captionCol = `cover_caption_${lang}`;
        const caption = tr[captionCol];
        delete tr[captionCol];
        if (caption) {
          const meta = coverMetaOf(row);
          meta.caption = { ...(meta.caption || {}), [lang]: caption };
          tr.cover_crop_data = JSON.stringify(meta);
        }
        const cols = Object.keys(tr);
        // updated_at не чіпаємо: переклад — не редакційна правка.
        await db.prepare(
          `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")}, ${lang}_translated_at = ? WHERE id = ?`
        ).bind(...cols.map((c) => tr[c] || null), new Date().toISOString(), row.id).run();
        await db.prepare("DELETE FROM translation_errors WHERE kind = ? AND item_id = ? AND lang = ?").bind(kind, row.id, lang).run();
        if (kind === "article") await saveSnapshot(db, kind, row, lang);
        if (kind === "article") { articlesThisRun++; await countArticle(db, lang); }
        done.push(row.slug);
      } catch (err) {
        await db.prepare(
          "INSERT INTO translation_errors (kind, item_id, lang, failed_at, error) VALUES (?, ?, ?, ?, ?) ON CONFLICT(kind, item_id, lang) DO UPDATE SET failed_at = excluded.failed_at, error = excluded.error"
        ).bind(kind, row.id, lang, new Date().toISOString(), String(err?.message || err).slice(0, 500)).run();
        console.error(`${lang}-translate`, kind, row.slug, err?.message || err);
        if (/api key|quota|billing|insufficient|401|429/i.test(String(err?.message || ""))) break;
      }
    }
  } finally {
    await releaseLock(db, lang);
  }
  return done;
}

// Для cron: усі мови, для яких щось увімкнено в ENABLED. Поки все вимкнено — нічого не робить і не читає D1.
export async function runLanguageTranslations(env, enabled = ENABLED) {
  const out = {};
  for (const [lang, cfg] of Object.entries(enabled)) {
    if (!cfg || (!cfg.projects && !cfg.articles)) continue;
    out[lang] = await runTranslation(env, lang, {
      projects: !!cfg.projects, articles: !!cfg.articles, maxItems: cfg.maxItemsPerRun || 3,
      maxArticlesPerRun: cfg.maxArticlesPerRun || 2, articlesPerDay: cfg.articlesPerDay || 0
    });
  }
  return out;
}

export async function languageStatus(db, lang) {
  if (!LANGUAGES[lang]) return { error: "unknown language" };
  await db.prepare(ERRORS_TABLE_SQL).run();
  const count = (table, where) => db.prepare(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN title_${lang} IS NOT NULL AND title_${lang} != '' THEN 1 ELSE 0 END) AS done FROM ${table} WHERE ${where}`
  ).first().catch(() => null);
  const a = await count("articles", "status = 'published' AND deleted_at IS NULL");
  const p = await count("projects", "publication_status = 'published' AND deleted_at IS NULL");
  const errors = (await db.prepare("SELECT kind, item_id, failed_at, error FROM translation_errors WHERE lang = ? ORDER BY failed_at DESC LIMIT 10").bind(lang).all()).results || [];
  const today = await db.prepare("SELECT value FROM scheduler_state WHERE key = ?").bind(dayKey(lang)).first().catch(() => null);
  return {
    lang,
    enabled: ENABLED[lang] || null,
    articlesTranslatedToday: String(today?.value || "").startsWith(kyivDate()) ? Number(String(today.value).split(":")[1]) || 0 : 0,
    articles: { total: a?.total || 0, translated: a?.done || 0 },
    projects: { total: p?.total || 0, translated: p?.done || 0 },
    errors
  };
}
