import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { STORIES } from "../src/data/stories.js";
import { followedStories, handlePublicRoute, storyArticles } from "../src/routes/public.js";
import { renderArticlePage, renderHomepage } from "../src/lib/render.js";

const LANGS = ["uk", "en", "crh", "de", "pl", "fr", "ja"];
const base = "https://news.promedia.report";
const story = STORIES.find(s => s.id === "ukraina-i-telegram");
const COLS = ["slug", ...["title", "excerpt"].flatMap(f => [f, ...LANGS.slice(1).map(l => `${f}_${l}`)]), "published_at", "status", "deleted_at"];

function fakeDb(rows) {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (${COLS.map(c => `${c} TEXT`).join(", ")})`);
  const add = db.prepare(`INSERT INTO articles (${COLS.join(",")}) VALUES (${COLS.map(() => "?").join(",")})`);
  rows.forEach(r => add.run(...COLS.map(c => ({ status: "published", excerpt: "Лід", ...r })[c] ?? null)));
  return { prepare: sql => ({ bind: (...b) => ({ all: async () => ({ results: db.prepare(sql).all(...b) }) }) }) };
}
const rows = story.slugs.map((slug, i) => ({ slug, title: `Новина ${i}`, title_en: `Story ${i}`, title_de: i === 0 ? "Beitrag 0" : null, published_at: `2026-12-2${i}T10:00:00Z` }));
const get = (path, list = rows) => handlePublicRoute(new Request(base + path), { DB: fakeDb(list) }, new URL(base + path));

test("registry: known slugs, one storyline per story, names in every language", () => {
  const known = new Set(readdirSync("content/articles").filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(`content/articles/${f}`, "utf8")).slug));
  const seen = new Set();
  for (const s of STORIES) {
    assert.match(s.id, /^[a-z0-9-]+$/);
    for (const l of LANGS) assert.ok(s.name[l], `${s.id}: name.${l}`);
    for (const l of LANGS) assert.ok(s.intro[l], `${s.id}: intro.${l}`);
    for (const l of LANGS.slice(1)) assert.doesNotMatch(s.name[l] + (s.intro[l] || ""), /[а-яіїєґ]/i);
    assert.ok(s.slugs.length >= 3, `${s.id}: a storyline starts with three stories`);
    for (const slug of s.slugs) {
      assert.ok(known.has(slug), `unknown slug ${slug}`);
      assert.ok(!seen.has(slug), `${slug} is in two storylines`);
      seen.add(slug);
    }
  }
});

test("badge in the feed and in the article; other news have none", () => {
  const a = { slug: story.slugs[0], title: "Т", body_md: "Текст", tags: '["Новини"]', published_at: "2026-12-23T05:00:00Z" };
  assert.match(renderHomepage({ articles: [a], lang: "uk", baseUrl: base }), /story-badge" href="\/siuzhet\/ukraina-i-telegram\/"/);
  assert.match(renderArticlePage({ article: a, lang: "en", baseUrl: base }), /story-badge" href="\/en\/siuzhet\/ukraina-i-telegram\/"/);
  assert.doesNotMatch(renderHomepage({ articles: [{ ...a, slug: "other" }], lang: "uk", baseUrl: base }).replace(/<nav class="stories-row"[^]*?<\/nav>/, ""), /story-badge/);
});

test("box: at most four stories, the current one is marked and not a link; hidden when alone", async () => {
  const big = STORIES.find(s => s.slugs.length > 5);
  const items = big.slugs.map((slug, i) => ({ slug, title: `Новина ${i}`, published_at: `2026-12-${20 - i}T10:00:00Z` }));
  for (const cur of items) {
    const html = renderArticlePage({ article: { ...cur, body_md: "Текст", tags: "[]" }, lang: "uk", baseUrl: base, storyItems: items });
    const box = html.match(/<section class="story-box"[^]*?<\/section>/)[0];
    assert.equal((box.match(/<li/g) || []).length, 4);
    assert.match(box, new RegExp(`story-now[^]*?<strong>${cur.title}</strong>`));
  }
  const alone = renderArticlePage({ article: { ...items[0], body_md: "Текст", tags: "[]" }, lang: "uk", baseUrl: base, storyItems: [items[0]] });
  assert.doesNotMatch(alone, /class="story-box"/);
});

test("story page: newest first, drafts, deleted and future stories are hidden", async () => {
  const list = [rows[0], rows[1], { ...rows[2], status: "draft" }, { ...rows[3], published_at: "2099-01-01T00:00:00Z" }];
  assert.deepEqual((await storyArticles(fakeDb(list), story)).map(a => a.title), ["Новина 1", "Новина 0"]);
  const res = await get("/siuzhet/ukraina-i-telegram/", list);
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /<h1>Україна і Telegram<\/h1>/);
  assert.match(html, /rel="canonical" href="https:\/\/news\.promedia\.report\/siuzhet\/ukraina-i-telegram\/"/);
  assert.doesNotMatch(html, /Новина 2|Новина 3/);
});

test("story page: languages, redirects and 404", async () => {
  const de = await (await get("/de/siuzhet/ukraina-i-telegram/")).text();
  assert.match(de, /Beitrag 0/);
  assert.doesNotMatch(de, /Новина/);
  const pl = await get("/pl/siuzhet/ukraina-i-telegram/");
  assert.equal(pl.status, 302);
  assert.equal(pl.headers.get("location"), `${base}/en/siuzhet/ukraina-i-telegram/`);
  assert.equal((await get("/en/siuzhet/ukraina-i-telegram")).status, 301);
  assert.equal((await get("/siuzhet/nemaie/")).status, 404);
});

test("promedia.report: /api/articles passes the storyline name for the homepage badge", async () => {
  const list = [rows[0], { slug: "other", title: "Інша", published_at: "2026-12-20T10:00:00Z" }];
  const db = { prepare: () => ({ bind: () => ({ all: async () => ({ results: list }), first: async () => null }) }) };
  const path = "/api/articles?limit=12&withHero=1";
  const { items, stories } = await (await handlePublicRoute(new Request(base + path), { DB: db }, new URL(base + path))).json();
  assert.deepEqual(items[0].story, { id: story.id, name: story.name });
  assert.equal(items[1].story, null);
  assert.deepEqual(stories.map(s => s.id), STORIES.filter(s => !s.archived).map(s => s.id));
  assert.ok(stories.every(s => s.name.uk && s.langs.includes("uk")));
});

test("news feed: the Following row sits under the lead story on the front page only", () => {
  const a = { slug: "other", title: "Т", body_md: "Текст", tags: '["Новини"]', published_at: "2026-12-23T05:00:00Z" };
  const html = renderHomepage({ articles: [a, { ...a, slug: "second" }], lang: "en", baseUrl: base });
  const row = html.match(/<\/article><nav class="stories-row"[^]*?<\/nav><\/div>/)[0];
  const active = STORIES.filter(s => !s.archived);
  assert.equal((row.match(/story-badge"/g) || []).length, active.length);
  for (const s of active) assert.ok(row.includes(`href="/en/siuzhet/${s.id}/"`));
  assert.doesNotMatch(renderHomepage({ articles: [a], lang: "uk", activeTag: "Новини", baseUrl: base }), /stories-row/);
});

test("Following row: a language shows a storyline once three of its stories are translated", async () => {
  const list = (n) => rows.map((r, i) => ({ ...r, title_de: i < n ? `Beitrag ${i}` : null }));
  const langs = async (n) => (await followedStories(fakeDb(list(n)))).find(s => s.id === story.id).langs;
  assert.deepEqual(await langs(2), ["uk", "en", "crh"]);
  assert.deepEqual(await langs(3), ["uk", "en", "crh", "de"]);
  const a = { slug: "other", title: "Т", title_ja: "見出し", body_md: "Текст", tags: '["Новини"]', published_at: "2026-12-23T05:00:00Z" };
  assert.doesNotMatch(renderHomepage({ articles: [a], stories: [], lang: "ja", baseUrl: base }), /stories-row|feed-lead-col/);
});
