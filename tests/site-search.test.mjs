import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { stem, parseQuery, ftsExpression, highlight, snippet } from "../src/lib/searchText.js";
import { updateSearchIndex } from "../src/lib/searchIndex.js";
import { search, searchParams } from "../src/lib/searchQuery.js";
import { handleSearchRoute, renderSearchPage, tooMany } from "../src/routes/search.js";

function d1() {
  const raw = new DatabaseSync(":memory:");
  const dir = new URL("../migrations/", import.meta.url);
  const pick = readdirSync(dir).filter(f => /^(0001|0006|0008|0009|0010|0011|0013|0034|0037|0038|0041|0048)_/.test(f)).sort();
  for (const f of pick) raw.exec(readFileSync(new URL(f, dir), "utf8"));
  const prepare = sql => { let a = []; const s = {
    bind: (...x) => { a = x; return s; }, all: async () => ({ results: raw.prepare(sql).all(...a) }),
    first: async () => raw.prepare(sql).get(...a) ?? null, run: async () => raw.prepare(sql).run(...a) }; return s; };
  return { raw, prepare, batch: async list => { for (const s of list) await s.run(); } };
}
const params = (q, extra = {}) => ({ q, lang: "uk", section: "", period: "", from: "", to: "", page: 1, ...extra });
const titles = r => r.items.map(i => i.title.map(p => p.text).join(""));

async function setup() {
  const db = d1();
  db.raw.exec(`INSERT INTO users (email,password_hash,name,role) VALUES ('e@example.test','x','E','author');
    INSERT INTO articles (slug,title,excerpt,body_md,title_en,title_ja,body_md_ja,tags,status,published_at,author_id) VALUES
    ('a1','Журналістка отримала премію','Лід','Текст про [Київ](https://example.test/taiemne).','Journalist wins award','記者が賞を受賞','ウクライナの記者','["Новини"]','published','2026-12-30T08:00:00.000Z',1),
    ('a2','Гранти для редакцій','Лід','П''ять редакцій у Києві.',NULL,NULL,NULL,'["Можливості"]','published','2026-06-01T08:00:00.000Z',1),
    ('d1','Секретна чернетка журналіста','','', 'Secret draft',NULL,NULL,'[]','draft',NULL,1);
    INSERT INTO projects (slug,title,publication_status,author_id) VALUES ('p1','Школа журналістики','published',1),('p2','Прихований проєкт журналіста','draft',1);`);
  await updateSearchIndex(db);
  return db;
}

test("search finds Ukrainian word forms, apostrophes and Japanese", async () => {
  const db = await setup();
  for (const q of ["журналістці", "Журналістка", "журналістами"]) assert.ok(titles(await search(db, params(q))).includes("Журналістка отримала премію"), q);
  for (const q of ["п'ять", "пʼять", "п’ять"]) assert.deepEqual(titles(await search(db, params(q))), ["Гранти для редакцій"], q);
  assert.equal((await search(db, params("Київ"))).items.length, 2);
  assert.equal((await search(db, params("記者", { lang: "ja" }))).items.length, 1);
  assert.equal((await search(db, params("taiemne"))).items.length, 0, "link addresses are not searchable");
});

test("drafts never appear, and an unpublished story disappears before reindexing", async () => {
  const db = await setup();
  for (const lang of ["uk", "en"]) for (const q of ["секретна", "secret", "прихований"]) assert.equal((await search(db, params(q, { lang }))).items.length, 0);
  assert.equal(db.raw.prepare("SELECT COUNT(*) n FROM search_docs WHERE slug IN ('d1','p2')").get().n, 0);
  db.raw.exec("UPDATE articles SET status = 'draft' WHERE slug = 'a1'");
  assert.ok(!titles(await search(db, params("премію"))).length);
  assert.equal((await updateSearchIndex(db)).removed, 3);
  db.raw.exec("UPDATE articles SET deleted_at = '2027-01-01' WHERE slug = 'a2'");
  assert.equal((await search(db, params("гранти"))).items.length, 0);
});

test("only changed stories are reindexed", async () => {
  const db = await setup();
  assert.deepEqual(await updateSearchIndex(db), { indexed: 0, removed: 0 });
  db.raw.exec("UPDATE articles SET title = 'Стипендії', updated_at = '2030-01-01' WHERE slug = 'a2'");
  assert.equal((await updateSearchIndex(db)).indexed, 1);
  assert.deepEqual(titles(await search(db, params("стипендія"))), ["Стипендії"]);
});

test("filters by section, period and language", async () => {
  const db = await setup(), now = new Date("2027-01-01T00:00:00Z");
  assert.equal((await search(db, params("редакцій", { section: "opportunities" }), now)).items.length, 1);
  assert.equal((await search(db, params("редакцій", { section: "news" }), now)).items.length, 0);
  assert.equal((await search(db, params("редакцій", { period: "month" }), now)).items.length, 0);
  assert.deepEqual((await search(db, params("журналістика", { section: "projects" }), now)).items.map(i => i.kind), ["project"]);
  assert.match((await search(db, params("award", { lang: "en" }), now)).items[0].url, /\/en\/article\/a1$/);
});

test("queries cannot inject FTS syntax or HTML", async () => {
  const db = await setup();
  for (const q of ['" OR *', "meta:langen", "NEAR(a b)", "' OR 1=1 --", ")("]) await search(db, params(q));
  assert.doesNotMatch(ftsExpression(parseQuery('a"b) OR (c*'), "uk"), /b\)/);
  const url = new URL('https://news.promedia.report/search/?q=' + encodeURIComponent('"><script>alert(1)</script>'));
  const res = await handleSearchRoute(new Request(url), { DB: db }, url), html = await res.text();
  assert.doesNotMatch(html, /<script>alert/);
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex");
  assert.doesNotMatch(html, /promedia-analytics\.js/, "queries must not reach analytics");
});

test("search page renders in every language and the address is canonical", async () => {
  for (const lang of ["uk", "en", "crh", "de", "pl", "fr", "ja"]) {
    const html = renderSearchPage(lang, params("x", { lang }), { items: [], profiles: [] });
    assert.doesNotMatch(html, /undefined/, lang);
  }
  const u = new URL("https://projects.promedia.report/en/search/?q=a");
  assert.equal((await handleSearchRoute(new Request(u), {}, u)).headers.get("Location"), "https://news.promedia.report/en/search/?q=a");
  assert.equal(searchParams(new URL("https://x.test/?section=zzz&lang=xx&page=-4"), "de").lang, "de");
});

test("highlighting, snippet and the request limit", () => {
  assert.equal(stem("журналістці"), stem("журналістка"));
  const t = parseQuery("мовник");
  assert.deepEqual(highlight("Суспільний мовника", t), [{ text: "Суспільний ", hit: false }, { text: "мовника", hit: true }]);
  assert.ok(snippet("Лід", "слово ".repeat(100) + "мовник тут", t).some(p => p.hit));
  let last; for (let i = 0; i < 41; i++) last = tooMany("192.0.2.1", 1000);
  assert.equal(last, true); assert.equal(tooMany("192.0.2.1", 62000), false);
});

test("г and ґ are the same letter for the reader", async () => {
  const db = await setup();
  db.raw.exec(`INSERT INTO articles (slug,title,excerpt,body_md,tags,status,published_at,author_id) VALUES
    ('g1','Премія Ґонґадзе','Лід','Текст','[]','published','2026-12-29T08:00:00.000Z',1),
    ('g2','Газета про Гонгадзе','Лід','Агрегатор','[]','published','2026-12-28T08:00:00.000Z',1)`);
  await updateSearchIndex(db);
  for (const q of ["Гонгадзе", "Ґонґадзе", "Гонґадзе", "ґонгадзе"]) {
    const found = await search(db, params(q));
    assert.equal(found.items.length, 2, q);
    assert.ok(found.items.every(i => i.title.some(p => p.hit)), `${q}: highlighted`);
    assert.ok(found.profiles.some(p => p.name === "Георгій Ґонґадзе"), `${q}: profile`);
  }
  assert.equal((await search(db, params("ґазета"))).items.length, 1);
  assert.equal((await search(db, params("премія Гонгадзе"))).items.length, 1);
});

test("search finds pages of ProMedia network projects without touching the database", async () => {
  const { findPages } = await import("../src/lib/searchQuery.js");
  const names = q => findPages(parseQuery(q), "uk", 10).map(p => p.name);
  assert.equal(names("Прозоре Суспільне")[0], "Прозоре Суспільне");
  assert.ok(names("суспільного правління").includes("Прозоре Суспільне: Правління"));
  assert.ok(names("атлас штрафи").includes("Атлас медіа: штрафи"));
  assert.ok(names("вакансії").includes("Вакансії"));
  // Загальне слово з описів не тягне у видачу всі сторінки.
  assert.ok(findPages(parseQuery("медіа"), "uk", 50).length < 12);
  // «Видатки бюджетів на медіа» ще не презентовано — у пошуку їх немає.
  assert.ok(!JSON.stringify(findPages(parseQuery("видатки бюджетів"), "uk", 50)).includes("budgets.promedia.report"));
  assert.equal(findPages(parseQuery("atlas"), "en")[0].url, "https://atlas.promedia.report/en/");
  const db = await setup();
  const r = await search(db, params("суспільне"));
  assert.ok(r.profiles.some(p => p.kind === "page" && p.url === "https://opensuspilne.promedia.report/"));
  assert.equal((await search(db, params("суспільне", { section: "news" }))).profiles.length, 0);
});

test("search finds Atlas media cards and university pages by name only, at most three", async () => {
  const { findCatalog } = await import("../src/lib/searchQuery.js");
  const find = (q, lang = "uk") => findCatalog(parseQuery(q), lang);
  const uni = find("Каразіна");
  assert.equal(uni[0].kind, "university");
  assert.equal(uni[0].url, "https://ratings.promedia.report/university/karazin/");
  const media = find("Радіо Байрактар");
  assert.equal(media[0].name, "Радіо Байрактар");
  assert.match(media[0].url, /^https:\/\/atlas\.promedia\.report\/media\/atlas-[0-9a-f]+$/);
  assert.match(find("Радіо Байрактар", "en")[0].url, /^https:\/\/atlas\.promedia\.report\/en\/media\//);
  assert.ok(find("новини").length <= 3);
  // Загальне слово не витягує випадкові картки: лише ту, назва якої і є запитом.
  assert.equal(find("київ").length, 0);
  assert.equal(find("радіо").length, 0);
  assert.equal(find("фокус")[0].name, "ФОКУС");
  assert.equal(find("зовсімнемаєтакогослова").length, 0);
  // У картці лише назва, примітка й адреса — жодних контактів чи власників.
  assert.deepEqual(Object.keys(media[0]).sort(), ["kind", "name", "note", "url"]);
});
