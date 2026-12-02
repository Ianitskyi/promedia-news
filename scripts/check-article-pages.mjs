// Перевірка опублікованих сторінок новин (правило Андрія Яніцького, 28.11.2026):
// мало того, що сторінка відкривається — на ній має бути картка «Люди в матеріалі»
// для кожної людини з досьє, яка є в тегах (або стоїть у тексті напівжирним).
//
// Використання:
//   node scripts/check-article-pages.mjs <slug> [<slug> …]   — конкретні новини
//   node scripts/check-article-pages.mjs                      — новини з content/articles за останні 3 дні
// Код виходу 1, якщо якась сторінка не відкривається або бракує картки досьє.
// Медіа з Атласу, згадане в тексті в «лапках» без картки, дає попередження (див. нижче).
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {addPersonTags} from '../src/lib/personTags.js';

const SITE = process.env.NEWS_SITE_URL || 'https://news.promedia.report';
const ARTICLES = 'content/articles';
const people = readdirSync('people/data').filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(readFileSync(join('people/data', f), 'utf8')));
const key = t => String(t || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('uk-UA');

const files = readdirSync(ARTICLES).filter(f => f.endsWith('.json'));
const bySlug = new Map(files.map(f => {
  const a = JSON.parse(readFileSync(join(ARTICLES, f), 'utf8'));
  return [a.slug, {file: f, a}];
}));

// Досьє медіа (29.11.2026): якщо в тексті в «лапках» згадано медіа з Атласу, а карток медіа під новиною
// немає — попередження (::warning::, не помилка: однакові назви бувають у різних медіа, вирішує редактор).
// Якщо ж relatedMediaIds задано, а блоку карток на сторінці немає — це помилка.
const LEGAL = /ТОВАРИСТВО|ОСОБА|ПІДПРИЄМ|КОМУНАЛЬН|ДЕРЖАВН|АКЦІОНЕР|КОРПОРАЦ|ОБ'ЄДНАННЯ|ОРГАНІЗАЦ|"/i;
const brands = new Map();
for (const b of JSON.parse(readFileSync('public/data/atlas-brands.json', 'utf8'))) {
  if (!b?.name || b.status === 'rejected' || LEGAL.test(b.name) || b.name.length < 4) continue;
  const k = key(b.name);
  if (!brands.has(k)) brands.set(k, {name: b.name, ids: []});
  brands.get(k).ids.push(b.id);
}
let relatedFile = {};
try { relatedFile = JSON.parse(readFileSync('content/related-media.json', 'utf8')); } catch {}
const ENDINGS = ['ами', 'ові', 'ою', 'ом', 'ів', 'ам', 'ах', 'а', 'у', 'і', 'ї', 'ю', 'я', 'е'];
function mentionedBrands(md) {
  const found = new Map();
  for (const [, quoted] of String(md || '').matchAll(/«([^«»\n]{2,60})»/g)) {
    const q = key(quoted);
    const variants = [q, ...ENDINGS.filter(e => q.endsWith(e) && q.length - e.length >= 4).map(e => q.slice(0, -e.length))];
    for (const v of variants) if (brands.has(v)) { found.set(v, brands.get(v)); break; }
  }
  return [...found.values()];
}

// CHECK_MENTIONS_ONLY=1 — лише офлайн-аудит згадок медіа без карток в усіх новинах (сторінки не відкриває).
if (process.env.CHECK_MENTIONS_ONLY) { for (const {a} of bySlug.values()) { const ids = new Set([...(a.relatedMediaIds || []), ...(relatedFile[a.slug] || [])]); const u = mentionedBrands(a.bodyMd).filter(b => !b.ids.some(id => ids.has(id))); if (u.length) console.log(a.slug, u.map(b => b.name).join(", ")); } process.exit(0); }
let slugs = process.argv.slice(2);
if (!slugs.length) {
  const since = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  slugs = [...bySlug.values()].filter(({file}) => file.slice(0, 10) >= since).map(({a}) => a.slug);
}

// Новини, які publish-articles щойно не випустив (чекають погодження Андрія або не пройшли перевірки,
// handoff 61), — ще не на сайті: сторінку не вимагаємо.
let notPublished = [];
try { notPublished = JSON.parse(readFileSync('.not-published.json', 'utf8')); } catch {}
for (const slug of notPublished) if (slugs.includes(slug)) console.log(`${slug}: ще не опубліковано (чекає погодження або перевірок) — пропускаю.`);
slugs = slugs.filter(slug => !notPublished.includes(slug));

let failed = 0;
for (const slug of slugs) {
  const entry = bySlug.get(slug);
  if (!entry) { console.log(`::error::${slug}: no JSON in ${ARTICLES}`); failed++; continue; }
  const a = {...entry.a, tags: [...(entry.a.tags || [])]};
  if (a.publishAt && new Date(a.publishAt) > new Date()) { console.log(`${slug}: scheduled, skipped`); continue; }
  addPersonTags(a, people);
  const tagKeys = new Set(a.tags.map(key));
  const expected = people.filter(p => [p.name?.uk, ...(p.aliases || [])].some(n => tagKeys.has(key(n))));
  const relatedIds = new Set([...(entry.a.relatedMediaIds || []), ...(relatedFile[slug] || [])]);
  const unlinked = mentionedBrands(entry.a.bodyMd).filter(b => !b.ids.some(id => relatedIds.has(id)));
  if (unlinked.length) {
    console.log(`::warning::${slug}: у тексті згадано медіа з Атласу без картки досьє: ${unlinked.map(b => `«${b.name}» (${b.ids.join(' або ')})`).join(', ')} — додайте id у relatedMediaIds або content/related-media.json`);
  }
  for (const lang of ['', '/en']) {
    const url = `${SITE}${lang}/article/${slug}?check=${Date.now()}`;
    let html = '', status = 0;
    try { const res = await fetch(url); status = res.status; html = await res.text(); } catch (e) { status = String(e.message); }
    if (status !== 200) { console.log(`::error::${lang || '/uk'} ${slug}: HTTP ${status}`); failed++; continue; }
    const missing = expected.filter(p => !new RegExp(`people-box-name"[^>]*/${p.slug}/`).test(html));
    if ([...relatedIds].some(id => id.startsWith('atlas-')) && !html.includes('media-box-item')) {
      console.log(`::error::${lang || '/uk'} ${slug}: relatedMediaIds задано, але карток медіа на сторінці немає`);
      failed++;
    }
    if (missing.length) {
      console.log(`::error::${lang || '/uk'} ${slug}: no «Люди в матеріалі» card for ${missing.map(p => p.name.uk).join(', ')}`);
      failed++;
    } else {
      console.log(`${lang || '/uk'} ${slug}: OK${expected.length ? ` (досьє: ${expected.map(p => p.name.uk).join(', ')})` : ''}`);
    }
  }
}
process.exit(failed ? 1 : 0);
