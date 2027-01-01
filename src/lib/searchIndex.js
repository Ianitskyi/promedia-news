// Індекс пошуку по сайту (01.01.2027). Раз на 15 хвилин воркер бере невелику порцію змінених
// опублікованих матеріалів; увесь архів за один раз не обходимо (ліміти D1).
// Чернетки й заплановане сюди не потрапляють, а сам пошук (searchQuery.js) ще раз
// звіряє статус у базі, тож щойно зняте з публікації зникає з видачі одразу.
import { normalizeText, plainText } from "./searchText.js";

export const SEARCH_LANGS = ["uk", "en", "crh", "de", "pl", "fr", "ja"];
export const BATCH = 30;
const AI_LANGS = ["de", "pl", "fr", "ja"];

const SOURCES = [
  { kind: "article", table: "articles", live: "a.status = 'published' AND a.deleted_at IS NULL", body: ["body_md"] },
  { kind: "project", table: "projects", live: "a.publication_status = 'published' AND a.deleted_at IS NULL", body: ["body_md", "work_md", "results_md"] }
];

const SIG = `COALESCE(a.updated_at,'') || ${AI_LANGS.map(l => `'|' || COALESCE(a.${l}_translated_at,'')`).join(" || ")}`;
const col = (name, lang) => lang === "uk" ? name : `${name}_${lang}`;

function parseTags(value) {
  try { const t = JSON.parse(value || "[]"); return Array.isArray(t) ? t.join(" ") : ""; } catch { return ""; }
}

async function removeDocs(db, ids) {
  if (!ids.length) return;
  await db.batch(ids.flatMap(id => [
    db.prepare("DELETE FROM search_fts WHERE rowid = ?").bind(id),
    db.prepare("DELETE FROM search_docs WHERE id = ?").bind(id)
  ]));
}

export async function indexRow(db, kind, bodyFields, row) {
  const old = (await db.prepare("SELECT id FROM search_docs WHERE kind = ? AND slug = ?").bind(kind, row.slug).all()).results || [];
  await removeDocs(db, old.map(r => r.id));
  for (const lang of SEARCH_LANGS) {
    const title = row[col("title", lang)];
    // «uk» пишемо завжди: за ним видно, що матеріал уже опрацьовано.
    if (!title && lang !== "uk") continue;
    const doc = await db.prepare("INSERT INTO search_docs (kind, slug, lang, sig) VALUES (?, ?, ?, ?) RETURNING id").bind(kind, row.slug, lang, row.sig).first();
    await db.prepare("INSERT INTO search_fts (rowid, title, tags, excerpt, body, meta) VALUES (?, ?, ?, ?, ?, ?)").bind(
      doc.id, normalizeText(title), lang === "uk" ? normalizeText(parseTags(row.tags)) : "",
      normalizeText(row[col("excerpt", lang)]),
      normalizeText(bodyFields.map(f => plainText(row[col(f, lang)])).join(" ")), `lang${lang}`
    ).run();
  }
}

export async function updateSearchIndex(db, limit = BATCH) {
  let indexed = 0, removed = 0;
  for (const s of SOURCES) {
    const gone = (await db.prepare(`SELECT d.id FROM search_docs d LEFT JOIN ${s.table} a ON a.slug = d.slug AND ${s.live} WHERE d.kind = ? AND a.slug IS NULL LIMIT 200`).bind(s.kind).all()).results || [];
    await removeDocs(db, gone.map(r => r.id));
    removed += gone.length;
    if (indexed >= limit) continue;
    // Спершу найновіше: свіжі новини мають знаходитися, поки архів ще наповнюється.
    const due = (await db.prepare(`SELECT a.*, ${SIG} AS sig FROM ${s.table} a LEFT JOIN search_docs d ON d.kind = ? AND d.slug = a.slug AND d.lang = 'uk' WHERE ${s.live} AND (d.id IS NULL OR d.sig != ${SIG}) ORDER BY a.published_at DESC LIMIT ?`).bind(s.kind, limit - indexed).all()).results || [];
    for (const row of due) { await indexRow(db, s.kind, s.body, row); indexed++; }
  }
  return { indexed, removed };
}
