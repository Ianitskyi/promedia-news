// Пошук по опублікованому: новини й статті, проєкти, картки людей і брендів, сторінки проєктів мережі.
import { parseQuery, ftsExpression, foldWord, sameG, snippet, highlight } from "./searchText.js";
import { SEARCH_LANGS } from "./searchIndex.js";
import { PEOPLE, PEOPLE_SITE_URL } from "./people.js";
import { BRANDS, BRANDS_SITE_URL } from "./brands.js";
import { NETWORK_PAGES } from "./networkPages.js";
import { ATLAS_MEDIA, UNIVERSITIES } from "./networkCatalog.js";

export const PAGE_SIZE = 20;
export const SECTIONS = { news: "Новини", articles: "Статті", opportunities: "Можливості", press: "Пресреліз", blogs: "Блоги", projects: "" };
export const PERIODS = { week: 7, month: 31, year: 366 };

export function searchParams(url, pageLang) {
  const p = url.searchParams;
  const pick = (v, allowed) => (allowed.includes(v) ? v : "");
  const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "");
  return {
    q: (p.get("q") || "").replace(/\s+/g, " ").trim().slice(0, 120),
    lang: pick(p.get("lang"), SEARCH_LANGS) || pageLang || "uk",
    section: pick(p.get("section"), Object.keys(SECTIONS)),
    period: pick(p.get("period"), Object.keys(PERIODS)),
    from: day(p.get("from")), to: day(p.get("to")),
    page: Math.min(20, Math.max(1, parseInt(p.get("page") || "1", 10) || 1))
  };
}

async function find(db, params, expr, now) {
  const { lang, section, period, page } = params;
  const sfx = lang === "uk" ? "" : `_${lang}`;
  const since = period ? new Date(now.getTime() - PERIODS[period] * 864e5).toISOString() : params.from;
  const cond = [], binds = [expr];
  // bm25: збіг у заголовку важить найбільше, далі теги, лід і текст.
  const branch = (kind, table, live, extra = "") => `SELECT '${kind}' AS kind, a.slug, a.title${sfx} AS title, a.excerpt${sfx} AS excerpt, a.body_md${sfx} AS body, a.tags, a.published_at, f.score FROM f JOIN search_docs d ON d.id = f.id AND d.kind = '${kind}' JOIN ${table} a ON a.slug = d.slug AND ${live} AND COALESCE(a.title${sfx},'') != ''${extra}`;
  const parts = [];
  if (section !== "projects") {
    let extra = "";
    if (section) { extra = " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(a.tags) THEN a.tags ELSE '[]' END) t WHERE t.value = ?)"; binds.push(SECTIONS[section]); }
    parts.push(branch("article", "articles", "a.status = 'published' AND a.deleted_at IS NULL", extra));
  }
  if (!section || section === "projects") parts.push(branch("project", "projects", "a.publication_status = 'published' AND a.deleted_at IS NULL"));
  if (since) { cond.push("published_at >= ?"); binds.push(since); }
  if (params.to) { cond.push("published_at < date(?, '+1 day')"); binds.push(params.to); }
  binds.push(PAGE_SIZE + 1, (page - 1) * PAGE_SIZE);
  const sql = `WITH f AS MATERIALIZED (SELECT rowid AS id, bm25(search_fts, 10.0, 5.0, 4.0, 1.0, 0.0) AS score FROM search_fts WHERE search_fts MATCH ? ORDER BY score LIMIT 500)
    SELECT * FROM (${parts.join(" UNION ALL ")})${cond.length ? ` WHERE ${cond.join(" AND ")}` : ""} ORDER BY score, published_at DESC LIMIT ? OFFSET ?`;
  return (await db.prepare(sql).bind(...binds).all()).results || [];
}

// Картки «Люди» й «Бренди»: усі слова запиту мають бути в імені чи назві.
export function findProfiles(terms, lang, limit = 4) {
  if (!terms.length || terms.some(t => t.cjk)) return [];
  const prefix = lang === "uk" ? "" : lang === "crh" ? "/crh" : "/en";
  const scan = (list, base, kind) => {
    if (!base) return [];
    const out = [];
    for (const x of list) {
      if (x.tagOnly) continue;
      const words = [x.name?.uk, x.name?.en, ...(x.aliases || [])].join(" ").split(/[^\p{L}\p{N}'’ʼ]+/u).map(w => sameG(foldWord(w)));
      if (terms.every(t => words.some(w => t.text.length < 4 ? w === t.text : w.startsWith(t.stem)))) {
        const pick = o => (lang === "uk" ? o?.uk : o?.en) || o?.uk || "";
        out.push({ kind, name: pick(x.name), note: pick(x.role || x.type), url: `${base}${prefix}/${x.slug}/` });
        if (out.length >= limit) break;
      }
    }
    return out;
  };
  return [...scan(PEOPLE, PEOPLE_SITE_URL, "person"), ...scan(BRANDS, BRANDS_SITE_URL, "brand")].slice(0, limit);
}

// Сторінки проєктів мережі (Дані, Інструменти, Ігри, Атлас, «Прозоре Суспільне»…): список лежить у коді,
// до бази не звертаємось. Усі слова запиту мають бути в назві, ключових словах чи описі, і хоча б одне — у назві
// чи ключових словах, щоб загальні слова на кшталт «медіа» не тягли у видачу всі сторінки.
const splitWords = s => String(s || "").split(/[^\p{L}\p{N}'’ʼ]+/u).filter(Boolean).map(w => sameG(foldWord(w)));
let pageWords = null;
export function findPages(terms, lang, limit = 4) {
  if (!terms.length || terms.some(t => t.cjk)) return [];
  pageWords ||= NETWORK_PAGES.map(p => ({ head: splitWords([p.name.uk, p.name.en, p.words].join(" ")), tail: splitWords([p.note.uk, p.note.en].join(" ")) }));
  const hit = (t, words) => words.some(w => t.text.length < 4 ? w === t.text : w.startsWith(t.stem));
  const pick = o => o?.[lang] || (lang === "uk" ? "" : o?.en) || o?.uk || "";
  const found = [];
  NETWORK_PAGES.forEach((p, i) => {
    const w = pageWords[i], inHead = terms.filter(t => hit(t, w.head)).length;
    if (!inHead || !terms.every(t => hit(t, w.head) || hit(t, w.tail))) return;
    found.push({ score: inHead, i, item: { kind: "page", name: pick(p.name), note: pick(p.note), url: pick(p.url) } });
  });
  return found.sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit).map(f => f.item);
}

// Картки медіа з Атласу й сторінки університетів із Рейтингу журфаків. Шукаємо лише за назвою: усі слова запиту
// мають бути в ній. Показуємо щонайбільше три, найближчі до запиту, — щоб тисячі карток не заступали новини.
let catalogWords = null;
export function findCatalog(terms, lang, limit = 3) {
  if (!terms.length || terms.some(t => t.cjk)) return [];
  catalogWords ||= [
    ...UNIVERSITIES.map(u => ({ kind: "university", row: u, size: splitWords(u[0]).length, words: splitWords(`${u[0]} ${u[2] || ""}`) })),
    ...ATLAS_MEDIA.map(m => ({ kind: "media", row: m, size: splitWords(m[0]).length, words: splitWords(`${m[0]} ${m[2] || ""}`) }))
  ];
  const hit = (t, words) => words.some(w => t.text.length < 4 ? w === t.text : w.startsWith(t.stem));
  const en = lang !== "uk", lp = lang === "uk" ? "" : lang === "crh" ? "/crh" : "/en";
  const found = [];
  catalogWords.forEach((c, i) => {
    if (!terms.every(t => hit(t, c.words))) return;
    // Що більша частка назви збіглася із запитом, то вище картка; університети — перед медіа.
    const cover = Math.min(1, terms.length / (c.size || 1));
    const exact = terms.every(t => c.words.includes(t.text));
    found.push({ cover, exact, score: cover + (c.kind === "university" ? 1 : 0), i, c });
  });
  // Загальне слово («радіо», «новини», «Київ») збігається з десятками назв: тоді лишаємо тільки картку,
  // назва якої і є запитом, а не три випадкові.
  const shown = found.length > 5 ? found.filter(f => f.cover === 1 && f.exact) : found;
  return shown.sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit).map(({ c }) => {
    const name = ((en && c.row[2] && c.kind === "media" ? c.row[2] : c.row[0]) || "").slice(0, 90);
    return c.kind === "university"
      ? { kind: "university", name, note: en ? "Journalism schools ranking" : "Рейтинг журфаків", url: `https://ratings.promedia.report${lp}/university/${c.row[1]}/` }
      : { kind: "media", name, note: en ? "Media Atlas" : "Атлас медіа", url: `https://atlas.promedia.report${lp}/media/atlas-${c.row[1]}` };
  });
}

export async function search(db, params, now = new Date()) {
  const terms = parseQuery(params.q);
  const empty = { items: [], profiles: [], more: false, loose: false };
  if (!terms.length) return empty;
  let rows = await find(db, params, ftsExpression(terms, params.lang), now);
  let loose = false;
  // Усіх слів разом ніде немає — показуємо матеріали хоча б з одним із них і чесно про це кажемо.
  if (!rows.length && terms.length > 1 && params.page === 1) {
    rows = await find(db, params, ftsExpression(terms, params.lang, "OR"), now);
    loose = rows.length > 0;
  }
  const lp = params.lang === "uk" ? "" : `/${params.lang}`;
  const items = rows.slice(0, PAGE_SIZE).map(r => ({
    kind: r.kind,
    url: r.kind === "project" ? `https://projects.promedia.report${lp}/project/${r.slug}` : `https://news.promedia.report${lp}/article/${r.slug}`,
    title: highlight(r.title, terms), snippet: snippet(r.excerpt, r.body, terms), publishedAt: r.published_at
  }));
  const profiles = params.page === 1 && !params.section && !params.period && !params.from && !params.to ? [...findProfiles(terms, params.lang), ...findPages(terms, params.lang), ...findCatalog(terms, params.lang)] : [];
  return { items, profiles, more: !loose && rows.length > PAGE_SIZE, loose };
}
