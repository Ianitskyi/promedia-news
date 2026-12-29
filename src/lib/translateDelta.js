// Переклад лише змінених абзаців (рішення Андрія Яніцького, 17.12.2026: «Переклад лише змінених абзаців погоджую»).
//
// Коли оригінал новини правлять після перекладу, DE/PL/FR раніше перекладалися наново повністю.
// Тепер після кожного перекладу зберігаємо знімок українського тексту, з якого перекладали (translation_sources).
// При наступній правці порівнюємо абзаци старого й нового оригіналу: незмінені абзаци беремо з наявного
// перекладу, а перекладаємо лише змінені й нові. Заголовок і лід (короткі) перекладаються щоразу.
//
// Повний переклад, як раніше, — якщо знімка немає (перший переклад або переклад до 17.12.2026), якщо кількість
// абзаців у знімку й наявному перекладі не збігається (не можемо зіставити), якщо змінилося більше половини
// абзаців або якщо модель повернула іншу кількість абзаців, ніж їй дали.

export const SOURCES_TABLE_SQL =
  "CREATE TABLE IF NOT EXISTS translation_sources (kind TEXT NOT NULL, item_id INTEGER NOT NULL, lang TEXT NOT NULL, title TEXT, excerpt TEXT, body_md TEXT, saved_at TEXT NOT NULL, PRIMARY KEY (kind, item_id, lang))";

// Більше цієї частки змінених абзаців — дешевше й надійніше перекласти все.
export const MAX_CHANGED_SHARE = 0.5;

export function splitParagraphs(md) {
  const text = String(md || "").replace(/\r\n/g, "\n").trim();
  return text ? text.split(/\n{2,}/) : [];
}

const norm = (p) => String(p || "").replace(/[ \t]+$/gm, "").trim();

// Найдовша спільна підпослідовність абзаців: пари [i у старому, j у новому] для незмінених абзаців.
function lcsPairs(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

// План: { mode: "full", reason } або { mode: "delta", newParas, keep, changed }.
// keep[j] — готовий переклад абзацу j нового оригіналу або null (перекласти); changed — індекси null.
export function planDelta({ oldSource, newSource, oldTranslation }) {
  const oldParas = splitParagraphs(oldSource);
  const newParas = splitParagraphs(newSource);
  const trParas = splitParagraphs(oldTranslation);
  if (!oldParas.length || !trParas.length) return { mode: "full", reason: "no snapshot or no previous translation" };
  if (!newParas.length) return { mode: "full", reason: "empty source body" };
  if (oldParas.length !== trParas.length) return { mode: "full", reason: "paragraph count of snapshot and translation differ" };
  const keep = new Array(newParas.length).fill(null);
  for (const [i, j] of lcsPairs(oldParas.map(norm), newParas.map(norm))) keep[j] = trParas[i];
  const changed = keep.map((v, j) => (v === null ? j : -1)).filter((j) => j >= 0);
  if (changed.length / newParas.length > MAX_CHANGED_SHARE) return { mode: "full", reason: "more than half of paragraphs changed" };
  return { mode: "delta", newParas, keep, changed };
}

// Збирає повний перекладений текст: збережені абзаци + щойно перекладені (у порядку changed).
export function mergeDelta(plan, translatedParas) {
  if (translatedParas.length !== plan.changed.length) return null;
  const out = plan.keep.slice();
  plan.changed.forEach((j, k) => { out[j] = translatedParas[k]; });
  return out.join("\n\n");
}

export async function getSnapshot(db, kind, itemId, lang) {
  await db.prepare(SOURCES_TABLE_SQL).run();
  return db.prepare("SELECT title, excerpt, body_md FROM translation_sources WHERE kind = ? AND item_id = ? AND lang = ?")
    .bind(kind, itemId, lang).first().catch(() => null);
}

export async function saveSnapshot(db, kind, row, lang) {
  await db.prepare(SOURCES_TABLE_SQL).run();
  await db.prepare(
    "INSERT INTO translation_sources (kind, item_id, lang, title, excerpt, body_md, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(kind, item_id, lang) DO UPDATE SET title = excluded.title, excerpt = excluded.excerpt, body_md = excluded.body_md, saved_at = excluded.saved_at"
  ).bind(kind, row.id, lang, row.title || "", row.excerpt || "", row.body_md || "", new Date().toISOString()).run();
}

// В англійській версії поруч із сумами є долари «(about $…)», а в наявному перекладі доларів немає зовсім.
export function missesDollars(row, lang) {
  if (!/\(about \$\s?\d/i.test(String(row.body_md_en || ""))) return false;
  return !/\$|dollar|dolar|ドル/i.test(String(row[`body_md_${lang}`] || ""));
}

// Переклад новини з урахуванням змінених абзаців.
// fullFn(sourceRow) — звичайний переклад мови (повертає { title_<lang>, excerpt_<lang>, body_md_<lang>, … }).
// Повертає { out, mode, changed } — out у тому самому форматі, що й fullFn.
export async function translateArticleDelta(db, lang, row, fullFn) {
  const bodyCol = `body_md_${lang}`;
  const snap = await getSnapshot(db, "article", row.id, lang);
  // Долари додали лише в англійську версію (український текст той самий): перекладаємо наново, інакше
  // DE/PL/FR/JA лишилися б із самими гривнями (рішення Андрія Яніцького, 29.12.2026).
  if (row[bodyCol] && missesDollars(row, lang)) return { out: await fullFn(row), mode: "full", reason: "US dollar equivalents added to the English version" };
  const plan = planDelta({ oldSource: snap?.body_md, newSource: row.body_md, oldTranslation: row[bodyCol] });
  if (plan.mode === "full") return { out: await fullFn(row), mode: "full", reason: plan.reason };
  const sameHead = norm(snap.title) === norm(row.title) && norm(snap.excerpt) === norm(row.excerpt);
  if (!plan.changed.length && sameHead && row[`title_${lang}`]) {
    // Текст не змінився (правили щось інше — теги, фото, дату): переклад лишається, API не викликаємо.
    return {
      out: { [`title_${lang}`]: row[`title_${lang}`], [`excerpt_${lang}`]: row[`excerpt_${lang}`] || "", [bodyCol]: row[bodyCol] },
      mode: "unchanged", changed: []
    };
  }
  const partial = { ...row, body_md: plan.changed.map((j) => plan.newParas[j]).join("\n\n") };
  const tr = await fullFn(partial);
  const merged = plan.changed.length ? mergeDelta(plan, splitParagraphs(tr[bodyCol])) : plan.keep.join("\n\n");
  if (merged === null) return { out: await fullFn(row), mode: "full", reason: "model returned a different paragraph count" };
  return { out: { ...tr, [bodyCol]: merged }, mode: "delta", changed: plan.changed };
}
