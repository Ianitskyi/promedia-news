#!/usr/bin/env node
// Лінтер правил редакції (handoff 61). Claude запускає його до того, як покласти новину на перегляд;
// той самий лінтер — крок scripts/publish-article-from-json.mjs (помилка блокує публікацію).
//
//   node scripts/lint-article.mjs content/articles/<файл>.json [ще файли…]
//   node scripts/lint-article.mjs --all      — усі JSON, крім approvals/legacy-exempt.json
//
// Код виходу: 0 — помилок немає; 1 — є помилки.
import {readFileSync, readdirSync} from 'node:fs';
import {basename, join} from 'node:path';
import {lintArticle, formatLintReport} from '../src/lib/articleLint.js';
import {proofErrors} from './lib/proofGates.mjs';

const args = process.argv.slice(2);
let paths = args.filter(a => !a.startsWith('--'));
if (args.includes('--all')) {
  let exempt = new Set();
  try { exempt = new Set(JSON.parse(readFileSync('approvals/legacy-exempt.json', 'utf8')).files); } catch {}
  paths = readdirSync('content/articles').filter(f => f.endsWith('.json') && !exempt.has(f)).map(f => join('content/articles', f));
}
if (!paths.length) { console.error('Usage: lint-article.mjs <file.json>… | --all'); process.exit(1); }
// Довідник опублікованих і запланованих матеріалів: дедлайн і теги для правил expired-promo / evergreen-promo.
const linkedArticles = new Map();
for (const f of readdirSync('content/articles').filter(f => f.endsWith('.json'))) {
  try {
    const a = JSON.parse(readFileSync(join('content/articles', f), 'utf8'));
    if (a.slug) linkedArticles.set(a.slug, {deadline: a.deadline || null, tags: a.tags || []});
  } catch {}
}
let failed = 0;
for (const p of paths) {
  const report = lintArticle(JSON.parse(readFileSync(p, 'utf8')), {file: basename(p), linkedArticles});
  console.log(formatLintReport(report));
  if (!report.ok) failed++;
  // Перевірки з доказом (selfCheck, реєстр джерел інфографіки) — нові матеріали, див. scripts/lib/proofGates.mjs.
  const proof = proofErrors(JSON.parse(readFileSync(p, 'utf8')), basename(p));
  for (const e of proof) console.log(`  ✗ ${e}`);
  if (proof.length) failed++;
}
if (failed) { console.log(`\nПомилки в ${failed} файл(ах). Виправте або додайте "lintExceptions" з обґрунтуванням.`); process.exit(1); }
