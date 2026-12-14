// Тексти першоджерел для фактчеку (scripts/editorial-review.mjs).
// Рішення Андрія Яніцького, 12.12.2026 («варіант 2»): рецензент звіряє факти з текстами джерел,
// які редакція передає разом із чернеткою, а платний вебпошук лишається лише для перевірки поза ними.
import { readFileSync } from "node:fs";
import { htmlToText } from "../../src/lib/htmlText.js";
export { htmlToText };

const PER_SOURCE = 12_000, TOTAL_SOURCES = 130_000;

// Адреси через кому; кома всередині адреси (…/85454,Zabojstwo…) не розриває її — ділимо лише перед http.
export function splitSources(s) {
  return String(s || "").split(/,(?=\s*https?:\/\/)/).map(x => x.trim()).filter(Boolean);
}
// Чесний підпис бота: сайти, які не пускають ботів, не обходимо — їхній текст Claude передає через --source-texts.
const BROWSER_UA = "ProMediaNewsBot/1.0 (+https://promedia.report)";


async function fetchSourceText(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": BROWSER_UA, "Accept-Language": "uk,en;q=0.8" } });
    if (!r.ok) return { url, error: `HTTP ${r.status}` };
    const type = r.headers.get("content-type") || "";
    if (!/html|text\/plain/i.test(type)) return { url, error: `тип ${type.split(";")[0]} — передайте текст через --source-texts` };
    const text = htmlToText(await r.text());
    return text.length < 300 ? { url, error: "сторінка не віддала тексту" } : { url, text };
  } catch (e) { return { url, error: e.name === "TimeoutError" ? "таймаут" : e.message }; }
}

// files: тексти, збережені вручну (перший рядок може бути «URL: …»); sources: адреси, які завантажуємо самі.
export async function sourceTextsSection({ sources = [], files = [], fetchPages = true } = {}) {
  const items = [];
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    const m = t.match(/^URL:\s*(\S+)\s*\n/);
    items.push({ url: m ? m[1] : f, text: m ? t.slice(m[0].length) : t, manual: true });
  }
  const given = new Set(items.map(i => i.url));
  if (fetchPages) for (const u of sources) if (!given.has(u)) items.push(await fetchSourceText(u));
  if (!items.length) return "";
  let total = 0;
  const parts = items.map((it, n) => {
    if (it.error) {
      console.error(`Джерело не завантажено (${it.error}): ${it.url}`);
      return `### Джерело ${n + 1}: ${it.url}\n(текст не отримано: ${it.error}; за потреби перевір вебпошуком)`;
    }
    let t = it.text.slice(0, PER_SOURCE);
    if (total + t.length > TOTAL_SOURCES) t = t.slice(0, Math.max(0, TOTAL_SOURCES - total));
    if (t.length < 300) {
      console.error(`Джерело не вмістилося в ліміт запиту: ${it.url}`);
      return `### Джерело ${n + 1}: ${it.url}\n(текст не отримано: не вмістився в ліміт запиту; за потреби перевір вебпошуком)`;
    }
    total += t.length;
    console.error(`Джерело додано (${t.length} знаків${it.manual ? ", з файлу" : ""}): ${it.url}`);
    return `### Джерело ${n + 1}: ${it.url}\n\n${t}${t.length < it.text.length ? "\n[…текст скорочено]" : ""}`;
  });
  return ["", "", "<!-- SOURCE-TEXTS -->",
    "## ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ (не частина статті; стиль і правила до них не застосовуй)", "",
    parts.join("\n\n")].join("\n");
}
