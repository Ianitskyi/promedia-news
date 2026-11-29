import {execFileSync} from 'node:child_process';
// Колонки перекладів для мов, доданих після німецької (28.11.2026: польська; далі — французька).
// Нова мова = код у LANGS нижче + міграція за зразком migrations/0037_polish.sql.
// Повторний запуск безпечний — додаємо лише ті колонки, яких ще немає. Німецькі колонки — ensure-german-columns.mjs.
const LANGS=(process.argv[2]||'pl').split(',').map(s=>s.trim()).filter(Boolean);
const db='promedia-news';
function execute(sql){
 const output=execFileSync('npx',['wrangler','d1','execute',db,'--remote','--command',sql],{encoding:'utf8',timeout:180000});
 const start=output.search(/\[\s*\{\s*"results"\s*:/);
 if(start<0)throw Error('Cannot parse D1 response');
 const data=JSON.parse(output.slice(start).trim());
 if(!data.length||data.some(item=>!item.success))throw Error('D1 operation failed');
 return data[0].results;
}
const BASE={
 articles:['title','excerpt','body_md'],
 projects:['title','excerpt','body_md','work_md','results_md','partner','donor','period_label']
};
for(const lang of LANGS){
 if(!/^[a-z]{2,3}$/.test(lang)||lang==='de')throw Error('Unexpected language: '+lang);
 for(const [table,base] of Object.entries(BASE)){
  const cols=[...base.map(c=>`${c}_${lang}`),`${lang}_translated_at`];
  const have=new Set(execute(`SELECT name FROM pragma_table_info('${table}')`).map(row=>row.name));
  if(!have.has('id'))throw Error('Unexpected schema: '+table);
  const missing=cols.filter(c=>!have.has(c));
  for(const col of missing){execute(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT`);console.log(`Added ${table}.${col}`);}
  if(missing.length){
   const verified=new Set(execute(`SELECT name FROM pragma_table_info('${table}')`).map(row=>row.name));
   const still=cols.filter(c=>!verified.has(c));
   if(still.length)throw Error(`Missing ${table}: ${still.join(', ')}`);
  }
 }
 console.log(`Columns for ${lang} verified.`);
}
