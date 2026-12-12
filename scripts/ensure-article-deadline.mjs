import {execFileSync} from 'node:child_process';
// Розділ «Можливості» (12.12.2026): колонка articles.deadline_at — дедлайн можливості (UTC ISO, NULL — немає).
// Повторний запуск безпечний: колонку й індекс додаємо лише якщо їх ще немає.
const db='promedia-news';
function execute(sql){
 const output=execFileSync('npx',['wrangler','d1','execute',db,'--remote','--command',sql],{encoding:'utf8',timeout:180000});
 const start=output.search(/\[\s*\{\s*"results"\s*:/);
 if(start<0)throw Error('Cannot parse D1 response');
 const data=JSON.parse(output.slice(start).trim());
 if(!data.length||data.some(item=>!item.success))throw Error('D1 operation failed');
 return data[0].results;
}
const columns=new Set(execute("SELECT name FROM pragma_table_info('articles')").map(row=>row.name));
if(!columns.has('id'))throw Error('Unexpected articles schema');
if(!columns.has('deadline_at')){execute('ALTER TABLE articles ADD COLUMN deadline_at TEXT');console.log('Added deadline_at');}
execute('CREATE INDEX IF NOT EXISTS idx_articles_deadline ON articles(deadline_at)');
const verified=new Set(execute("SELECT name FROM pragma_table_info('articles')").map(row=>row.name));
if(!verified.has('deadline_at'))throw Error('Missing deadline_at column');
console.log('Deadline column verified.');
