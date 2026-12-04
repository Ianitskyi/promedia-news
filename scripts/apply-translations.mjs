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
import {normalizePolish, normalizeFrench, CYRILLIC_RE, translationProblems} from '../src/lib/translateLang.js';
import {normalizeGerman} from '../src/lib/translateDe.js';

const NORMALIZE = {pl: normalizePolish, fr: normalizeFrench, de: normalizeGerman};
const ROOT = process.argv[2] || 'content/translations';
// Локалізовані зображення (діаграми) мають той самий шлях із суфіксом мови: …-uk.png → …-de.png.
// Для перевірки «links lost» такі шляхи вважаються тим самим посиланням.
const sameImage = u => u.replace(/-(uk|en|crh|de|pl|fr)\.(png|jpe?g|webp)$/i, '-uk.$2');
const urlsOf = md => new Set([...String(md || '').matchAll(/\]\(([^)\s]+)/g)].map(m => sameImage(m[1])));

export function validate(t, source) {
  const errors = [];
  if (!t.title?.trim()) errors.push('empty title');
  if (!t.bodyMd?.trim()) errors.push('empty bodyMd');
  for (const [k, v] of Object.entries({title: t.title, excerpt: t.excerpt, coverCaption: t.coverCaption}))
    if (CYRILLIC_RE.test(v || '')) errors.push(`Cyrillic in ${k}`);
  // Локалізовані діаграми (…-de.png замість …-uk.png) — те саме посилання.
  const normImgs = md => String(md || '').replace(/(\]\([^)\s]*?)-(uk|en|crh|de|pl|fr)\.(png|jpe?g|webp)(?=[)\s])/gi, '$1-uk.$3');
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

function main() {
  if (process.env.RESET) { reset(process.env.RESET); return; }
  let applied = 0, skipped = 0;
  const failures = [];
  for (const lang of LANGS) {
    const dir = join(ROOT, lang);
    if (!existsSync(dir)) continue;
    const norm = NORMALIZE[lang];
    for (const f of readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
      const t = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      if (t.lang && checkLang(t.lang) !== lang) { failures.push(`${f}: lang ${t.lang} in folder ${lang}`); continue; }
      const [row] = d1(`SELECT id, slug, body_md, cover_crop_data, COALESCE(updated_at, published_at) AS src,
        title_${lang} AS cur_title, excerpt_${lang} AS cur_excerpt, ${lang}_translated_at AS tr_at
        FROM articles WHERE slug = ${q(t.slug)} AND deleted_at IS NULL`);
      if (!row) { console.log(`::warning::${t.slug}: article not found, skipped.`); skipped++; continue; }
      if (t.sourceUpdatedAt && Date.parse(row.src) > Date.parse(t.sourceUpdatedAt)) {
        console.log(`::warning::${t.slug} (${lang}): the original was edited after this translation (${row.src}); skipped — translate again.`);
        skipped++; continue;
      }
      const fresh = row.cur_title && row.tr_at && Date.parse(row.tr_at) >= Date.parse(row.src)
        && !CYRILLIC_RE.test(row.cur_title) && !CYRILLIC_RE.test(row.cur_excerpt || '');
      if (fresh) { console.log(`${t.slug} (${lang}): already translated, skipped.`); skipped++; continue; }
      const tr = {title: norm(t.title), excerpt: norm(t.excerpt || ''), bodyMd: norm(t.bodyMd), coverCaption: t.coverCaption ? norm(t.coverCaption) : ''};
      const errors = validate(tr, row);
      if (errors.length) { failures.push(`${t.slug} (${lang}): ${errors.join('; ')}`); continue; }
      let meta = {};
      try { meta = JSON.parse(row.cover_crop_data || '{}') || {}; } catch {}
      const sets = [[`title_${lang}`, tr.title], [`excerpt_${lang}`, tr.excerpt || null], [`body_md_${lang}`, tr.bodyMd]];
      if (tr.coverCaption && meta.caption?.uk) {
        meta.caption = {...meta.caption, [lang]: tr.coverCaption};
        sets.push(['cover_crop_data', JSON.stringify(meta)]);
      }
      // Кожна колонка — окремим UPDATE (ліміт розміру одного запиту D1); дата перекладу — останньою.
      const sql = [...sets.map(([c, v]) => `UPDATE articles SET ${c} = ${q(v)} WHERE id = ${row.id};`),
        `UPDATE articles SET ${lang}_translated_at = ${q(new Date().toISOString())} WHERE id = ${row.id};`,
        `DELETE FROM translation_errors WHERE kind = 'article' AND item_id = ${row.id} AND lang = ${q(lang)};`].join('\n');
      const file = join(mkdtempSync(join(tmpdir(), 'tr-')), 'tr.sql');
      writeFileSync(file, sql);
      d1(file, true);
      console.log(`${t.slug} (${lang}): translation saved.`);
      applied++;
    }
  }
  console.log(`Applied ${applied}, skipped ${skipped}, failed ${failures.length}.`);
  for (const e of failures) console.log(`::error::${e}`);
  if (failures.length) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
