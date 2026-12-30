import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { articleNeighbours } from "../src/routes/public.js";
import { renderArticlePage } from "../src/lib/render.js";

function fakeDb(rows) {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE articles (id INTEGER, slug TEXT, title TEXT, title_en TEXT, title_crh TEXT, title_de TEXT, title_pl TEXT, title_fr TEXT, title_ja TEXT, status TEXT, deleted_at TEXT, published_at TEXT)");
  const add = db.prepare("INSERT INTO articles (id, slug, title, title_de, status, deleted_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  rows.forEach(r => add.run(r.id, r.slug, "Новина " + r.id, r.de || null, r.status || "published", r.deleted || null, r.at));
  return { prepare: sql => ({ bind: (...b) => ({ first: async () => db.prepare(sql).get(...b) || null }) }) };
}
const rows = [
  { id: 1, slug: "a", at: "2026-12-01T10:00:00Z", published_at: "2026-12-01T10:00:00Z", de: "A" },
  { id: 2, slug: "b", at: "2026-12-02T10:00:00Z", published_at: "2026-12-02T10:00:00Z" },
  { id: 3, slug: "c", at: "2026-12-03T10:00:00Z", published_at: "2026-12-03T10:00:00Z", de: "C" },
  { id: 4, slug: "draft", at: "2026-12-04T10:00:00Z", published_at: "2026-12-04T10:00:00Z", status: "draft" },
  { id: 5, slug: "trash", at: "2026-12-05T10:00:00Z", published_at: "2026-12-05T10:00:00Z", deleted: "2026-12-06" },
  { id: 6, slug: "future", at: "2099-01-01T10:00:00Z", published_at: "2099-01-01T10:00:00Z" }
];

test("next is the older story, prev is the newer one", async () => {
  const n = await articleNeighbours(fakeDb(rows), rows[1], "uk");
  assert.equal(n.next.slug, "a");
  assert.equal(n.prev.slug, "c");
});

test("drafts, deleted and future stories are never offered; ends are empty", async () => {
  const db = fakeDb(rows);
  assert.equal((await articleNeighbours(db, rows[2], "uk")).prev, null);
  assert.equal((await articleNeighbours(db, rows[0], "uk")).next, null);
});

test("translated editions skip untranslated stories", async () => {
  assert.equal((await articleNeighbours(fakeDb(rows), rows[2], "de")).next.slug, "a");
});

test("a database error does not break the article", async () => {
  const broken = { prepare() { throw new Error("D1"); } };
  assert.deepEqual(await articleNeighbours(broken, rows[1], "uk"), { prev: null, next: null });
});

test("page keeps the language and escapes titles", () => {
  const article = { id: 9, slug: "x", title: "X", title_en: "X", body_md: "Text", body_md_en: "Text", published_at: "2026-12-06T10:00:00Z", tags: "[]" };
  const nb = { next: { slug: "n", title: "Н", title_en: 'A "B" <c>' }, prev: null };
  const html = renderArticlePage({ article, lang: "en", baseUrl: "https://news.promedia.report", neighbours: nb });
  assert.match(html, /data-next-url="\/en\/article\/n"/);
  assert.match(html, /Next story/);
  assert.doesNotMatch(html, /data-prev-url/);
  assert.doesNotMatch(html, /<c>/);
  assert.match(html, /promedia-article-swipe\.js/);
  assert.doesNotMatch(renderArticlePage({ article, lang: "en", baseUrl: "https://news.promedia.report" }), /article-swipe-nav/);
});

// 31.12.2026, рішення Андрія Яніцького: безкінечну стрічку під новиною прибрано, бо читач не доходив до футера.
test("no endless feed under the article, only the next-story card", () => {
  const article = { id: 9, slug: "x", title: "X", body_md: "Текст", published_at: "2026-12-06T10:00:00Z", tags: "[]" };
  const html = renderArticlePage({ article, lang: "uk", baseUrl: "https://news.promedia.report", neighbours: { next: { slug: "n", title: "Н" }, prev: null } });
  assert.doesNotMatch(html, /promedia-article-stream/);
  assert.match(html, /data-next-label="Наступна новина"/);
});
