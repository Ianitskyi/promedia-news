// Головна новина (card_style = 'hero', велике фото на першому екрані) — лише одна серед
// опублікованих (правило Андрія Яніцького, 28.11.2026). Коли головною стає інша, попередня
// повертається у звичайну картку ('auto'). «Важлива» (is_important, помаранчевий заголовок) —
// окрема позначка, її це не стосується: важливих може бути багато.

export const RESET_OTHER_LEADS_BY_ID_SQL =
  "UPDATE articles SET card_style = 'auto' WHERE card_style = 'hero' AND status = 'published' AND id <> ?";

export const RESET_OTHER_LEADS_BY_SLUG_SQL =
  "UPDATE articles SET card_style = 'auto' WHERE card_style = 'hero' AND status = 'published' AND slug <> ?";

// Після того як стаття стала (чи лишилась) опублікованою головною — зняти позначку з інших.
export async function keepSingleLead(db, { id, slug }) {
  const where = id != null ? "id = ?" : "slug = ?";
  const key = id != null ? id : slug;
  const row = await db.prepare(`SELECT card_style, status FROM articles WHERE ${where} AND deleted_at IS NULL`).bind(key).first();
  if (!row || row.card_style !== "hero" || row.status !== "published") return false;
  await db.prepare(id != null ? RESET_OTHER_LEADS_BY_ID_SQL : RESET_OTHER_LEADS_BY_SLUG_SQL).bind(key).run();
  return true;
}

// Значення card_style, яке записує правка вже опублікованого матеріалу з JSON
// (scripts/publish-article-from-json.mjs). Позначку «головна», поставлену в адмінці,
// правка з файлу не знімає: у JSON агенти пишуть "cardStyle": "auto" лише для того, щоб
// стаття не стала головною під час першої публікації (19.12.2026 так злетіла головна,
// яку Софія Дубік поставила в адмінці інтерв'ю «Кордон.Медіа»; рішення Андрія Яніцького).
// Зняти позначку з файлу можна лише явно: "dropLead" з тим самим значенням, що й "revision".
// Матеріал, який ще чекає виходу (не published), бере "hero" з файлу без "raiseToTop" (26.12.2026).
export function editCardStyleSql({ cardStyle, revision, raiseToTop, dropLead } = {}) {
  if (cardStyle === "hero") return revision && raiseToTop === revision ? "'hero'" : "CASE WHEN status <> 'published' THEN 'hero' ELSE card_style END";
  if (cardStyle === "text") return "'text'";
  if (dropLead && dropLead === revision) return "'auto'";
  if (cardStyle === "auto") return "CASE WHEN card_style = 'hero' THEN 'hero' ELSE 'auto' END";
  return "card_style";
}

// Велике фото для запланованого матеріалу, якому "cardStyle": "hero" дописали у файл без нової
// "revision" (26.12.2026: «Шість теплих фільмів» через це вийшли без великого фото). Діє лише до
// виходу й один раз на матеріал, тож пізніший вибір в адмінці не перезаписується.
export function scheduledHeroSql(slug) {
  const s = `'${String(slug).replace(/'/g, "''")}'`;
  const marker = `'scheduled_hero:${String(slug).replace(/'/g, "''")}'`;
  const waiting = `EXISTS (SELECT 1 FROM articles a JOIN scheduled_publications p ON p.slug = a.slug
    WHERE a.slug = ${s} AND a.status = 'draft' AND a.deleted_at IS NULL AND p.done = 0)`;
  return `UPDATE articles SET card_style = 'hero' WHERE slug = ${s} AND ${waiting}
    AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${marker});
  INSERT OR IGNORE INTO editorial_data_fixes (name) SELECT ${marker} WHERE ${waiting};`;
}
