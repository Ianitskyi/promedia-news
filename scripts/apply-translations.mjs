// Записує в D1 переклади, зроблені сесіями Claude: content/translations/<lang>/<slug>.json
//   { "slug", "lang", "sourceUpdatedAt", "title", "excerpt", "bodyMd", "coverCaption" }
// Чіпає лише колонки цієї мови (title_<lang>, excerpt_<lang>, body_md_<lang>, підпис до обкладинки,
// <lang>_translated_at). Український оригінал і updated_at не змінюються.
// Пропускає файл, якщо оригінал відредагували після sourceUpdatedAt (переклад застарів)
// або якщо свіжий переклад уже є. Падає, якщо переклад порушує правила (кирилиця, втрачені посилання).
import {readdirSync, readFileSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {d1, q, checkLang, LANGS} from './translation-common.mjs';
import {SOURCES_TABLE_SQL} from '../src/lib/translateDelta.js';
import {normalizePolish, normalizeFrench, normalizeJapanese, CYRILLIC_RE, translationProblems} from '../src/lib/translateLang.js';
import {normalizeGerman} from '../src/lib/translateDe.js';

const NORMALIZE = {pl: normalizePolish, fr: normalizeFrench, ja: normalizeJapanese, de: normalizeGerman};
const ROOT = process.argv[2] || 'content/translations';
// Локалізовані зображення (діаграми) мають той самий шлях із суфіксом мови: …-uk.png → …-de.png.
// Для перевірки «links lost» такі шляхи вважаються тим самим посиланням.
const sameImage = u => u.replace(/-(uk|en|crh|de|pl|fr|ja)\.(png|jpe?g|webp)$/i, '-uk.$2');
const urlsOf = md => new Set([...String(md || '').matchAll(/\]\(([^)\s]+)/g)].map(m => sameImage(m[1])));

export function validate(t, source) {
  const errors = [];
  if (!t.title?.trim()) errors.push('empty title');
  if (!t.bodyMd?.trim()) errors.push('empty bodyMd');
  for (const [k, v] of Object.entries({title: t.title, excerpt: t.excerpt, coverCaption: t.coverCaption}))
    if (CYRILLIC_RE.test(v || '')) errors.push(`Cyrillic in ${k}`);
  // Локалізовані діаграми (…-de.png замість …-uk.png) — те саме посилання.
  const normImgs = md => String(md || '').replace(/(\]\([^)\s]*?)-(uk|en|crh|de|pl|fr|ja)\.(png|jpe?g|webp)(?=[)\s])/gi, '$1-uk.$3');
  errors.push(...translationProblems(normImgs(source.body_md), normImgs(t.bodyMd)));
  return errors;
}

// Скидання перекладу на повторний: RESET="pl:slug,fr:slug" — ставить <lang>_translated_at = NULL
// (текст лишається на сайті, доки новий переклад його не замінить).
function reset(spec) {
  for (const item of spec.split(',').map(x => x.trim()).filter(Boolean)) {
    const [lang, slug] = item.split(':');
    checkLang(lang);
    d1(`UPDATE articles SET ${lang}_translated_at = NULL WHERE slug = ${q(slug)}`);
    console.log(`${slug} (${lang}): queued for re-translation.`);
  }
}

// Стан перекладів одним запитом на кожні CHUNK новин. Раніше був окремий запит на кожен файл, і з ростом
// архіву запуск (≈500 файлів — 18 хвилин) впирався в обмеження часу workflow у 20 хвилин.
const CHUNK = 100;
function fetchState(run, lang, slugs) {
  const state = new Map();
  for (let i = 0; i < slugs.length; i += CHUNK) {
    const rows = run(`SELECT slug, COALESCE(updated_at, published_at) AS src,
      title_${lang} AS cur_title, excerpt_${lang} AS cur_excerpt, ${lang}_translated_at AS tr_at
      FROM articles WHERE deleted_at IS NULL AND slug IN (${slugs.slice(i, i + CHUNK).map(q).join(',')})`);
    for (const row of rows) state.set(row.slug, row);
  }
  return state;
}

export function main(run = d1, root = ROOT) {
  if (process.env.RESET) { reset(process.env.RESET); return; }
  let skipped = 0;
  const applied = [], failures = [];
  for (const lang of LANGS) {
    const dir = join(root, lang);
    if (!existsSync(dir)) continue;
    const norm = NORMALIZE[lang];
    const files = [];
    for (const f of readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
      const t = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      if (t.lang && checkLang(t.lang) !== lang) { failures.push(`${f}: lang ${t.lang} in folder ${lang}`); continue; }
      files.push(t);
    }
    const state = fetchState(run, lang, files.map(t => t.slug));
    for (const t of files) {
      const row = state.get(t.slug);
      if (!row) { console.log(`::warning::${t.slug}: article not found, skipped.`); skipped++; continue; }
      if (t.sourceUpdatedAt && Date.parse(row.src) > Date.parse(t.sourceUpdatedAt)) {
        console.log(`::warning::${t.slug} (${lang}): the original was edited after this translation (${row.src}); skipped — translate again.`);
        skipped++; continue;
      }
      const fresh = row.cur_title && row.tr_at && Date.parse(row.tr_at) >= Date.parse(row.src)
        && !CYRILLIC_RE.test(row.cur_title) && !CYRILLIC_RE.test(row.cur_excerpt || '');
      if (fresh) { console.log(`${t.slug} (${lang}): already translated, skipped.`); skipped++; continue; }
      // Повний оригінал потрібен лише для тих, що справді записуємо.
      const [full] = run(`SELECT id, title, excerpt, body_md, cover_crop_data FROM articles WHERE slug = ${q(t.slug)} AND deleted_at IS NULL`);
      if (!full) { console.log(`::warning::${t.slug}: article not found, skipped.`); skipped++; continue; }
      const tr = {title: norm(t.title), excerpt: norm(t.excerpt || ''), bodyMd: norm(t.bodyMd), coverCaption: t.coverCaption ? norm(t.coverCaption) : ''};
      const errors = validate(tr, full);
      if (errors.length) { failures.push(`${t.slug} (${lang}): ${errors.join('; ')}`); continue; }
      let meta = {};
      try { meta = JSON.parse(full.cover_crop_data || '{}') || {}; } catch {}
      const sets = [[`title_${lang}`, tr.title], [`excerpt_${lang}`, tr.excerpt || null], [`body_md_${lang}`, tr.bodyMd]];
      if (tr.coverCaption && meta.caption?.uk) {
        meta.caption = {...meta.caption, [lang]: tr.coverCaption};
        sets.push(['cover_crop_data', JSON.stringify(meta)]);
      }
      // Кожна колонка — окремим UPDATE (ліміт розміру одного запиту D1); дата перекладу — останньою.
      const sql = [...sets.map(([c, v]) => `UPDATE articles SET ${c} = ${q(v)} WHERE id = ${full.id};`),
        `UPDATE articles SET ${lang}_translated_at = ${q(new Date().toISOString())} WHERE id = ${full.id};`,
        `DELETE FROM translation_errors WHERE kind = 'article' AND item_id = ${full.id} AND lang = ${q(lang)};`,
        // Знімок оригіналу, з якого перекладено: наступна правка перекладається лише в змінених абзацах.
        `${SOURCES_TABLE_SQL};`,
        `INSERT INTO translation_sources (kind, item_id, lang, title, excerpt, body_md, saved_at) VALUES ('article', ${full.id}, ${q(lang)}, ${q(full.title || '')}, ${q(full.excerpt || '')}, ${q(full.body_md || '')}, ${q(new Date().toISOString())}) ON CONFLICT(kind, item_id, lang) DO UPDATE SET title = excluded.title, excerpt = excluded.excerpt, body_md = excluded.body_md, saved_at = excluded.saved_at;`].join('\n');
      const file = join(mkdtempSync(join(tmpdir(), 'tr-')), 'tr.sql');
      writeFileSync(file, sql);
      run(file, true);
      console.log(`${t.slug} (${lang}): translation saved.`);
      applied.push(`/${lang}/article/${t.slug}`);
    }
  }
  console.log(`Applied ${applied.length}, skipped ${skipped}, failed ${failures.length}.`);
  // Наступний крок workflow перевіряє, що відкриваються саме щойно записані сторінки.
  if (process.env.APPLIED_LIST) writeFileSync(process.env.APPLIED_LIST, applied.map(p => `${p}\n`).join(''));
  for (const e of failures) console.log(`::error::${e}`);
  if (failures.length) process.exitCode = 1;
  return {applied, skipped, failures};
}

if (import.meta.url === `file://${process.argv[1]}`) main();
