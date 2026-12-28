// Чернетка щотижневого випуску «Можливості тижня» з наявних новин.
// Нічого не публікує й не надсилає: лише друкує текст для людини.
//   node scripts/opportunities-digest.mjs --date=2027-01-05 [--format=site|letter]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { daysLeft, formatDeadlineDay, isOpportunity, isRolling, resolveDeadline, splitOpportunities } from "../src/lib/opportunities.js";

const SITE = "https://news.promedia.report/article/";
export const SOON_DAYS = 10;
const NEW_DAYS = 7;

export function loadArticles(dir) {
  return readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

/** Відкриті можливості, опубліковані до `now`, за групами: дедлайн скоро, пізніше, без дедлайну. */
export function collect(articles, now) {
  const published = articles.filter(a => isOpportunity(a.tags) && a.deadline && a.publishAt && new Date(a.publishAt) <= now)
    .map(a => ({ ...a, deadline_at: resolveDeadline(a.deadline).at, published_at: new Date(a.publishAt).toISOString() }))
    .filter(a => a.deadline_at);
  const items = splitOpportunities(published, now).open.map(a => ({
    slug: a.slug,
    title: a.title.replace(/: (дедлайн \d{1,2} \p{L}+( \d{4}( року)?)?|без дедлайну)$/u, ""),
    excerpt: a.excerpt || "",
    rolling: isRolling(a.deadline_at),
    left: isRolling(a.deadline_at) ? null : daysLeft(a.deadline_at, now),
    day: isRolling(a.deadline_at) ? "" : formatDeadlineDay(a.deadline_at, "uk", now),
    isNew: now - new Date(a.published_at) < NEW_DAYS * 86400000,
  }));
  return {
    soon: items.filter(i => !i.rolling && i.left <= SOON_DAYS),
    later: items.filter(i => !i.rolling && i.left > SOON_DAYS),
    rolling: items.filter(i => i.rolling),
  };
}

export function render(groups, format = "site") {
  const entry = i => `**${i.rolling ? "Без дедлайну" : `До ${i.day}`}. [${i.title}](${SITE}${i.slug})**${i.isNew ? " (нове)" : ""}\n${i.excerpt}`;
  const section = (heading, list) => list.length ? `## ${heading}\n\n${list.map(entry).join("\n\n")}` : "";
  return [
    section("Закривається найближчим часом", groups.soon),
    section("Є трохи більше часу", groups.later),
    section("Приймають постійно", groups.rolling),
    format === "letter" ? "## Що нового в ПроМедіа\n\n[ДОПИСАТИ: одна новина, 2–3 речення]" : "",
  ].filter(Boolean).join("\n\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split("=")[1];
  const date = arg("date");
  const format = arg("format") || "site";
  const now = date ? new Date(`${date}T09:00:00+02:00`) : new Date();
  if (isNaN(now) || !["site", "letter"].includes(format)) {
    console.error("Використання: --date=2027-01-05 --format=site|letter");
    process.exit(1);
  }
  const groups = collect(loadArticles("content/articles"), now);
  console.error(`Відкритих: ${groups.soon.length + groups.later.length + groups.rolling.length}. Перед публікацією звірте дедлайни з першоджерелами.`);
  process.stdout.write(render(groups, format));
}
