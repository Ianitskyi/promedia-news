#!/usr/bin/env node
// Записує результат незалежної перевірки, яку зробив окремий агент Claude (запасний рецензент,
// коли ChatGPT недоступний: немає кредитів OpenAI або API не відповідає).
//
//   node scripts/record-review.mjs <result.json> --slug <slug> --kind news|article --pass <N> [--reason "…"]
//
// result.json — об'єкт у форматі src/lib/editorialReview.js (REVIEW_SCHEMA):
// verdict, summary, factCheck, plagiarism, style, houseRules, presentation, headlineOptions, illustration.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { renderReviewMd, validateResult } from "./lib/review-format.mjs";
import { commitFilesToMain } from "./lib/push-to-main.mjs";
import { harvest, reviewFeedback } from "./lib/lessons.mjs";

const args = process.argv.slice(2);
const opt = (name, def = "") => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const slug = opt("slug"), kind = opt("kind", "news"), pass = Number(opt("pass", "1"));
if (!args[0] || !/^[a-z0-9][a-z0-9-]*$/.test(slug) || !(pass >= 1)) {
  console.error("Usage: record-review.mjs <result.json> --slug <slug> --kind news|article --pass <N>");
  process.exit(1);
}
const result = JSON.parse(readFileSync(args[0], "utf8"));
const bad = validateResult(result);
if (bad) { console.error("Invalid review result:", bad); process.exit(1); }

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const base = `${slug}-p${pass}`;
mkdirSync("reviews/results", { recursive: true });
const record = { slug, kind, pass, reviewer: "claude-independent", model: "independent Claude agent",
  fallbackReason: opt("reason", "ChatGPT unavailable"), reviewedAt: new Date().toISOString(), result };
const files = [`reviews/results/${base}.json`, `reviews/results/${base}.md`];
writeFileSync(files[0], JSON.stringify(record, null, 2) + "\n");
writeFileSync(files[1], renderReviewMd(record));
// Навчання на помилках (16.12.2026): кожна перевірка одразу оновлює learning/LESSONS.md.
// У main пушимо лише файли перевірки, а не всю поточну гілку (scripts/lib/push-to-main.mjs, 17.12.2026).
commitFilesToMain(`Результат перевірки (Claude): ${slug}, прохід ${pass} (${result.verdict})`, files, {
  regenerate: cwd => {
    try { execFileSync("node", ["scripts/learn.mjs", "report"], { cwd, stdio: "ignore" }); return ["learning/LESSONS.md", "learning/top.json"]; }
    catch (e) { console.error("LESSONS.md не оновлено:", e.message); return []; }
  }
});
console.log(readFileSync(files[1], "utf8"));
// Вчимося з першого разу (16.12.2026): що з цього вже траплялося раніше.
try { console.log(reviewFeedback(harvest(), files[0].split("/").pop())); } catch (e) { console.error("Уроки не показано:", e.message); }
