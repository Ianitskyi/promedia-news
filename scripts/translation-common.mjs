// Спільне для ручних перекладів силами Claude (рішення Андрія Яніцького, 01.12.2026:
// «Давай перекладати власними силами» — коли закінчився баланс OpenAI).
import {execFileSync} from 'node:child_process';

export const DB = 'promedia-news';
export const LANGS = ['de', 'pl', 'fr', 'ja']; // ja — з 19.12.2026, лише новини

export function d1(sqlOrFile, isFile = false) {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, '--remote', '--json', isFile ? '--file' : '--command', sqlOrFile],
    {encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit']});
  const start = out.search(/\[\s*\{/);
  if (start < 0) throw Error('Cannot parse D1 response');
  const data = JSON.parse(out.slice(start).trim());
  if (!data.length || data.some(item => item.success === false)) throw Error('D1 operation failed');
  return data[0].results || [];
}
export const q = value => value == null ? 'NULL' : `'${String(value).replace(/'/g, "''")}'`;

const CYR = `'*[А-ЯЁЄІЇҐа-яёєіїґ]*'`;
// Та сама умова, що й в автоперекладі (src/lib/translateLang.js): немає перекладу, або текст змінено після нього,
// або (для польської) у заголовку чи лиді лишилася кирилиця.
export const needsSql = lang => `(a.title_${lang} IS NULL OR a.title_${lang} = '' OR a.${lang}_translated_at IS NULL
  OR datetime(a.${lang}_translated_at) < datetime(COALESCE(a.updated_at, a.published_at))
  OR a.title_${lang} GLOB ${CYR} OR a.excerpt_${lang} GLOB ${CYR})`;

export function checkLang(lang) {
  if (!LANGS.includes(lang)) throw Error(`Unknown language "${lang}" (allowed: ${LANGS.join(', ')})`);
  return lang;
}
