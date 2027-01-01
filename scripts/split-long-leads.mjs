// Одноразово (01.01.2027, погодив Андрій Яніцький): у восьми старих новинах перший абзац довший за 60 слів,
// а лід тепер напівжирний. Після першого речення додаємо розрив абзацу в усіх мовних версіях. Слова не змінюємо.
// updated_at не чіпаємо, щоб новини не піднімалися й переклади не запускалися наново. Повторний запуск нічого не робить.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const SLUGS = [
  "u-prazi-sotni-tysiach-liudei-protestuvaly-proty-zminy-finansuvannia-suspilnykh-media",
  "yevroparlament-zaklykav-chekhiiu-pereghlianuty-reformu-suspilnykh-media",
  "derzhportal-vidkrytykh-danykh-ne-pratsiuvav-mintsyfry-povidomylo-pro-onovlennia",
  "yunesko-i-wan-ifra-hotuiut-dlia-redaktsii-posibnyk-z-vidpovidalnoho-shi",
  "charli-bekket-zhurnalistyka-yaku-robliat-liudy-stane-premialnym-produktom",
  "redaktsii-bez-zhurnalistiv-yak-pratsiuiut-media-na-shi-ahentakh",
  "rivnist-na-paperi-ie-protsedur-brakuie",
  "zlyti-faily-propahandysta-duhana"
];
const COLUMNS = ["body_md", "body_md_en", "body_md_crh", "body_md_de", "body_md_pl", "body_md_fr", "body_md_ja"];
const MARKER = "split_long_leads_20270101";

// Кінець речення: не після цифри («25. November») і не після скорочення з 1–2 літер.
export function splitLead(body, lang = "uk") {
  const text = String(body || "");
  const end = text.search(/\n\s*\n/);
  const first = end < 0 ? text : text.slice(0, end);
  const re = lang === "ja" ? /。(?=[^」』）\s])/ : /(?<!\d)(?<!(?:^|[\s(])\p{L}{1,2})[.!?][»”"“)]*(?:==)?[ \u00a0]+(?=[\p{Lu}\d«„“"(\[*=])/u;
  const m = first.match(re);
  if (!m) return null;
  const at = m.index + m[0].length;
  const lead = first.slice(0, at).trimEnd(), rest = first.slice(at);
  if (lead.length < 60 || rest.length < 60) return null;
  return { lead, rest, body: `${lead}\n\n${rest}${end < 0 ? "" : text.slice(end)}` };
}

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
function wrangler(args) {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "promedia-news", "--remote", "--json", ...args], { encoding: "utf8", timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(out.slice(out.search(/\[\s*\{/)))[0].results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (wrangler(["--command", `SELECT name FROM editorial_data_fixes WHERE name = ${q(MARKER)}`]).length) {
    console.log("Already done.");
  } else {
    const rows = wrangler(["--command", `SELECT slug, ${COLUMNS.join(", ")} FROM articles WHERE slug IN (${SLUGS.map(q).join(", ")})`]);
    const sql = [];
    for (const row of rows) for (const col of COLUMNS) {
      if (!row[col]) continue;
      const lang = col.slice(8) || "uk";
      const s = splitLead(row[col], lang);
      if (!s) { console.log(`::warning::${row.slug} ${lang}: не розбито`); continue; }
      const glue = row[col].slice(s.lead.length, row[col].indexOf(s.rest, s.lead.length));
      sql.push(`UPDATE articles SET ${col} = ${q(s.lead)} || char(10) || char(10) || substr(${col}, ${[...(s.lead + glue)].length + 1}) WHERE slug = ${q(row.slug)} AND substr(${col}, 1, ${[...(s.lead + glue)].length}) = ${q(s.lead + glue)};`);
      console.log(`${row.slug} ${lang}: ${s.lead}`);
    }
    sql.push(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(MARKER)});`);
    const file = join(mkdtempSync(join(tmpdir(), "leads-")), "split.sql");
    writeFileSync(file, sql.join("\n"));
    execFileSync("npx", ["wrangler", "d1", "execute", "promedia-news", "--remote", "--yes", "--file", file], { stdio: "inherit", timeout: 180000 });
    const after = wrangler(["--command", `SELECT slug, substr(body_md, 1, instr(body_md, char(10) || char(10))) AS lead FROM articles WHERE slug IN (${SLUGS.map(q).join(", ")})`]);
    for (const r of after) console.log(`OK ${r.slug}: ${String(r.lead).trim()}`);
    console.log(`Articles: ${rows.length}, updates: ${sql.length - 1}.`);
  }
}
