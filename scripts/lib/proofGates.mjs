// Перевірки з доказом (рішення Андрія Яніцького, 16.12.2026, 22:52: «переведемо все, що можна, в код»
// і «обов'язкову самоперевірку з доказом»). Блокують ПЕРШУ публікацію нових матеріалів; матеріали, що
// вже були в репозиторії 16.12.2026, звільнені (learning/proof-grandfathered.json).
//
// 1) selfCheck — самоперевірка за уроками з learning/LESSONS.md. У JSON новини:
//      "selfCheck": [
//        {"lesson": "fact-sources", "evidence": "«28 країн» — https://…; «з 2002 року» — https://…"},
//        {"lesson": "context", "evidence": "Пояснив «Міжнародний кримінальний суд (МКС) у Гаазі — …»"},
//        …]
//    Вимоги (перевіряє код, а не довіра):
//      • пункт "fact-sources" і щонайменше 5 уроків з поточної п'ятірки learning/top.json;
//      • кожен доказ ≥ 40 символів, не відписка, не повторює інший;
//      • кожен доказ містить цитату «…» (від 3 слів), яка ДОСЛІВНО є в тексті матеріалу (будь-якою мовою),
//        або посилання, яке є в тексті; у "fact-sources" — щонайменше 2 посилання з тексту (або всі, якщо їх менше).
// 2) Інфографіка й хронології — кожне зображення з «khronolohiia/infografika/chart/timeline/diagram»
//    у назві потребує docs/infographic-sources/<назва без -uk/-en…>.md, де кожен пункт списку має посилання.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const TEXT_FIELDS = ["title", "excerpt", "bodyMd", "titleEn", "excerptEn", "bodyMdEn", "titleCrh", "excerptCrh", "bodyMdCrh"];
// Порівнюємо без розмітки Markdown: [текст](адреса) → текст, без **, ==, __, лапки-апострофи єдині.
const plain = s => String(s || "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|==|__|`/g, "");
const norm = s => plain(s).replace(/[\u00a0\s]+/g, " ").replace(/[’ʼ']/g, "'").trim().toLowerCase();
const URL_RE = /https?:\/\/[^\s)\]»"<>]+/g;
const trimUrl = u => u.replace(/[.,;:!?]+$/, "");
const VAGUE = /^(так|ок|ok|перевірено|все добре|усе добре|зроблено|виконано|done|checked|без зауважень)[.!]?$/i;

export function loadTop(root = process.cwd()) {
  try { return JSON.parse(readFileSync(join(root, "learning", "top.json"), "utf8")).top || []; } catch { return []; }
}

export function isGrandfathered(file, root = process.cwd()) {
  try { return JSON.parse(readFileSync(join(root, "learning", "proof-grandfathered.json"), "utf8")).files.includes(file); } catch { return false; }
}

export function checkSelfCheck(a, top = []) {
  const errs = [];
  const items = Array.isArray(a.selfCheck) ? a.selfCheck : [];
  if (!items.length) return ["немає selfCheck — самоперевірки за уроками з learning/LESSONS.md (формат: scripts/lib/proofGates.mjs)"];
  const text = norm(TEXT_FIELDS.map(f => a[f]).join(" \n ") + " " + JSON.stringify(a.cover || {}) + " " + JSON.stringify(a.sources || ""));
  const textUrls = new Set((TEXT_FIELDS.map(f => a[f]).join(" ") + " " + (a.cover?.sourceUrl || "")).match(URL_RE)?.map(trimUrl) || []);
  const lessons = new Set(items.map(i => i.lesson));
  if (!lessons.has("fact-sources")) errs.push("selfCheck: немає пункту fact-sources (ключові факти → посилання з тексту)");
  const wanted = top.slice(0, 5);
  const missing = wanted.filter(id => !lessons.has(id));
  if (missing.length) errs.push(`selfCheck: немає уроків з поточної п'ятірки: ${missing.join(", ")}`);
  const seen = new Set();
  for (const it of items) {
    const ev = String(it.evidence || "").trim();
    const tag = `selfCheck[${it.lesson}]`;
    if (ev.length < 40 || VAGUE.test(ev)) { errs.push(`${tag}: доказ закороткий або відписка — назви, що саме перевірено, з цитатою чи посиланням`); continue; }
    if (seen.has(norm(ev))) { errs.push(`${tag}: доказ повторює інший пункт`); continue; }
    seen.add(norm(ev));
    const quotes = [...ev.matchAll(/«([^«»]+)»/g)].map(m => m[1]).filter(q => q.trim().split(/\s+/).length >= 3);
    const foundQuote = quotes.some(q => text.includes(norm(q)));
    const urls = (ev.match(URL_RE) || []).map(trimUrl);
    const foundUrls = urls.filter(u => textUrls.has(u));
    const badQuotes = quotes.filter(q => !text.includes(norm(q)));
    if (badQuotes.length) errs.push(`${tag}: цитати немає в тексті: «${badQuotes[0].slice(0, 80)}»`);
    const badUrls = urls.filter(u => !textUrls.has(u));
    if (badUrls.length) errs.push(`${tag}: посилання немає в тексті: ${badUrls[0]}`);
    if (it.lesson === "fact-sources") {
      const need = Math.min(2, textUrls.size);
      if (foundUrls.length < need) errs.push(`${tag}: потрібно щонайменше ${need} посилання з тексту, кожне біля факту, який воно підтверджує`);
    } else if (!foundQuote && !foundUrls.length) {
      errs.push(`${tag}: немає доказу — цитати «…» з тексту (від 3 слів) або посилання з тексту`);
    }
  }
  return errs;
}

const INFOGRAPHIC = /\/img\/news\/([a-z0-9-]*?(?:khronol|infograf|chart|timeline|diagram|grafik)[a-z0-9-]*?)(?:-(?:uk|en|crh|de|pl|fr))?\.(?:png|jpe?g|svg|webp)/gi;

export function checkInfographicSources(a, root = process.cwd()) {
  const hay = TEXT_FIELDS.map(f => a[f]).join(" ") + " " + JSON.stringify(a.cover || {});
  const bases = new Set([...hay.matchAll(INFOGRAPHIC)].map(m => m[1]));
  const errs = [];
  for (const base of bases) {
    const p = join(root, "docs", "infographic-sources", `${base}.md`);
    if (!existsSync(p)) { errs.push(`інфографіка ${base}: немає реєстру джерел docs/infographic-sources/${base}.md (кожен пункт → посилання; пункт без джерела не малюємо)`); continue; }
    const items = readFileSync(p, "utf8").split("\n").filter(l => /^\s*([-*]|\d+[.)]|\|)/.test(l) && !/^\s*\|[\s:|-]+\|?\s*$/.test(l) && !/^\s*\|\s*(Пункт|Рік|Дата|Item)/i.test(l));
    const noSrc = items.filter(l => !/https?:\/\//.test(l));
    if (!items.length) errs.push(`інфографіка ${base}: у реєстрі немає пунктів`);
    else if (noSrc.length) errs.push(`інфографіка ${base}: пункти без посилання в реєстрі: ${noSrc.slice(0, 2).map(l => l.trim().slice(0, 60)).join(" | ")}`);
  }
  return errs;
}

export function proofErrors(a, file, root = process.cwd()) {
  if (isGrandfathered(file, root)) return [];
  return [...checkSelfCheck(a, loadTop(root)), ...checkInfographicSources(a, root)];
}
