// Черга на переклад: опубліковані новини, яким бракує перекладу мовою LANG (або переклад застарів).
// Пише translation-queue/<lang>.json — його бере сесія Claude, перекладає і кладе результат
// у content/translations/<lang>/<slug>.json (див. scripts/apply-translations.mjs).
import {mkdirSync, writeFileSync} from 'node:fs';
import {d1, needsSql, checkLang} from './translation-common.mjs';
import {SOURCES_TABLE_SQL, planDelta} from '../src/lib/translateDelta.js';

const lang = checkLang(process.argv[2] || 'pl');
const limit = Math.max(1, Math.min(process.argv[4] === 'sample' ? 400 : 30, Number(process.argv[3] || 8)));
// mode=sample — випадкові ВЖЕ перекладені новини (для перевірки якості перекладів).
const mode = process.argv[4] === 'sample' ? 'sample' : 'queue';
// Свіжі новини (за останні 3 дні) перекладає OpenAI, поки на балансі є гроші. Claude бере їх лише тоді,
// коли OpenAI не впорався (є запис у translation_errors) — рішення Андрія Яніцького 01.12.2026.
const fresh = `datetime(a.published_at) >= datetime('now', '-3 days')`;
const openaiFailed = `EXISTS (SELECT 1 FROM translation_errors e WHERE e.kind = 'article' AND e.item_id = a.id AND e.lang = '${lang}')`;
// Переклади з'являються не раніше ніж через 2 години після публікації чи останньої правки (рішення Андрія 01.12.2026).
const settled = `datetime(COALESCE(a.updated_at, a.published_at)) <= datetime('now', '-2 hours')`;
const where = `a.status = 'published' AND a.deleted_at IS NULL AND ${needsSql(lang)} AND ${settled} AND (NOT ${fresh} OR ${openaiFailed})`;
d1(SOURCES_TABLE_SQL);
const [{pending}] = d1(`SELECT COUNT(*) AS pending FROM articles a WHERE ${where}`);
const [{total}] = d1(`SELECT COUNT(*) AS total FROM articles a WHERE a.status = 'published' AND a.deleted_at IS NULL`);
const sampleWhere = `a.status = 'published' AND a.deleted_at IS NULL AND a.title_${lang} IS NOT NULL AND a.title_${lang} != ''`;
const rows = d1(`SELECT a.slug, COALESCE(a.updated_at, a.published_at) AS source_updated_at, a.published_at,
  a.title, a.excerpt, a.body_md, a.title_en, a.excerpt_en, a.body_md_en, a.cover_crop_data,
  a.title_${lang} AS t_title, a.excerpt_${lang} AS t_excerpt, a.body_md_${lang} AS t_body, a.${lang}_translated_at AS t_at,
  s.title AS s_title, s.excerpt AS s_excerpt, s.body_md AS s_body
  FROM articles a LEFT JOIN translation_sources s ON s.kind = 'article' AND s.item_id = a.id AND s.lang = '${lang}' WHERE ${mode === 'sample' ? sampleWhere : where} ORDER BY ${mode === 'sample' ? 'RANDOM()' : 'a.published_at DESC'} LIMIT ${limit}`);
const items = rows.map(r => {
  let caption = null;
  try { caption = JSON.parse(r.cover_crop_data || '{}')?.caption || null; } catch {}
  // Переклад лише змінених абзаців (рішення Андрія Яніцького, 17.12.2026): якщо є знімок оригіналу, з якого
  // перекладали минулого разу, даємо сесії наявний переклад і номери абзаців, які треба перекласти.
  const plan = mode === 'queue' ? planDelta({oldSource: r.s_body, newSource: r.body_md, oldTranslation: r.t_body}) : null;
  const delta = plan?.mode === 'delta'
    ? {previous: {title: r.t_title, excerpt: r.t_excerpt, bodyMd: r.t_body},
       changedParagraphs: plan.changed.map(j => j + 1), totalParagraphs: plan.newParas.length,
       titleChanged: (r.s_title || '') !== (r.title || ''), excerptChanged: (r.s_excerpt || '') !== (r.excerpt || '')}
    : null;
  return {slug: r.slug, sourceUpdatedAt: r.source_updated_at, publishedAt: r.published_at, ...(delta ? {delta} : {}),
    uk: {title: r.title, excerpt: r.excerpt, bodyMd: r.body_md, coverCaption: caption?.uk || ''},
    en: {title: r.title_en, excerpt: r.excerpt_en, bodyMd: r.body_md_en, coverCaption: caption?.en || ''},
    ...(mode === 'sample' ? {[lang]: {title: r.t_title, excerpt: r.t_excerpt, bodyMd: r.t_body, coverCaption: caption?.[lang] || '', translatedAt: r.t_at}} : {})};
});
mkdirSync('translation-queue', {recursive: true});
writeFileSync(`translation-queue/${lang}${mode === 'sample' ? '-sample' : ''}.json`, JSON.stringify({lang, mode, total, pending, items}, null, 2));
console.log(`${lang}: ${pending} of ${total} published articles need translation; exported ${items.length}.`);
for (const i of items) console.log(`  ${i.publishedAt}  ${i.slug}${i.delta ? `  (лише абзаци ${i.delta.changedParagraphs.join(', ')} з ${i.delta.totalParagraphs})` : ''}`);
