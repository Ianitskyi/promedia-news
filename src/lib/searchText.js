// Текст для пошуку: однакова нормалізація для індексу й для запиту.
// Апострофи прибираємо («п'ять» = «пʼять» = «пять»), латинську діакритику згортаємо
// (ş → s, ł → l, ü → u), а в японській ставимо пробіл між ієрогліфами, бо слів пробілами там не ділять.

const APOSTROPHES = /['’‘ʼ`´ʹ]/g;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff々ー]/u;
const LATIN_EXTRA = { "ł": "l", "ı": "i", "ø": "o", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe" };

export function foldWord(word) {
  const lower = String(word).replace(/İ/g, "i").toLowerCase().replace(APOSTROPHES, "");
  if (!/[a-z\u00df-\u024f\u1e00-\u1eff]/.test(lower)) return lower.normalize("NFC");
  return lower.replace(/[łıøđßæœ]/g, c => LATIN_EXTRA[c]).normalize("NFD")
    .replace(/([a-z])[\u0300-\u036f]+/g, "$1").normalize("NFC");
}

// «г» і «ґ» для читача — те саме («Гонгадзе» = «Ґонґадзе»; рішення Андрія Яніцького, 01.01.2027).
// Індекс зберігає слова, як їх написано, а запит шукає обидва написання, тож архів не переіндексовуємо.
export const sameG = word => word.replace(/ґ/g, "г");
const MAX_G = 4; // 2⁴ = 16 варіантів; у довших словах перебираємо перші чотири «г»

function gVariants(word) {
  let out = [""], seen = 0;
  for (const ch of word) out = ch === "г" && seen++ < MAX_G ? out.flatMap(v => [v + "г", v + "ґ"]) : out.map(v => v + ch);
  return out;
}

export function normalizeText(text) {
  return foldWord(String(text || "").normalize("NFC"))
    .replace(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff々ー]/gu, " $& ")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Markdown → звичайний текст: без адрес, картинок, службових міток і HTML.
export function plainText(md) {
  return String(md || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[(?:youtube|video|audio|embed|iframe)\]\([^)]*\)/gi, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]{1,300}>/g, " ").replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "").replace(/[*_`|~]+/g, " ")
    .replace(/\s+/g, " ").replace(/ ([,.;:!?»)])/g, "$1").trim();
}

// Відмінкові закінчення відкидаємо, далі шукаємо за початком слова:
// «журналістці», «журналістка», «журналістами» → журналіст*.
const UK_ENDINGS = ["ського", "ському", "ськими", "ських", "ською", "ська", "ське", "ську", "ські", "ський", "ськім", "ами", "ями", "ові", "еві", "єві", "ого", "ому", "ими", "іми", "ою", "ею", "єю", "ах", "ях", "ам", "ям", "ів", "їв", "ом", "ем", "єм", "ий", "ій", "их", "іх", "им", "ім", "ої", "ії", "ію", "ія", "а", "я", "о", "е", "є", "у", "ю", "и", "і", "ї", "ь", "й"];
const SPECIAL = { "київ": "ки", "києва": "ки" };

export function stem(word) {
  if (/^\p{N}+$/u.test(word)) return word;
  if (/[а-яіїєґ]/.test(word)) {
    if (word.length < 5) return word;
    let out = word;
    for (const end of UK_ENDINGS) {
      if (word.endsWith(end) && word.length - end.length >= (end === "ів" ? 3 : 4)) { out = word.slice(0, -end.length); break; }
    }
    // журналістк-/журналістц-, редакц-: чергування к/ц/ч наприкінці основи
    if (out !== word && out.length >= 7 && /[бвгґджзклмнпрстфхцчшщ][кцч]$/.test(out)) out = out.slice(0, -1);
    return out;
  }
  if (word.length >= 8) return word.slice(0, -2);
  if (word.length >= 5) return word.replace(/(?:es|s|e|a|i|y|o|u)$/, "");
  return word;
}

const MAX_TERMS = 8;

// Запит читача → вираз FTS5. У виразі лишаються тільки літери й цифри, тож спецсимволи FTS5 не пройдуть.
export function parseQuery(query) {
  const raw = String(query || "").normalize("NFC").slice(0, 120);
  const terms = [];
  for (const word of foldWord(raw).split(/[^\p{L}\p{N}]+/u)) {
    if (!word) continue;
    if (CJK.test(word)) terms.push({ cjk: true, text: normalizeText(word) });
    else if (word.length > 1 || /\p{N}/u.test(word)) terms.push({ text: sameG(word), stem: sameG(stem(word)) });
    if (terms.length >= MAX_TERMS) break;
  }
  return terms;
}

function termExpr(t) {
  if (t.cjk) return `"${t.text}"`;
  if (SPECIAL[t.text] || /^києв/.test(t.text)) return '("київ"* OR "києв"*)';
  // Короткі слова (США, ШІ, 24) — лише точний збіг, інакше знайдеться будь-що.
  const short = t.text.length < 4;
  const all = gVariants(short ? t.text : t.stem).map(v => short ? `"${v}"` : `"${v}"*`);
  return all.length > 1 ? `(${all.join(" OR ")})` : all[0];
}

export function ftsExpression(terms, lang, join = "AND") {
  if (!terms.length) return "";
  return `meta : "lang${lang}" AND {title tags excerpt body} : (${terms.map(termExpr).join(` ${join} `)})`;
}

const matches = (word, terms) => {
  const w = sameG(foldWord(word));
  return terms.some(t => t.cjk ? false
    : (SPECIAL[t.text] || /^києв/.test(t.text)) ? /^ки[їє]в/.test(w)
    : t.text.length < 4 ? w === t.text : w.startsWith(t.stem));
};

// Розбиває текст на шматки { text, hit } — позначені слова сторінка обгортає в <mark>.
export function highlight(text, terms) {
  const out = [];
  const push = (t, hit) => { const last = out[out.length - 1]; if (last && last.hit === hit) last.text += t; else out.push({ text: t, hit }); };
  const cjk = terms.filter(t => t.cjk).map(t => t.text.replace(/ /g, ""));
  const source = String(text || "");
  const re = /[\p{L}\p{N}'’ʼ]+/gu;
  let at = 0, m;
  while ((m = re.exec(source))) {
    if (m.index > at) push(source.slice(at, m.index), false);
    at = m.index + m[0].length;
    const found = cjk.find(c => m[0].toLowerCase().includes(c));
    if (found) {
      const i = m[0].toLowerCase().indexOf(found);
      if (i) push(m[0].slice(0, i), false);
      push(m[0].slice(i, i + found.length), true);
      if (i + found.length < m[0].length) push(m[0].slice(i + found.length), false);
    } else push(m[0], matches(m[0], terms));
  }
  if (at < source.length) push(source.slice(at), false);
  return out;
}

// Лід, якщо збіг є в ньому; інакше — уривок тексту довкола першого збігу.
export function snippet(excerpt, body, terms, size = 220) {
  const lead = highlight(excerpt, terms);
  if (!body || lead.some(p => p.hit)) return lead;
  const text = plainText(body);
  const parts = highlight(text, terms);
  let pos = 0;
  for (const p of parts) { if (p.hit) break; pos += p.text.length; }
  if (pos >= text.length) return lead;
  let from = Math.max(0, pos - 80);
  if (from) from = text.indexOf(" ", from) + 1;
  let to = Math.min(text.length, from + size);
  if (to < text.length) to = Math.max(text.lastIndexOf(" ", to), pos + 1);
  return highlight((from ? "… " : "") + text.slice(from, to) + (to < text.length ? " …" : ""), terms);
}
