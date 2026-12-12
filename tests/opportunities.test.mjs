import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as O from "../src/lib/opportunities.js";
import { lintArticle } from "../src/lib/articleLint.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const markdown = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/markdown.js")).toString("base64"));
const typography = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/typography.js")).toString("base64"));
const renderSource = read("src/lib/render.js").replace(/^import .*?;\s*/gm, "").replace(/export /g, "");
const R = new Function("markdownToHtml","markdownToPlainText","escapeHtml","normalizeUkrainianQuotes","normalizeUkrainianTitle","deadlineBadgeText","isExpired","splitOpportunities",
  renderSource + ";return {renderHomepage};")(markdown.markdownToHtml, markdown.markdownToPlainText, markdown.escapeHtml, typography.normalizeUkrainianQuotes, typography.normalizeUkrainianTitle, O.deadlineBadgeText, O.isExpired, O.splitOpportunities);

const now = new Date("2026-12-12T19:00:00Z");

test("deadline: date means end of that day in Kyiv; local time and offsets parse", () => {
  assert.equal(O.resolveDeadline("2027-01-01").at, "2027-01-01T22:00:00.000Z");
  assert.equal(O.resolveDeadline("2027-07-01T18:00").at, "2027-07-01T15:00:00.000Z");
  assert.equal(O.resolveDeadline("2027-01-01T23:59:00+02:00").at, "2027-01-01T21:59:00.000Z");
  assert.ok(O.resolveDeadline("1 січня").error);
  assert.equal(O.deadlineDay(O.resolveDeadline("2027-01-01").at), "2027-01-01");
});

test("badge counts Kyiv days and marks closed opportunities", () => {
  const at = O.resolveDeadline("2026-12-16").at;
  assert.equal(O.deadlineBadgeText(at, "uk", now), "Дедлайн 16 грудня · лишилося 4 дні");
  assert.equal(O.deadlineBadgeText(O.resolveDeadline("2026-12-12").at, "uk", now), "Дедлайн 12 грудня · сьогодні останній день");
  assert.equal(O.deadlineBadgeText(O.resolveDeadline("2026-12-13").at, "uk", now), "Дедлайн 13 грудня · лишився 1 день");
  assert.equal(O.deadlineBadgeText(O.resolveDeadline("2026-12-04").at, "uk", now), "Завершено · дедлайн 4 грудня");
  assert.equal(O.deadlineBadgeText(O.resolveDeadline("2027-02-02").at, "en", now), "Deadline 2 February 2027 · 52 days left");
});

test("open opportunities sort by nearest deadline, closed ones go below, newest deadline first", () => {
  const list = [
    { slug: "far", deadline_at: O.resolveDeadline("2027-02-02").at, published_at: "2026-11-28" },
    { slug: "past-old", deadline_at: O.resolveDeadline("2026-12-04").at, published_at: "2026-11-23" },
    { slug: "near", deadline_at: O.resolveDeadline("2026-12-14").at, published_at: "2026-11-17" },
    { slug: "past-new", deadline_at: O.resolveDeadline("2026-12-11").at, published_at: "2026-12-05" },
    { slug: "undated", deadline_at: null, published_at: "2026-12-01" }
  ];
  const { open, closed } = O.splitOpportunities(list, now);
  assert.deepEqual(open.map(a => a.slug), ["near", "far", "undated"]);
  assert.deepEqual(closed.map(a => a.slug), ["past-new", "past-old"]);
});

test("lint: opportunity needs a deadline and the title «…: дедлайн 1 січня»", () => {
  const base = { excerpt: "x", bodyMd: "Текст.", tags: ["Новини", "Можливості"] };
  const rules = (a) => lintArticle(a).issues.map(i => i.rule);
  assert.ok(rules({ ...base, title: "Гранти для редакцій: дедлайн 1 січня" }).includes("opportunity-deadline"));
  assert.ok(rules({ ...base, title: "Гранти для редакцій, заявки до 1 січня", deadline: "2027-01-01" }).includes("opportunity-title"));
  const ok = rules({ ...base, title: "Гранти для редакцій: дедлайн 1 січня", deadline: "2027-01-01" });
  assert.ok(!ok.includes("opportunity-title") && !ok.includes("opportunity-deadline") && !ok.includes("title-colon"));
  assert.ok(rules({ excerpt: "x", bodyMd: "Текст.", tags: ["Новини"], title: "Гранти: дедлайн 1 січня" }).includes("title-colon"));
});

test("opportunities page: nav chip, open block before closed block, badges on cards", () => {
  const art = (slug, title, day, pub) => ({ slug, title, excerpt: "Опис", tags: JSON.stringify(["Новини", "Можливості"]), published_at: pub, deadline_at: O.resolveDeadline(day).at });
  const html = R.renderHomepage({ articles: [art("a", "Пізня: дедлайн 2 лютого", "2099-02-02", "2026-12-10T10:00:00Z"), art("b", "Минула: дедлайн 4 грудня", "2026-12-04", "2026-12-01T10:00:00Z"), art("c", "Близька: дедлайн 30 грудня", "2098-12-30", "2026-11-20T10:00:00Z")], lang: "uk", activeTag: "Можливості", baseUrl: "https://news.promedia.report" });
  assert.match(html, /category-link--opportunities active/);
  const [openPart, closedPart] = html.split("opportunities-archive");
  assert.ok(openPart.indexOf("Близька") < openPart.indexOf("Пізня"));
  assert.ok(closedPart.includes("Минула") && !openPart.includes("Минула"));
  assert.match(html, /class="deadline-badge/);
});
