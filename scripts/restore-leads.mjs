// Одноразово (01.01.2027, погодив Андрій Яніцький): сім старих новин починалися з «Про це повідомили…», бо
// лід був лише в описі (excerpt). Ставимо опис на початок тексту: перше речення — лід, решта опису — окремий абзац.
// Усі мовні версії. updated_at не чіпаємо. Повторний запуск нічого не робить.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const SLUGS = [
  "bezpechna-gavan-stypendiia-v-amsterdami-dlia-zhurnalistiv",
  "novyi-chernihiv-druhyi-rik-bez-biudzhetnykh-hroshei-na-zarplaty",
  "vydavets-daily-mail-uviishov-do-nato-novyn-proty-bezkontrolnoho-shi",
  "minkult-ukrainy-proponuie-zbilshyty-pidtrymku-pryfrontovykh-media",
  "zhurnalisty-reuters-pohrozhuiut-straikom-cherez-shi-ta-zarplaty",
  "sbu-vidmovylasia-pokazaty-zhurnalistam-deklaratsiiu-henerala",
  "biznes-platnykh-rozsylok-spovilniuietsia"
];
const LANGS = ["", "_en", "_crh", "_de", "_pl", "_fr", "_ja"];
const MARKER = "restore_leads_20270101";
const NAME = /(Сергія Дуки|Serhii Duka|Serhiy Duka(?:nıñ)?|Serhija Duki)/;

// Повертає вставку перед текстом або null, якщо опис неповний чи вже стоїть у тексті.
export function leadFromExcerpt(excerpt, body) {
  const text = String(excerpt || "").trim();
  if (text.length < 60 || !/[.!?。][»”"“)]*$/.test(text)) return null;
  const m = text.match(/(?<!\d)(?<!(?:^|[\s(])\p{L}{1,2})[.!?][»”"“)]*[ \u00a0]+(?=[\p{Lu}\d«„“"(])/u);
  const at = m ? m.index + m[0].length : text.length;
  const lead = text.slice(0, at).trim(), rest = text.slice(at).trim();
  if (String(body).replace(/\*\*/g, "").includes(lead)) return null;
  return [lead.replace(NAME, "**$1**"), rest].filter(Boolean).join("\n\n") + "\n\n";
}

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
function select(sql) {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "promedia-news", "--remote", "--json", "--command", sql], { encoding: "utf8", timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(out.slice(out.search(/\[\s*\{/)))[0].results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (select(`SELECT name FROM editorial_data_fixes WHERE name = ${q(MARKER)}`).length) {
    console.log("Already done.");
  } else {
    const rows = select(`SELECT slug, ${LANGS.map((l) => `excerpt${l}, body_md${l}`).join(", ")} FROM articles WHERE slug IN (${SLUGS.map(q).join(", ")})`);
    const sql = [];
    for (const row of rows) {
      if (!/^Про це/.test(row.body_md || "")) { console.log(`::warning::${row.slug}: текст уже починається інакше, пропущено`); continue; }
      for (const l of LANGS) {
        const body = row[`body_md${l}`];
        if (!body) continue;
        const add = leadFromExcerpt(row[`excerpt${l}`], body);
        if (!add) { console.log(`::warning::${row.slug}${l}: лід не додано — ${row[`excerpt${l}`]}`); continue; }
        sql.push(`UPDATE articles SET body_md${l} = ${q(add)} || body_md${l} WHERE slug = ${q(row.slug)} AND substr(body_md${l}, 1, 40) = ${q([...body].slice(0, 40).join(""))};`);
        console.log(`ADD ${row.slug}${l}: ${add.trim().replace(/\n\n/g, " ⏎ ")} ⏎ ${body.slice(0, 80).replace(/\n/g, " ")}`);
      }
    }
    sql.push(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(MARKER)});`);
    const file = join(mkdtempSync(join(tmpdir(), "leads-")), "restore.sql");
    writeFileSync(file, sql.join("\n"));
    execFileSync("npx", ["wrangler", "d1", "execute", "promedia-news", "--remote", "--yes", "--file", file], { stdio: "inherit", timeout: 180000 });
    for (const r of select(`SELECT slug, substr(body_md, 1, 160) AS lead FROM articles WHERE slug IN (${SLUGS.map(q).join(", ")})`)) console.log(`OK ${r.slug}: ${r.lead.replace(/\n/g, " ")}`);
    console.log(`Articles: ${rows.length}, updates: ${sql.length - 1}.`);
  }
}
