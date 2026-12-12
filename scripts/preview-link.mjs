#!/usr/bin/env node
// Посилання на сторінку перегляду для Андрія (handoff 61).
//
//   node scripts/preview-link.mjs content/articles/<файл>.json
//
// Перед тим як дати посилання, перевіряє:
//   1) лінтер правил без помилок (src/lib/articleLint.js);
//   2) чи є запис незалежної перевірки (reviews/results/<slug>-pN.json); до погодження її може ще не бути (лише попередження, 07.12.2026); останній прохід не major_fixes;
//   3) файл (і власна обкладинка) уже в origin/main саме в цьому вигляді — Андрій погоджує версію на коміті.
// Друкує відбиток і посилання /admin/preview/<slug>?f=…&c=<коміт>.
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {basename, join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {lintArticle, formatLintReport} from '../src/lib/articleLint.js';
import {approvalContent, fingerprints, localCoverPath, sha256Hex} from '../src/lib/approval.js';

const SITE = process.env.NEWS_SITE_URL || 'https://news.promedia.report';
const path = process.argv[2];
if (!path) { console.error('Usage: preview-link.mjs content/articles/<file>.json'); process.exit(1); }
const file = basename(path);
const a = JSON.parse(readFileSync(path, 'utf8'));
let bad = false;

const lint = lintArticle(a, {file});
console.log(formatLintReport(lint));
if (!lint.ok) bad = true;

const recs = readdirSync('reviews/results').filter(x => x.startsWith(a.slug + '-p') && x.endsWith('.json'))
  .map(x => JSON.parse(readFileSync(join('reviews/results', x), 'utf8'))).filter(r => r.slug === a.slug).sort((x, y) => x.pass - y.pass);
const need = (a.tags || []).includes('Статті') ? 3 : 1;
if (recs.length < need) { console.log(`⚠ Фактчек ще не зроблено (потрібно ${need}, є ${recs.length}). Це нормально до погодження Андрієм (порядок з 07.12.2026: погодження → фактчек → переклад → публікація); без фактчеку новина не вийде.`); }
else if (recs[recs.length - 1].result?.verdict === 'major_fixes') {
  const o = a.factcheckOverride, lastPass = recs[recs.length - 1].pass;
  if (o && Number(o.pass) === Number(lastPass) && o.name && o.quote && o.reason) console.log(`✓ Останній прохід — major_fixes, але публікацію попри вердикт погодив(ла) ${o.name}: «${o.quote}».`);
  else { console.log('✗ Останній прохід перевірки — major_fixes.'); bad = true; }
}
else console.log(`✓ Незалежна перевірка: ${recs.length} прох., останній — ${recs[recs.length - 1].result.verdict} (${recs[recs.length - 1].reviewer}).`);

const git = (...x) => execFileSync('git', x, {encoding: 'utf8'}).trim();
git('fetch', '-q', 'origin', 'main');
const commit = git('rev-parse', 'origin/main');
const check = (p) => {
  let remote = null;
  try { remote = execFileSync('git', ['show', `${commit}:${p}`]); } catch {}
  if (!remote || !remote.equals(readFileSync(p))) { console.log(`✗ ${p} у origin/main інший або його там немає — спершу закомітьте й запуште.`); bad = true; }
};
check(`content/articles/${file}`);
const local = localCoverPath(a);
let coverHash = '';
if (local) {
  if (!existsSync(join('public', local))) { console.log(`✗ Немає файлу обкладинки public${local}.`); bad = true; }
  else { check(`public${local}`); coverHash = await sha256Hex(readFileSync(join('public', local))); }
}
const fp = await fingerprints(approvalContent(a, coverHash));
if (bad) { console.log('\nПосилання не видаю: виправте пункти зі ✗.'); process.exit(1); }
console.log(`\nВідбиток: ${fp.exact}`);
console.log(`Перегляд: ${SITE}/admin/preview/${a.slug}?f=${encodeURIComponent(file)}&c=${commit}`);
