#!/usr/bin/env node
// Навчання на помилках (рішення Андрія Яніцького, 16.12.2026). Див. розділ «Навчання на помилках»
// у tasks/COMMON.md.
//
//   node scripts/learn.mjs report
//       перебудувати learning/LESSONS.md з reviews/results і learning/lessons.jsonl
//   node scripts/learn.mjs add --category <id> --wrong "як було" --right "як треба" [--slug <slug>] [--why "…"] [--source qa|editor|self]
//       записати помилку, знайдену після перевірки (QA, редактор, сама сесія), і перебудувати LESSONS.md
//   node scripts/learn.mjs add-rule <rule.json>
//       додати правило лінтера в src/data/auto-rules.js (перевіряє приклади й рахує збіги в архіві)
//   node scripts/learn.mjs check
//       перевірити всі самонавчені правила на їхніх прикладах і показати збіги в архіві
//   node scripts/learn.mjs from-review <reviews/results/….json>
//       що з цієї перевірки вже траплялося раніше (друкують editorial-review.mjs і record-review.mjs самі)
//   node scripts/learn.mjs today [--date YYYY-MM-DD]
//       «Чого навчився сьогодні» — блок для вечірнього звіту
//   node scripts/learn.mjs categories
//       список категорій
//
// Команди лише пишуть файли; комітить і пушить сесія (разом зі своєю роботою).
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { basename } from "node:path";
import { CATEGORIES, FIRST_TIME_CATEGORIES, categoryIds, harvest, renderLessons, reviewCountsByWeek, reviewFeedback, todaySummary, topCategories } from "./lib/lessons.mjs";
import { AUTO_RULES } from "../src/data/auto-rules.js";
import { autoRuleMatch, RULES } from "../src/lib/articleLint.js";

const ROOT = process.cwd();
const [cmd, ...args] = process.argv.slice(2);
const opt = (name, def = "") => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());

export function writeReport(rules = AUTO_RULES) {
  mkdirSync(join(ROOT, "learning"), { recursive: true });
  const events = harvest(ROOT);
  const md = renderLessons(events, { today: today(), reviewsPerWeek: reviewCountsByWeek(ROOT), autoRules: rules });
  writeFileSync(join(ROOT, "learning", "LESSONS.md"), md + "\n");
  // П'ятірка найчастіших помилок за 30 днів — її обов'язково покриває selfCheck (scripts/lib/proofGates.mjs).
  writeFileSync(join(ROOT, "learning", "top.json"), JSON.stringify({ generatedAt: today(), top: topCategories(events, today()) }, null, 1) + "\n");
  return md;
}

// Перевіряє правило: коректна структура, bad спрацьовують, good — ні. Повертає список проблем.
export function validateRule(r, existing = AUTO_RULES, { recheck = false } = {}) {
  const errs = [];
  if (!/^auto-[a-z0-9-]+$/.test(r.id || "")) errs.push("id має бути auto-<латиниця-цифри-дефіси>");
  if (existing.some(x => x.id === r.id)) errs.push(`правило ${r.id} уже є (змінювати чи видаляти — лише з погодження людини)`);
  if (!recheck && RULES[r.id]) errs.push(`id ${r.id} збігається з наявним правилом`);
  if (!categoryIds().includes(r.category)) errs.push(`невідома категорія ${r.category} (див. learn.mjs categories)`);
  if (!["error", "warning"].includes(r.level)) errs.push("level: error або warning");
  if (!Array.isArray(r.fields) || !r.fields.length) errs.push("fields: непорожній список полів JSON новини");
  if (!r.message || !r.why) errs.push("потрібні message і why");
  try { new RegExp(r.pattern, r.flags || ""); } catch (e) { errs.push("pattern не компілюється: " + e.message); }
  const ex = r.examples || {};
  if (!(ex.bad || []).length || !(ex.good || []).length) errs.push("потрібні examples.bad і examples.good (хоча б по одному)");
  if (!errs.length) {
    const as = text => Object.fromEntries(r.fields.map(f => [f, text]));
    for (const b of ex.bad) if (!autoRuleMatch(r, as(b))) errs.push(`не спрацьовує на bad: «${b}»`);
    for (const g of ex.good) if (autoRuleMatch(r, as(g))) errs.push(`хибно спрацьовує на good: «${g}»`);
  }
  return errs;
}

function archiveHits(r) {
  const dir = join(ROOT, "content", "articles"), hits = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith(".json"))) {
    try { if (autoRuleMatch(r, JSON.parse(readFileSync(join(dir, f), "utf8")))) hits.push(f); } catch {}
  }
  return hits;
}

function serialize(rules) {
  const src = readFileSync(join(ROOT, "src", "data", "auto-rules.js"), "utf8");
  const head = src.slice(0, src.indexOf("export const AUTO_RULES"));
  return head + "export const AUTO_RULES = " + JSON.stringify(rules, null, 2) + ";\n";
}

function main() {
  if (cmd === "report") { writeReport(); console.log("learning/LESSONS.md оновлено."); return; }
  if (cmd === "categories") { for (const c of CATEGORIES) console.log(`${c.id.padEnd(16)} ${c.title}`); return; }
  if (cmd === "add") {
    const category = opt("category"), wrong = opt("wrong");
    if (!categoryIds().includes(category) || !wrong) {
      console.error("Потрібні --category (див. learn.mjs categories) і --wrong. Нова категорія — додайте її в scripts/lib/lessons.mjs.");
      process.exit(1);
    }
    mkdirSync(join(ROOT, "learning"), { recursive: true });
    const rec = { date: today(), source: opt("source", "qa"), category, slug: opt("slug"), wrong, right: opt("right"), why: opt("why") };
    appendFileSync(join(ROOT, "learning", "lessons.jsonl"), JSON.stringify(rec) + "\n");
    writeReport();
    const same = harvest(ROOT).filter(e => e.category === category && e.source !== "review").length;
    console.log(`Записано. У категорії «${category}» уже ${same} помилок після перевірок.`);
    // Вчимося з першого разу (16.12.2026, 22:51): правка редактора або категорія фактів/перекладу/імен/приміток.
    if (rec.source === "editor" || FIRST_TIME_CATEGORIES.includes(category) || same >= 2) console.log("⚠️ Вчимося з першого разу: зроби правило ЗАРАЗ. Якщо помилку можна впізнати за текстом — node scripts/learn.mjs add-rule <rule.json>; якщо ні — коротке правило з прикладом у CLAUDE_CODE_NEWS_EDITING.md або tasks/. Згадай його у звіті.");
    else if (same >= 2) console.log("⚠️ Помилка повторюється. Якщо її можна впізнати за текстом — додайте правило: node scripts/learn.mjs add-rule <rule.json>. Якщо ні — уточніть інструкцію (CLAUDE_CODE_NEWS_EDITING.md або tasks/) і запишіть це у звіті.");
    return;
  }
  if (cmd === "add-rule") {
    const r = JSON.parse(readFileSync(args[0], "utf8"));
    r.addedAt ||= today();
    r.addedBy ||= "Claude (навчання на помилках)";
    const errs = validateRule(r);
    if (errs.length) { console.error("Правило не додано:\n- " + errs.join("\n- ")); process.exit(1); }
    const hits = archiveHits(r);
    const rules = [...AUTO_RULES, r];
    writeFileSync(join(ROOT, "src", "data", "auto-rules.js"), serialize(rules));
    writeReport(rules);
    console.log(`Додано ${r.id} (${r.level}). Збігів в архіві: ${hits.length}${hits.length ? " — " + hits.slice(0, 10).join(", ") + (hits.length > 10 ? " …" : "") : ""}.`);
    console.log("Архів правило не блокує (лише нові матеріали й ревізії). Якщо збігів багато й це справжні помилки — виправте їх у тих самих полях. Запустіть npm test і закомітьте src/data/auto-rules.js та learning/.");
    return;
  }
  if (cmd === "from-review") {
    console.log(reviewFeedback(harvest(ROOT), basename(args[0] || ""), { today: today() }));
    return;
  }
  if (cmd === "today") {
    const day = opt("date", today());
    const files = ["CLAUDE_CODE_NEWS_EDITING.md", "tasks", "standards", "docs/EDITORIAL_REVIEW_RULES.md", "PHOTO_RULES.md",
      "src/lib/articleLint.js", "src/data/auto-rules.js", "scripts/publish-article-from-json.mjs"];
    let ruleCommits = [];
    try {
      const next = new Date(Date.parse(day + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);
      ruleCommits = execFileSync("git", ["log", `--since=${day} 00:00 +0200`, `--until=${next} 00:00 +0200`, "--format=%s", "--", ...files], { encoding: "utf8" })
        .split("\n").filter(Boolean).filter(l => /правил|лінтер|стандарт|урок|інструкці|доручення|заборон/i.test(l) && !/^Результат перевірки|^Перевірка тексту/.test(l));
    } catch { /* без git — лише журнал */ }
    console.log(todaySummary(harvest(ROOT), { today: day, ruleCommits, autoRules: AUTO_RULES }));
    return;
  }
  if (cmd === "check") {
    let bad = 0;
    for (const r of AUTO_RULES) {
      const errs = validateRule(r, AUTO_RULES.filter(x => x !== r), { recheck: true });
      console.log(`${errs.length ? "✗" : "✓"} ${r.id} (${r.level}) — збігів в архіві: ${archiveHits(r).length}${errs.length ? "\n  - " + errs.join("\n  - ") : ""}`);
      bad += errs.length;
    }
    process.exit(bad ? 1 : 0);
  }
  console.error("Команди: report | add | add-rule <rule.json> | from-review <file> | today | check | categories");
  process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
