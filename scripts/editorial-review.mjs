#!/usr/bin/env node
// Незалежна перевірка тексту перед показом Андрієві (див. CLAUDE_CODE_NEWS_EDITING.md, розділ
// «Незалежна перевірка»). Рецензент — ChatGPT через Worker (/api/editorial-review).
//
//   node scripts/editorial-review.mjs <draft.md> --slug <slug> --kind news|article --pass <N> \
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
//   2. просить Worker перевірити саме цей коміт і чекає результату;
//   3. зберігає reviews/results/<slug>-p<N>.json (машинний) і .md (людський), комітить і пушить;
//   4. друкує звіт. Код виходу: 0 — готово; 2 — немає кредитів OpenAI (тоді незалежну перевірку
//      робить окремий агент Claude, результат записуємо через scripts/record-review.mjs); 1 — інша помилка.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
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

import { writeReport } from "./learn.mjs";
import { harvest, reviewFeedback } from "./lib/lessons.mjs";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
// Навчання на помилках (16.12.2026): результат перевірки одразу оновлює learning/LESSONS.md.
const withLessons = files => {
  if (!files.some(f => f.startsWith("reviews/results/"))) return files;
  try { writeReport(); return [...files, "learning/LESSONS.md", "learning/top.json"]; } catch (e) { console.error("LESSONS.md не оновлено:", e.message); return files; }
};
const commitPush = (msg, files) => {
  files = withLessons(files);
  git("add", ...files);
  if (!git("status", "--porcelain", "--", ...files)) return;
  git("-c", "user.name=Claude", "-c", "user.email=noreply@anthropic.com", "commit",
    "--author=Andrii Ianitskyi <info@promedia.report>", "-m", msg);
  for (let i = 0; i < 3; i++) {
    try { git("-c", "push.negotiate=true", "push", "origin", "HEAD:main"); return; }
    catch { git("pull", "--rebase", "origin", "main"); }
  }
  throw new Error("git push failed");
};

const base = `${slug}-p${pass}`;
const reqPath = `reviews/requests/${base}.md`;
mkdirSync("reviews/requests", { recursive: true });
mkdirSync("reviews/results", { recursive: true });
const header = ["---", `kind: ${kind}`, `pass: ${pass}`, `slug: ${slug}`, "sources:",
  ...sources.map(s => `  - ${s}`), "---", ""].join("\n");
const requestText = header + readFileSync(draft, "utf8") +
  await sourceTextsSection({ sources, files: sourceTextFiles, fetchPages: !noFetch });
if (args.includes("--dry")) { console.log(requestText); process.exit(0); }  // лише показати запит, нічого не надсилати
writeFileSync(reqPath, requestText);
commitPush(`Перевірка тексту: ${slug}, прохід ${pass}`, [reqPath]);
const commit = git("rev-parse", "HEAD");

const post = await fetch(API, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ path: reqPath, commit })
});
let state = await post.json().catch(() => ({}));
if (state.error === "openai_no_credits" || post.status === 402) {
  console.error("OPENAI_NO_CREDITS: на рахунку OpenAI немає кредитів. Зробіть незалежну перевірку агентом Claude і запишіть її: node scripts/record-review.mjs");
  process.exit(2);
}
if (!post.ok && post.status !== 202) {
  console.error("Review request failed:", post.status, JSON.stringify(state));
  process.exit(post.status === 503 ? 2 : 1);
}

const deadline = Date.now() + waitSec * 1000;
while (state.status === "pending" && Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 15000));
  const res = await fetch(`${API}?id=${state.id}`);
  state = await res.json().catch(() => state);
  process.stderr.write(".");
}
process.stderr.write("\n");
if (state.status !== "done") {
  console.error("Review not finished:", state.status, state.error || "");
  process.exit(/credit|quota|billing/i.test(state.error || "") ? 2 : 1);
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
