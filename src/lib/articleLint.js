// Лінтер правил редакції (handoff 61, рішення Андрія Яніцького 02.12.2026).
//
// Перевіряє JSON новини (content/articles/*.json) за правилами, які можна перевірити кодом.
// Помилка (level "error") блокує публікацію в scripts/publish-article-from-json.mjs;
// зауваження ("warning") лише показуємо.
//
// Хибне спрацювання знімається винятком з обґрунтуванням у JSON новини:
//   "lintExceptions": [{"rule": "wikipedia", "why": "Вікіпедія — тема новини"}]
// Виняток без "why" не діє. Винятки видно у звіті й на сторінці попереднього перегляду.
//
// Точність фактів, неупередженість, право на відповідь, якість заголовка кодом не перевірити —
// це незалежний рецензент-ШІ (standards/independent-review.md) і Андрій.
//
// Модуль спільний: Worker (сторінка перегляду) і Node (scripts/lint-article.mjs, publish-articles).

import { isOpportunity, resolveDeadline, titleHasDeadline, expectedTitleSuffix } from "./opportunities.js";
import { hasTagTranslation } from "./render.js";
import { PEOPLE } from "../data/people-index.js";
import { BRANDS } from "../data/brands-index.js";
import { BLOG_TAG, blogFor } from "../data/blogs.js";
import { AUTO_RULES } from "../data/auto-rules.js";

export const LEAD_MAX_WORDS = 30;

// Правила, які lintExceptions не вимикає.
export const NON_EXEMPTABLE = new Set(["cover-missing"]);

export const RULES = {
  "excerpt": "Немає ліду для картки (excerpt)",
  "lead-length": `Лід (перший абзац bodyMd) довший за ${LEAD_MAX_WORDS} слів`,
  "highlight": "Під маркером ==…== — щонайменше одна фраза, у довгих текстах приблизно одна на 500 слів",
  "tech-notes": "Немає технічних приміток після роздільника ---",
  "photo-caption": "Після --- немає підпису фото з «Фото:» чи «Зображення:»",
  "ai-note": "Після --- немає примітки про автоматичну генерацію тексту",
  "cover-missing": "Новина без обкладинки: новини без фото не публікуємо, спершу Андрій Яніцький погоджує обкладинку з підписом (рішення від 25.11.2026; виняток через lintExceptions неможливий)",
  "cover-licence": "Обкладинка без адреси першоджерела й ліцензії (або позначки «власне фото/зображення ProMedia»)",
  "tag-translation": "Тег без перекладу англійською чи кримськотатарською (TAG_LABELS_EN / TAG_LABELS_CRH)",
  "wikipedia": "Посилання на wikipedia.org як джерело",
  "banned-source": "Посилання на джерело з чорного списку редакції (hvylya.net — рішення Андрія Яніцького, 03.12.2026; glavcom.ua, strana.ua / strana.today / strana.news — рішення 07.12.2026; 112.ua — рішення 15.12.2026)",
  "crimean-tatar-hyphen": "«кримсько-татарськ…» через дефіс — правильно «кримськотатарськ…»",
  "initials": "Ініціали замість імені («А. Прізвище») — пишіть ім'я та прізвище повністю",
  "title-colon": "Двокрапка в заголовку новини (виняток — «…: дедлайн 1 січня» у можливостях)",
  "opportunity-deadline": "Можливість (тег «Можливості») без поля \"deadline\" — потрібна дата: \"2027-01-01\" або \"2027-01-01T18:00\"",
  "opportunity-title": "Заголовок можливості має закінчуватися на «: дедлайн <день> <місяць>» з датою з поля \"deadline\" (рішення Андрія Яніцького, 12.12.2026)",
  "latin-in-quotes": "Латинська назва в лапках «…» — в українському тексті латинські назви пишемо без лапок (Immediacy, or The Style of Too Late Capitalism, The Guardian)",
  "law-enforcement-russia": "«правоохоронці/правоохоронні» поруч із Росією — так російські силові структури не називаємо",
  "broken-link": "Зламане посилання: адреса в дужках не починається з https:// (зайвий символ, напр. «]($https://…)»), тож на сайті лишаються квадратні дужки",
  "crh-glossary": "Кримськотатарська версія не за глосарієм: «mediya» (не «media»), «Ukrayina» (не «Ukraina»), «ProMedia İCT» (не «ProMedia CT») — рішення Андрія Яніцького, 08.12.2026",
  "lang-link": "Посилання на сайти мережі ProMedia в англійській чи кримськотатарській версії має вести на ту саму мову (/en/, /crh/) — рішення Андрія Яніцького, 08.12.2026",
  "bare-url": "Гола адреса в дужках «(https://…)» у тексті — замініть на назву з посиланням, напр. «[IFJ](https://…)» (рішення Андрія Яніцького, 08.12.2026)",
  "cover-source": "cover.sourceUrl веде на загальну сторінку (facebook.com/story.php, головна сайту), а не на конкретний допис чи сторінку фото (рішення Андрія Яніцького, 08.12.2026)",
  "cover-alt": "Немає опису обкладинки (alt) усіма трьома мовами: cover.alt, cover.altEn, cover.altCrh — опишіть, що видно на фото (рішення Андрія Яніцького, 22.12.2026)",
  "expired-promo": "Посилання чи банер «Читайте також» на анонс або можливість, дедлайн чи дата якої вже минули — не просуваємо (рішення Андрія Яніцького, 16.12.2026)",
  "evergreen-promo": "«Читайте також» веде на коротку новину — краще ставити довгий, постійно актуальний текст (статтю, пояснення, гайд) (рішення Андрія Яніцького, 16.12.2026)",
  "person-dossier": "Тег з ім'ям людини без досьє на people.promedia.report — створіть people/data/<slug>.json (з nameEvidence) і додайте новину в people/article-people.json (рішення Андрія Яніцького, 13.12.2026)",
  "brand-tag": "У тексті згадано організацію чи медіа з досьє на brands.promedia.report, але немає тегу з назвою бренду — без тегу блок «Бренди в матеріалі» під новиною не з'являється (рішення Андрія Яніцького, 16.12.2026, новина про AAM/LMC)",
  "usd-equivalent": "Сума в гривнях в іноземній версії без еквівалента в доларах США: «304 billion hryvnias (about $6.8 billion)», курс НБУ на день публікації (рішення Андрія Яніцького, 29.12.2026)",
  "blog": "Допис у блозі: тег «Блоги» і запис у src/data/blogs.js мають бути разом, а велике фото (cardStyle \"hero\") для блогів не ставимо",
  "hero": "Новина стає головною (cardStyle \"hero\") без явного рішення (\"heroDecision\")"
};
// Правила, яких система навчилася сама (src/data/auto-rules.js, 16.12.2026).
for (const r of AUTO_RULES) if (!RULES[r.id]) RULES[r.id] = r.message;

// Текст у «…» і "…" замінюємо пробілами (позиції зберігаються) — там можуть бути назви й цитати.
const blankQuoted = t => t.replace(/«[^«»\n]*»|"[^"\n]*"|“[^”\n]*”/g, m => " ".repeat(m.length));
const stripLinks = t => String(t || "").replace(/\]\([^)]*\)/g, m => " ".repeat(m.length)).replace(/https?:\/\/\S+/g, m => " ".repeat(m.length));

// Повертає перший збіг правила в новині: {field, index, match, text} або null.
export function autoRuleMatch(rule, a) {
  const re = new RegExp(rule.pattern, rule.flags || "");
  for (const field of rule.fields || []) {
    const text = stripLinks(a[field]);
    const hay = rule.skipQuoted ? blankQuoted(text) : text;
    const m = re.exec(hay);
    if (m) return { field, index: m.index, match: m[0], text };
  }
  return null;
}

const OWN_COVER = /^власне (фото|зображення) promedia$/i;

function isArticle(a) {
  return (a.tags || []).includes("Статті");
}

function paragraphs(md) {
  return String(md || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
}

function words(text) {
  return String(text || "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_=#>`]/g, " ")
    .split(/\s+/)
    .filter(w => /[\p{L}\p{N}]/u.test(w));
}

// Основний текст (до ---) і технічні примітки (після останнього роздільника).
function splitNotes(md) {
  const lines = String(md || "").split("\n");
  let idx = -1;
  lines.forEach((l, i) => { if (/^(-{3,}|\*{3,})$/.test(l.trim())) idx = i; });
  if (idx < 0) return { main: String(md || ""), notes: null };
  return { main: lines.slice(0, idx).join("\n"), notes: lines.slice(idx + 1).join("\n") };
}

function snippet(text, index, length) {
  const from = Math.max(0, index - 30);
  const to = Math.min(text.length, index + length + 30);
  return (from > 0 ? "…" : "") + text.slice(from, to).replace(/\s+/g, " ").trim() + (to < text.length ? "…" : "");
}

// Теги-імена людей (рішення Андрія Яніцького, 13.12.2026, випадок Івана Магуряка): якщо тег схожий на
// «Ім'я Прізвище», а ім'я є серед імен у досьє, тег має збігатися з досьє (tag, name.uk або alias).
// Для новин до 13.12.2026 — лише зауваження, щоб не блокувати оновлення старих матеріалів.
export const PERSON_DOSSIER_SINCE = "2026-12-13";
const PERSON_TAG = /^[А-ЯІЇЄҐ][а-яіїєґ'’-]+(?: [А-ЯІЇЄҐ][а-яіїєґ'’-]+){1,2}$/u;
const KNOWN_PEOPLE = new Set();
const GIVEN_NAMES = new Set(["Іван", "Олександр", "Олександра", "Андрій", "Ольга", "Наталія", "Марія", "Михайло", "Сергій", "Юлія"]);
for (const p of PEOPLE) {
  for (const n of [p.tag, p.name?.uk, ...(p.aliases || [])]) if (n) KNOWN_PEOPLE.add(n);
  const first = String(p.name?.uk || "").split(" ")[0];
  if (first) GIVEN_NAMES.add(first);
}
export function personTagsWithoutDossier(tags) {
  return (tags || []).filter(t => PERSON_TAG.test(t) && GIVEN_NAMES.has(t.split(" ")[0]) && !KNOWN_PEOPLE.has(t));
}

// Досьє брендів (рішення Андрія Яніцького, 16.12.2026, новина про AAM/LMC): блок «Бренди в матеріалі»
// підтягується лише за тегом (brand.tag / aliases), а не за згадкою в тексті. Якщо назва бренду є в тексті,
// а тегу немає — помилка для новин з 16.12.2026, для старіших лише зауваження.
export const BRAND_TAG_SINCE = "2026-12-16";
const escapeRe = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BRAND_NAMES = [];
for (const b of BRANDS || []) {
  const names = new Set([b.tag, b.name?.uk, b.name?.en, ...(b.aliases || [])].filter(Boolean).map(n => String(n).replace(/[«»"]/g, "").trim()));
  const keys = new Set([b.tag, ...(b.aliases || [])].filter(Boolean).map(n => String(n).replace(/[«»"]/g, "").trim().toLowerCase()));
  for (const n of names) {
    // Короткі назви (до 3 знаків) і назви з одного звичайного слова не шукаємо: забагато хибних збігів.
    if (n.length < 4) continue;
    BRAND_NAMES.push({ slug: b.slug, tag: b.tag, keys, re: new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(n)}(?=$|[^\\p{L}\\p{N}])`, "u") });
  }
}
// Повертає {lead: [...], body: [...]}: бренди без тегу, згадані в заголовку чи ліді, і решта.
// ProMedia (власна організація) не перевіряємо.
export function brandsWithoutTag(a) {
  const tagKeys = new Set((a.tags || []).map(t => String(t).replace(/[«»"]/g, "").trim().toLowerCase()));
  const main = stripLinks(String(a.bodyMd || "").split(/\n---\n/)[0]);
  const paras = main.split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !/^(#|!\[)/.test(p));
  const head = String(a.title || "") + "\n" + (paras[0] || "");
  const lead = new Map(), body = new Map();
  for (const b of BRAND_NAMES) {
    if (b.slug === "promedia" || lead.has(b.slug)) continue;
    if ([...b.keys].some(k => tagKeys.has(k))) continue;
    if (b.re.test(head)) { lead.set(b.slug, b.tag); body.delete(b.slug); }
    else if (!body.has(b.slug) && b.re.test(main)) body.set(b.slug, b.tag);
  }
  return { lead: [...lead.values()], body: [...body.values()] };
}

// Опис обкладинки трьома мовами (рішення Андрія Яніцького, 22.12.2026): лише зауваження, публікацію не блокує.
export const COVER_ALT_SINCE = "2026-12-22";

// Гривні в англійській версії — обов'язково з доларами (рішення Андрія Яніцького, 29.12.2026). Дивимося абзац за абзацом:
// якщо сума повторюється в тому самому абзаці, досить одного еквівалента. Для матеріалів, що виходять від 30.12.2026:
// дивимося на день виходу (publishAt за Києвом), а не лише на дату в назві файлу — інакше текст, підготовлений
// раніше, проходив без доларів (новина про лабораторії RoboLab, 29.12.2026).
export const USD_EQUIVALENT_SINCE = "2026-12-30";
const UAH_AMOUNT = /(?:UAH|₴)\s?\d[\d.,]*|\d[\d.,]*(?:[\s-](?:thousand|million|billion|trillion))?[\s-](?:hryvnias?|hryvnyas?|UAH)\b/i;
// Сума в гривнях у заголовку будь-якою іноземною мовою (EN, DE, PL, FR, JA).
const UAH_WORD = /hryv(?:nia|nya|en)|hrywn|hrywien|griwn|フリ[ブヴ]ニャ|グリ[ブヴ]ナ|\bUAH\b|₴/i;
export function hryvniaInTitle(title) {
  const t = String(title || "");
  return /\d/.test(t) && UAH_WORD.test(t) ? t : "";
}
export function releaseDay(a, file = "") {
  const fromFile = (String(file).split("/").pop().match(/^\d{4}-\d{2}-\d{2}/) || [""])[0];
  const at = a?.publishAt ? new Date(a.publishAt) : null;
  const fromPlan = at && !isNaN(at) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(at) : "";
  return fromPlan > fromFile ? fromPlan : fromFile;
}
export function hryvniaWithoutUsd(text) {
  const main = String(text || "").split(/\n---\n/)[0].replace(/\]\([^)]*\)/g, "]");
  for (const p of main.split(/\n\s*\n/)) {
    const m = p.match(UAH_AMOUNT);
    if (m && !/\$\s?\d/.test(p)) return m[0];
  }
  return "";
}

export function lintArticle(a, { file = "", linkedArticles = null, now = null } = {}) {
  const issues = [];
  const add = (rule, level, fragment = "", detail = "") =>
    issues.push({ rule, level, message: RULES[rule] + (detail ? ` (${detail})` : ""), fragment });
  const body = String(a.bodyMd || "");
  const { main, notes } = splitNotes(body);
  const caption = typeof a.cover?.caption === "object" ? String(a.cover.caption?.uk || "") : String(a.cover?.caption || "");

  // Лід і excerpt.
  if (!String(a.excerpt || "").trim()) add("excerpt", "error");
  const firstPara = paragraphs(main).find(p => !/^(#|!\[|\[(youtube|video|audio)\])/i.test(p)) || "";
  const leadWords = words(firstPara).length;
  if (leadWords > LEAD_MAX_WORDS) add("lead-length", "error", firstPara.slice(0, 120) + (firstPara.length > 120 ? "…" : ""), `${leadWords} слів`);

  // Зламані посилання в усіх мовних версіях: [текст](адреса), де адреса не https://, /…, mailto: чи службова.
  for (const key of ["bodyMd", "bodyMdEn", "bodyMdCrh", "bodyMdDe", "bodyMdPl", "bodyMdFr", "bodyMdJa"]) {
    const text = String(a[key] || "");
    for (const m of text.matchAll(/\]\(([^)\s]*)\)/g)) {
      if (/^(https?:\/\/|\/|mailto:|⟦)/.test(m[1])) continue;
      add("broken-link", "error", snippet(text, m.index, 60), key);
      break;
    }
  }

  // Фраза під ==…==: щонайменше одна, у довгих текстах — приблизно одна на 500 слів
  // (рішення Андрія Яніцького, 06.12.2026; раніше — рівно одна).
  const highlights = main.match(/==[^=\n][^\n]*?==/g) || [];
  const bodyWords = main.split(/\s+/).filter(Boolean).length;
  const maxHighlights = Math.max(1, Math.ceil(bodyWords / 500));
  if (highlights.length < 1 || highlights.length > maxHighlights) add("highlight", "error", highlights.slice(0, 3).join(" | "), `знайдено ${highlights.length}, допустимо 1–${maxHighlights} на ${bodyWords} слів`);

  // Технічні примітки після ---.
  if (notes == null) add("tech-notes", "error");
  else {
    if (!/(Фото|Зображення)\s*:/u.test(notes) && !/(Фото|Зображення)\s*:/u.test(caption)) add("photo-caption", "error");
    if (!/(згенеровано автоматично|за допомогою штучного інтелекту|підготовлено за допомогою ШІ|підготував ШІ)/iu.test(notes)) add("ai-note", "error");
  }

  // Авторські блоги (src/data/blogs.js).
  const isBlog = (a.tags || []).includes(BLOG_TAG);
  if (isBlog !== Boolean(blogFor(a.slug))) add("blog", "error", a.slug, isBlog ? "допису немає в реєстрі src/data/blogs.js" : "немає тегу «Блоги»");
  else if (isBlog && a.cardStyle === "hero") add("blog", "error", a.slug, "приберіть cardStyle \"hero\"");

  // Обкладинка: першоджерело й ліцензія.
  const c = a.cover || {};
  // Новини без фото не публікуємо (рішення Андрія Яніцького, 25.11.2026; 16.12.2026 новину про MDIF
  // випустили без обкладинки через виняток photo-caption). Це правило не можна вимкнути lintExceptions.
  if (!c.url && !c.remoteUrl && !c.commonsFile) add("cover-missing", "error");
  if (c.url || c.remoteUrl) {
    const licence = String(c.licence || "").trim();
    if (!OWN_COVER.test(licence) && !(licence && /^https?:\/\//.test(String(c.sourceUrl || "")))) {
      add("cover-licence", "error", c.url || c.remoteUrl);
    }
  } else if (!c.commonsFile && Object.keys(c).length) {
    add("cover-licence", "error", "обкладинка без файлу");
  }
  // commonsFile: автора й ліцензію скрипт публікації бере з API Вікісховища й відхиляє невільні файли.

  // Переклад тегів.
  for (const tag of a.tags || []) {
    const missing = ["en", "crh"].filter(lang => !hasTagTranslation(tag, lang));
    if (missing.length) add("tag-translation", "error", tag, missing.join(", ").toUpperCase());
  }

  // Досьє людей з тегів.
  const articleDate = String(a.publishAt || "").slice(0, 10) || (String(file).match(/^\d{4}-\d{2}-\d{2}/) || [""])[0];
  for (const tag of personTagsWithoutDossier(a.tags)) {
    add("person-dossier", articleDate && articleDate < PERSON_DOSSIER_SINCE ? "warning" : "error", tag);
  }

  // Заборонене.
  const allBodies = ["bodyMd", "bodyMdEn", "bodyMdCrh", "bodyMdDe", "bodyMdPl", "bodyMdFr", "bodyMdJa"].map(k => String(a[k] || "")).join("\n");
  const wiki = allBodies.match(/https?:\/\/[^\s)]*wikipedia\.org[^\s)]*/i);
  if (wiki) add("wikipedia", "error", wiki[0]);
  const banned = allBodies.match(/https?:\/\/[^\s)]*(?:hvylya\.net|glavcom\.ua|strana\.(?:ua|today|news)|(?<![\w.-])112\.ua\b)[^\s)]*/i);
  if (banned) add("banned-source", "error", banned[0]);

  const ukText = [a.title, a.excerpt, body, caption].map(s => String(s || "")).join("\n");
  const hyphen = ukText.match(/кримсько-татарськ\p{L}*/iu);
  if (hyphen) add("crimean-tatar-hyphen", "error", hyphen[0]);

  const initialsRe = /(^|[\s(«"„“])([А-ЯІЇЄҐ]\.\s?(?:[А-ЯІЇЄҐ]\.\s?)?[А-ЯІЇЄҐ][а-яіїєґ'ʼ’-]{2,})/gu;
  let im;
  while ((im = initialsRe.exec(ukText))) {
    add("initials", "error", snippet(ukText, im.index, im[0].length));
    break;
  }

  // Латинські назви в українському тексті — без лапок (правило Андрія Яніцького, 02.12.2026).
  for (const qm of ukText.matchAll(/«([^«»\n]+)»/gu)) {
    if (/\p{Script=Latin}/u.test(qm[1]) && !/\p{Script=Cyrillic}/u.test(qm[1])) {
      add("latin-in-quotes", "error", qm[0]);
      break;
    }
  }

  // Можливості (тренінги, конкурси, премії, стипендії, гранти — рішення Андрія Яніцького, 12.12.2026):
  // поле "deadline" і заголовок «…: дедлайн 1 січня». Двокрапка перед «дедлайн» дозволена.
  const opportunity = isOpportunity(a.tags);
  let titleForColon = String(a.title || "");
  if (opportunity) {
    const r = a.deadline ? resolveDeadline(a.deadline) : { error: "немає" };
    if (r.error) add("opportunity-deadline", "error", String(a.deadline || ""), r.error);
    else if (!titleHasDeadline(a.title, r.at)) add("opportunity-title", "error", a.title, `очікується «…: ${expectedTitleSuffix(r.at)}»`);
    titleForColon = titleForColon.replace(/: (дедлайн \d{1,2} \p{L}+( \d{4}( року)?)?|без дедлайну)$/u, "");
  }
  if (!isArticle(a) && /:/.test(titleForColon)) add("title-colon", "error", a.title);

  // «правоохорон*» в одному реченні з «Росі*».
  for (const sentence of ukText.split(/(?<=[.!?…])\s+|\n+/)) {
    if (/правоохорон/iu.test(sentence) && /росі/iu.test(sentence)) {
      add("law-enforcement-russia", "error", sentence.length > 200 ? sentence.slice(0, 200) + "…" : sentence);
      break;
    }
  }

  if (!isArticle(a) && a.cardStyle === "hero" && !String(a.heroDecision || "").trim()) add("hero", "error");

  // Правила за вечірньою перевіркою 08.12.2026 (рішення Андрія Яніцького).
  const stripUrls = t => String(t || "").replace(/\]\([^)]*\)/g, "]").replace(/https?:\/\/\S+/g, "");
  // Кримськотатарський глосарій: mediya, Ukrayina, ProMedia İCT (власні назви з великої «Media» не чіпаємо).
  const crhText = ["titleCrh", "excerptCrh", "bodyMdCrh"].map(k => stripUrls(a[k])).join("\n")
    + "\n" + stripUrls(typeof c.caption === "object" ? c.caption?.crh : "");
  // Пропускаємо слова в лапках «…» і частини власних назв (попереднє слово з великої літери чи цифри:
  // Detektor media, Lviv media forum, 1+1 media).
  const crhNoQuotes = crhText.replace(/«[^«»\n]*»/g, m => " ".repeat(m.length));
  for (const m of crhNoQuotes.matchAll(/(?<![\p{L}\p{N}_./-])media(?!n)\p{L}*|(?<![\p{L}])Ukraina\p{L}*|ProMedia CT\b/gu)) {
    if (/^media/.test(m[0])) {
      const prev = crhNoQuotes.slice(0, m.index).match(/(\S+)\s+$/);
      if (prev) prev[1] = prev[1].replace(/^[\[(*]+/, "");
      if (prev && /^[\p{Lu}\p{N}+]/u.test(prev[1]) && !/[.!?:;]$/.test(prev[1])) continue;
    }
    add("crh-glossary", "error", snippet(crhText, m.index, m[0].length));
    break;
  }
  // Посилання на сайти мережі — тією самою мовою.
  for (const [key, lang] of [["bodyMdEn", "en"], ["bodyMdCrh", "crh"]]) {
    const text = String(a[key] || "");
    const re = /https:\/\/(?:people|news)\.promedia\.report\/(?!(?:en|crh|uk|de|pl|fr)\/)(?!img\/)[^)\s]+/;
    const m = text.match(re);
    if (m && !/news\.promedia\.report\/?$/.test(m[0])) { add("lang-link", "error", m[0], key); }
  }
  // Гола адреса в дужках поза markdown-посиланням.
  for (const key of ["bodyMd", "bodyMdEn", "bodyMdCrh"]) {
    const text = String(a[key] || "");
    const m = text.match(/(^|[^\]])\((https?:\/\/[^)\s]+)\)/m);
    if (m) { add("bare-url", "error", m[2], key); break; }
  }
  // Першоджерело обкладинки — конкретна сторінка.
  if (c.sourceUrl) {
    try {
      const u = new URL(String(c.sourceUrl));
      const generic = (/(^|\.)facebook\.com$/.test(u.hostname) && /^\/(story\.php|permalink\.php)?$/.test(u.pathname) && !u.search)
        || ((u.pathname === "/" || u.pathname === "") && !u.search);
      if (generic) add("cover-source", "warning", c.sourceUrl);
    } catch { /* некоректну адресу ловить cover-licence */ }
  }

  // Опис обкладинки українською, англійською і кримськотатарською.
  if ((c.url || c.remoteUrl || c.commonsFile) && !(articleDate && articleDate < COVER_ALT_SINCE)) {
    const noAlt = ["alt", "altEn", "altCrh"].filter(k => !String(c[k] || "").trim());
    if (noAlt.length) add("cover-alt", "warning", "", `бракує: ${noAlt.map(k => "cover." + k).join(", ")}`);
  }

  // Гривні в англійській версії — з доларами.
  if (releaseDay(a, file) >= USD_EQUIVALENT_SINCE) {
    const uah = hryvniaWithoutUsd(a.bodyMdEn);
    if (uah) add("usd-equivalent", "error", uah, "bodyMdEn");
    // У заголовку — одразу долари, без гривень.
    for (const key of ["titleEn", "titleDe", "titlePl", "titleFr", "titleJa"]) {
      const inTitle = hryvniaInTitle(a[key]);
      if (inTitle) add("usd-equivalent", "error", inTitle, `${key}: у заголовку сума одразу в доларах, без гривень`);
    }
  }

  // Правила, яких система навчилася сама.
  for (const r of AUTO_RULES) {
    const m = autoRuleMatch(r, a);
    if (m) add(r.id, r.level === "error" ? "error" : "warning", snippet(m.text, m.index, m.match.length), m.field);
  }

  // Що просуваємо посиланнями (рішення Андрія Яніцького, 16.12.2026): не анонси й можливості з минулим
  // дедлайном; у «Читайте також» — краще довгі, постійно актуальні тексти. Працює, коли викликач передав
  // linkedArticles (slug → {deadline, tags}) — scripts/lint-article.mjs читає їх з content/articles.
  if (linkedArticles) {
    const refTime = now ? new Date(now) : (a.publishAt && !isNaN(new Date(a.publishAt)) ? new Date(Math.max(Date.now(), new Date(a.publishAt).getTime())) : new Date());
    const seen = new Set();
    for (const field of ["bodyMd", "bodyMdEn", "bodyMdCrh"]) {
      const body = String(a[field] || "");
      const re = /\[([^\]]*)\]\(https?:\/\/news\.promedia\.report\/(?:[a-z]{2,3}\/)?article\/([a-z0-9-]+)[^)]*\)/gi;
      let m;
      while ((m = re.exec(body))) {
        const slug = m[2];
        const target = linkedArticles.get ? linkedArticles.get(slug) : linkedArticles[slug];
        if (!target || slug === a.slug) continue;
        const lineStart = body.lastIndexOf("\n", m.index) + 1;
        const isBanner = /^\[(Читайте також|Read also|Okuñız da|Lesen Sie auch|Czytaj także|À lire aussi):/i.test(body.slice(lineStart, m.index + 1)) || /^(Читайте також|Read also|Okuñız da|Lesen Sie auch|Czytaj także|À lire aussi):/i.test(m[1]);
        const key = `${slug}:${isBanner}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const dl = target.deadline ? resolveDeadline(target.deadline) : null;
        const expired = dl && dl.at && !dl.rolling && new Date(dl.at).getTime() <= refTime.getTime();
        if (expired) add("expired-promo", isBanner ? "error" : "warning", m[0].slice(0, 120), `дедлайн ${target.deadline} минув`);
        else if (isBanner && !(target.tags || []).includes("Статті")) add("evergreen-promo", "warning", m[0].slice(0, 120));
      }
    }
  }

  // Теги досьє брендів: бренд у заголовку чи ліді без тегу — помилка (для новин з 16.12.2026),
  // бренд деінде в тексті — зауваження (джерела на кшталт Reuters не обов'язково тегувати).
  const untagged = brandsWithoutTag(a);
  const isNew = String(file || a.publishAt || "").slice(0, 10) >= BRAND_TAG_SINCE;
  if (untagged.lead.length) add("brand-tag", isNew ? "error" : "warning", untagged.lead.join(", "), `у заголовку чи ліді; додайте тег(и): ${untagged.lead.join(", ")}`);
  if (untagged.body.length) add("brand-tag", "warning", untagged.body.join(", "), `у тексті; додайте тег, якщо бренд — герой новини, а не лише джерело: ${untagged.body.join(", ")}`);

  // Винятки з обґрунтуванням.
  const exceptions = Array.isArray(a.lintExceptions) ? a.lintExceptions : [];
  const valid = new Map();
  for (const ex of exceptions) {
    const rule = String(ex?.rule || "");
    // Без обкладинки виняток для підпису фото теж не діє (16.12.2026, новина про MDIF).
    const noCover = !a.cover?.url && !a.cover?.remoteUrl && !a.cover?.commonsFile;
    if (NON_EXEMPTABLE.has(rule) || (rule === "photo-caption" && noCover)) { issues.push({ rule: "lint-exception", level: "warning", message: `Правило «${rule}» не можна вимкнути винятком`, fragment: "" }); continue; }
    const why = String(ex?.why || "").trim();
    if (!RULES[rule]) issues.push({ rule: "lint-exception", level: "warning", message: `Невідоме правило у lintExceptions: «${rule}»`, fragment: "" });
    else if (!why) issues.push({ rule: "lint-exception", level: "warning", message: `Виняток «${rule}» без обґрунтування (why) не діє`, fragment: "" });
    else valid.set(rule, why);
  }
  const excepted = [];
  const kept = [];
  for (const issue of issues) {
    if (valid.has(issue.rule)) excepted.push({ ...issue, why: valid.get(issue.rule) });
    else kept.push(issue);
  }
  const exceptedRules = [...new Set(excepted.map(e => e.rule))].map(rule => ({ rule, why: valid.get(rule) }));
  return {
    file,
    slug: a.slug,
    ok: !kept.some(i => i.level === "error"),
    issues: kept,
    excepted: exceptedRules
  };
}

export function formatLintReport(report) {
  const lines = [];
  const errors = report.issues.filter(i => i.level === "error");
  const warnings = report.issues.filter(i => i.level === "warning");
  lines.push(`${report.ok ? "✓" : "✗"} ${report.slug || report.file}: помилок ${errors.length}, зауважень ${warnings.length}, винятків ${report.excepted.length}`);
  for (const i of errors) lines.push(`  ✗ [${i.rule}] ${i.message}${i.fragment ? ` — «${i.fragment}»` : ""}`);
  for (const i of warnings) lines.push(`  ! [${i.rule}] ${i.message}${i.fragment ? ` — «${i.fragment}»` : ""}`);
  for (const e of report.excepted) lines.push(`  ~ виняток [${e.rule}]: ${e.why}`);
  return lines.join("\n");
}
