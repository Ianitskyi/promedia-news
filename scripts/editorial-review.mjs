#!/usr/bin/env node
// Незалежна перевірка тексту перед показом Андрієві (див. CLAUDE_CODE_NEWS_EDITING.md, розділ
// «Незалежна перевірка»). Рецензент — ChatGPT через Worker (/api/editorial-review).
//
// Рішення Андрія Яніцького, 22.12.2026: ChatGPT перевіряє лише СТАТТІ (--kind article). Для новин скрипт нічого
// не надсилає й одразу завершується з кодом 2: перевірку робить окремий агент Claude (scripts/record-review.mjs).
//
//   node scripts/editorial-review.mjs <draft.md> --slug <slug> --kind article --pass <N> \
//        [--sources url1,url2] [--source-texts file1.txt,file2.txt] [--no-fetch] [--dry] [--wait 900]
//
// Тексти джерел (рішення Андрія Яніцького, 12.12.2026, «варіант 2»): щоб рецензент звіряв факти з
// першоджерелами, а не витрачав платні вебпошуки, скрипт сам завантажує сторінки з --sources і
// додає їхній текст у кінець запиту (розділ «ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ»). Сторінки, які не віддаються
// автоматично (The Guardian, PDF, стенограми відео), Claude зберігає у файли й передає через
// --source-texts (перший рядок файлу може бути «URL: …»). --no-fetch вимикає завантаження.
// Джерела, які звідси не завантажились («(текст не отримано: …)»), Worker довантажує сам із Cloudflare
// (fillMissingSources у src/lib/editorialReview.js; рішення Андрія Яніцького 14.12.2026).
//
// Що робить:
//   1. кладе текст у reviews/requests/<slug>-p<N>.md (з шапкою kind/pass/sources), комітить і пушить;
//   2. запускає GitHub Actions «editorial-review.yml» (лише він має право просити Worker) і чекає результату;
//   3. зберігає reviews/results/<slug>-p<N>.json (машинний) і .md (людський), комітить і пушить;
//   4. друкує звіт. Код виходу: 0 — готово; 2 — немає кредитів OpenAI (тоді незалежну перевірку
//      робить окремий агент Claude, результат записуємо через scripts/record-review.mjs); 1 — інша помилка.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { renderReviewMd } from "./lib/review-format.mjs";
import { sourceTextsSection, splitSources } from "./lib/source-texts.mjs";

const API = process.env.PROMEDIA_REVIEW_API || "https://news.promedia.report/api/editorial-review";
const args = process.argv.slice(2);
const opt = (name, def = "") => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const draft = args[0];
const slug = opt("slug");
const kind = opt("kind", "news");
const pass = Number(opt("pass", "1"));
const sources = splitSources(opt("sources"));
const waitSec = Number(opt("wait", "900"));
const sourceTextFiles = opt("source-texts").split(",").map(s => s.trim()).filter(Boolean);
const noFetch = args.includes("--no-fetch");

if (!draft || !/^[a-z0-9][a-z0-9-]*$/.test(slug) || !["news", "article"].includes(kind) || !(pass >= 1)) {
  console.error("Usage: editorial-review.mjs <draft.md> --slug <slug> --kind news|article --pass <N> [--sources a,b]");
  process.exit(1);
}

// Виняток (рішення Андрія Яніцького, 29.12.2026): новини про Claude чи Anthropic — --about-claude.
const aboutClaude = args.includes("--about-claude");
if (kind !== "article" && !aboutClaude && !args.includes("--dry")) {
  console.error("NEWS_BY_CLAUDE: новини перевіряє окремий агент Claude, а не ChatGPT (рішення Андрія Яніцького, 22.12.2026).\n" +
    "Дайте агентові текст, тексти джерел і docs/EDITORIAL_REVIEW_RULES.md, а результат запишіть: node scripts/record-review.mjs result.json " +
    `--slug ${slug} --kind news --pass ${pass} --reason "Новини перевіряє Claude"`);
  process.exit(2);
}

import { commitFilesToMain } from "./lib/push-to-main.mjs";
import { harvest, reviewFeedback } from "./lib/lessons.mjs";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
// Навчання на помилках (16.12.2026): результат перевірки одразу оновлює learning/LESSONS.md.
// Пушимо в main лише файли перевірки, а не всю поточну гілку (scripts/lib/push-to-main.mjs, 17.12.2026).
const lessonsIn = cwd => {
  try { execFileSync("node", ["scripts/learn.mjs", "report"], { cwd, stdio: "ignore" }); return ["learning/LESSONS.md", "learning/top.json"]; }
  catch (e) { console.error("LESSONS.md не оновлено:", e.message); return []; }
};
const commitPush = (msg, files) => commitFilesToMain(msg, files,
  files.some(f => f.startsWith("reviews/results/")) ? { regenerate: lessonsIn } : {});

const base = `${slug}-p${pass}`;
const reqPath = `reviews/requests/${base}.md`;
mkdirSync("reviews/requests", { recursive: true });
mkdirSync("reviews/results", { recursive: true });
const header = ["---", `kind: ${kind}`, `pass: ${pass}`, `slug: ${slug}`,
  ...(kind === "news" && aboutClaude ? ["conflict: claude"] : []), "sources:",
  ...sources.map(s => `  - ${s}`), "---", ""].join("\n");
const requestText = header + readFileSync(draft, "utf8") +
  await sourceTextsSection({ sources, files: sourceTextFiles, fetchPages: !noFetch });
if (args.includes("--dry")) { console.log(requestText); process.exit(0); }  // лише показати запит, нічого не надсилати
writeFileSync(reqPath, requestText);
const commit = commitPush(`Перевірка тексту: ${slug}, прохід ${pass}`, [reqPath]);

// Той самий id, що й у Worker (startReview у src/lib/editorialReview.js).
const id = createHash("sha256").update(`${commit}:${reqPath}`).digest("hex").slice(0, 32);
const poll = async () => {
  try { const res = await fetch(`${API}?id=${id}`); return res.ok ? await res.json() : { status: "waiting" }; }
  catch { return { status: "waiting" }; }
};
const before = await poll();   // невдала спроба з минулого запуску не має зійти за нову відповідь
const stale = s => s.status === "failed" && s.updatedAt === before.updatedAt;
let state = before;
if (before.status === "waiting" || before.status === "failed") {
  execFileSync("gh", ["api", "-X", "POST", "repos/Ianitskyi/promedia-news/actions/workflows/editorial-review.yml/dispatches",
    "-f", "ref=main", "-f", `inputs[path]=${reqPath}`, "-f", `inputs[commit]=${commit}`], { stdio: ["ignore", "ignore", "inherit"] });
}
const started = Date.now();
const deadline = started + waitSec * 1000;
while ((state.status === "waiting" || state.status === "pending" || stale(state)) && Date.now() < deadline) {
  if (state.status !== "pending" && Date.now() - started > 5 * 60 * 1000) break;   // GitHub Actions так і не запустив перевірку
  await new Promise(r => setTimeout(r, 15000));
  state = await poll();
  process.stderr.write(".");
}
process.stderr.write("\n");
if (state.status !== "done") {
  console.error("Review not finished:", state.status, state.error || "");
  if (state.status === "waiting" || stale(state)) console.error("Перевірка не стартувала: дивіться журнал Actions → Editorial review.");
  // Код 2 — гроші чи ліміт OpenAI: тоді статтю перевіряє окремий агент Claude.
  process.exit(/credit|quota|billing|spend limit/i.test(state.error || "") ? 2 : 1);
}

const record = { slug, kind, pass, reviewer: "chatgpt", model: state.model, requestCommit: commit,
  reviewedAt: state.updatedAt, result: state.result };
writeFileSync(`reviews/results/${base}.json`, JSON.stringify(record, null, 2) + "\n");
const md = renderReviewMd(record);
writeFileSync(`reviews/results/${base}.md`, md);
commitPush(`Результат перевірки: ${slug}, прохід ${pass} (${state.result.verdict})`,
  [`reviews/results/${base}.json`, `reviews/results/${base}.md`]);
console.log(md);
try { console.log(reviewFeedback(harvest(), `${base}.json`)); } catch (e) { console.error("Уроки не показано:", e.message); }
