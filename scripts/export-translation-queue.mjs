// Черга на переклад: опубліковані новини, яким бракує перекладу мовою LANG (або переклад застарів).
// Пише translation-queue/<lang>.json — його бере сесія Claude, перекладає і кладе результат
// у content/translations/<lang>/<slug>.json (див. scripts/apply-translations.mjs).
import {mkdirSync, writeFileSync} from 'node:fs';
import {d1, needsSql, checkLang} from './translation-common.mjs';

const lang = checkLang(process.argv[2] || 'pl');
const limit = Math.max(1, Math.min(30, Number(process.argv[3] || 8)));
const where = `a.status = 'published' AND a.deleted_at IS NULL AND ${needsSql(lang)}`;
const [{pending}] = d1(`SELECT COUNT(*) AS pending FROM articles a WHERE ${where}`);
const [{total}] = d1(`SELECT COUNT(*) AS total FROM articles a WHERE a.status = 'published' AND a.deleted_at IS NULL`);
const rows = d1(`SELECT a.slug, COALESCE(a.updated_at, a.published_at) AS source_updated_at, a.published_at,
  a.title, a.excerpt, a.body_md, a.title_en, a.excerpt_en, a.body_md_en, a.cover_crop_data
  FROM articles a WHERE ${where} ORDER BY a.published_at DESC LIMIT ${limit}`);
const items = rows.map(r => {
  let caption = null;
  try { caption = JSON.parse(r.cover_crop_data || '{}')?.caption || null; } catch {}
  return {slug: r.slug, sourceUpdatedAt: r.source_updated_at, publishedAt: r.published_at,
    uk: {title: r.title, excerpt: r.excerpt, bodyMd: r.body_md, coverCaption: caption?.uk || ''},
    en: {title: r.title_en, excerpt: r.excerpt_en, bodyMd: r.body_md_en, coverCaption: caption?.en || ''}};
});
mkdirSync('translation-queue', {recursive: true});
writeFileSync(`translation-queue/${lang}.json`, JSON.stringify({lang, total, pending, items}, null, 2));
console.log(`${lang}: ${pending} of ${total} published articles need translation; exported ${items.length}.`);
for (const i of items) console.log(`  ${i.publishedAt}  ${i.slug}`);
