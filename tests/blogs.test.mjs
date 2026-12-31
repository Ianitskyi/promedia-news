import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { BLOG_AUTHORS, BLOG_NAV_MIN, BLOG_TAG } from "../src/data/blogs.js";
import { handlePublicRoute } from "../src/routes/public.js";
import { renderArticlePage, renderHomepage } from "../src/lib/render.js";
import { lintArticle } from "../src/lib/articleLint.js";

const LANGS = ["uk", "en", "crh", "de", "pl", "fr", "ja"];
const base = "https://news.promedia.report";
const real = [...BLOG_AUTHORS];

const make = (id, posts, extra = {}) => ({ id, name: { uk: `Ім'я ${id}`, en: `Name ${id}`, crh: `Name ${id}` }, role: { uk: "редакторка, Полтава", en: "editor, Poltava", crh: "muarrir, Poltava" },
  bio: { uk: "Пише про редакцію", en: "Writes about the newsroom", crh: "Redaktsiya aqqında yaza" }, photo: `/img/blogs/${id}.jpg`, female: true, dossier: null, posts, ...extra });
const withAuthors = async (list, fn) => {
  BLOG_AUTHORS.splice(0, BLOG_AUTHORS.length, ...list);
  try { await fn(); } finally { BLOG_AUTHORS.splice(0, BLOG_AUTHORS.length, ...real); }
};
const authors = [make("olha", [{ slug: "blog-1", replyTo: "novyna-1" }, { slug: "blog-2" }]), make("ivan", [{ slug: "blog-3" }], { female: false }), make("nova", [{ slug: "blog-draft" }])];

const COLS = ["slug", ...["title", "excerpt"].flatMap(f => [f, ...LANGS.slice(1).map(l => `${f}_${l}`)]), "published_at", "status", "deleted_at"];
function fakeDb(rows) {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (id INTEGER PRIMARY KEY, ${COLS.map(c => `${c} TEXT`).join(", ")}); CREATE TABLE comments (article_id INTEGER, status TEXT)`);
  const add = db.prepare(`INSERT INTO articles (${COLS.join(",")}) VALUES (${COLS.map(() => "?").join(",")})`);
  rows.forEach(r => add.run(...COLS.map(c => ({ status: "published", excerpt: "Лід", ...r })[c] ?? null)));
  db.exec("INSERT INTO comments SELECT id, 'approved' FROM articles WHERE slug = 'blog-1'; INSERT INTO comments SELECT id, 'approved' FROM articles WHERE slug = 'blog-1'; INSERT INTO comments SELECT id, 'pending' FROM articles WHERE slug = 'blog-2'");
  return { prepare: sql => ({ bind: (...b) => ({ all: async () => ({ results: db.prepare(sql).all(...b) }) }) }) };
}
const rows = [
  { slug: "blog-1", title: "Перший допис", title_en: "First post", published_at: "2026-12-20T10:00:00Z" },
  { slug: "blog-2", title: "Другий допис", title_en: "Second post", published_at: "2026-12-22T10:00:00Z" },
  { slug: "blog-3", title: "Допис Івана", title_en: "Ivan's post", published_at: "2026-12-21T10:00:00Z" },
  { slug: "blog-draft", title: "Чернетка", title_en: "Draft", published_at: "2026-12-21T10:00:00Z", status: "draft" }
];
const get = (path) => handlePublicRoute(new Request(base + path), { DB: fakeDb(rows) }, new URL(base + path));
const news = (slug, i, extra = {}) => ({ id: i, slug, title: `Матеріал ${slug}`, tags: '["Новини"]', published_at: `2026-12-${28 - i}T10:00:00Z`, cover_image_url: "/img/news/x.jpg", ...extra });

test("registry: complete entries, a post belongs to one author", () => {
  const seen = new Set();
  for (const a of real) {
    assert.match(a.id, /^[a-z0-9-]+$/);
    for (const f of ["name", "role", "bio"]) for (const l of ["uk", "en", "crh"]) assert.ok(a[f][l], `${a.id}: ${f}.${l}`);
    for (const f of ["name", "role", "bio"]) for (const l of ["en", "crh"]) assert.doesNotMatch(a[f][l], /[а-яіїєґ]/i);
    assert.match(a.photo, /^\/img\//);
    for (const p of a.posts) { assert.ok(!seen.has(p.slug), p.slug); seen.add(p.slug); }
  }
});

test("without blogs nothing changes for readers", () => withAuthors([], async () => {
  const html = renderHomepage({ articles: [news("a", 0), news("b", 1)], lang: "uk", baseUrl: base });
  assert.doesNotMatch(html, /blog-card|feed-lead-item--blog|>Блоги</);
  assert.equal((await get("/blohy/olha/")).status, 404);
}));

test("feed: portrait card in the list and in the mosaic, never the lead story", () => withAuthors(authors, () => {
  const list = [news("blog-1", 0, { tags: '["Блоги"]' }), ...Array.from({ length: 11 }, (_, i) => news(`n${i}`, i + 1)), news("blog-3", 13, { tags: '["Блоги"]' })];
  const html = renderHomepage({ articles: list, lang: "uk", baseUrl: base });
  assert.match(html, /feed-lead-item--blog[^]*?\/img\/blogs\/olha\.jpg[^]*?Блог · редакторка, Полтава[^]*?Матеріал blog-1/);
  assert.match(html, /article-card blog-card[^]*?\/img\/blogs\/ivan\.jpg[^]*?Матеріал blog-3/);
  assert.doesNotMatch(html.match(/<h1 class="feed-lead-title[^]*?<\/h1>/)[0], /blog-/);
}));

test("«Блоги» chip appears from the first post, between «Ексклюзив» and «Пресрелізи»", () => {
  const page = () => renderHomepage({ articles: [news("a", 0)], lang: "uk", baseUrl: base });
  const chip = /category-link[^>]*tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8/;
  withAuthors([make("empty", [])], () => assert.doesNotMatch(page(), chip));
  withAuthors([make("one", [{ slug: "m-0" }])], () => {
    const nav = page().match(/<nav class="category-nav"[^]*?<\/nav>/)[0];
    assert.match(nav, chip);
    assert.match(nav, />Ексклюзив<\/a><a[^>]*>Блоги<\/a><a[^>]*>Пресрелізи<\/a>/);
  });
});

test("post: author header instead of cover, note, author in metadata; reply links both ways", () => withAuthors(authors, () => {
  const post = { slug: "blog-1", title: "Перший допис", body_md: "Текст", tags: '["Блоги"]', cover_image_url: "/img/blogs/olha.jpg", published_at: "2026-12-20T10:00:00Z" };
  const html = renderArticlePage({ article: post, lang: "uk", baseUrl: base, blogLinks: [{ slug: "novyna-1", title: "Новина" }] });
  assert.match(html, /blog-byline" href="\/blohy\/olha\/"/);
  assert.doesNotMatch(html, /class="article-cover"/);
  assert.match(html, /Думка авторки може не збігатися/);
  assert.match(html, /Допис відповідає на новину<\/p><a href="\/article\/novyna-1">Новина/);
  assert.match(html, /"@type":\s*"BlogPosting"/);
  const back = renderArticlePage({ article: { ...post, slug: "novyna-1", tags: '["Новини"]' }, lang: "uk", baseUrl: base, blogLinks: [{ slug: "blog-1", title: "Перший допис" }] });
  assert.match(back, /Блог про цю новину<\/p><a href="\/article\/blog-1">Ім(&#39;|')я olha: Перший допис/);
  assert.match(back, /class="article-cover"/);
}));

test("author page: newest first, approved comments only, drafts and authors without posts hidden", () => withAuthors(authors, async () => {
  const res = await get("/blohy/olha/");
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.ok(html.indexOf("Другий допис") < html.indexOf("Перший допис"));
  assert.match(html, /2 коментарі/);
  assert.equal((html.match(/коментар/g) || []).length, 1);
  assert.match(html, /href="\/blohy\/ivan\/"/);
  assert.doesNotMatch(html, /blohy\/nova|Запропонувати блог/);
  assert.equal((await get("/blohy/nova/")).status, 404);
  assert.equal((await get("/blohy/olha")).status, 301);
  assert.equal((await get("/blohy/")).status, 302);
  assert.match(await (await get("/en/blohy/olha/")).text(), /First post/);
  assert.equal((await get("/pl/blohy/olha/")).headers.get("location"), `${base}/en/blohy/olha/`);
}));

test("linter: tag and registry go together, no big photo", () => withAuthors(authors, () => {
  const has = (a) => lintArticle(a).issues.some(i => i.rule === "blog");
  assert.equal(has({ slug: "blog-1", tags: [BLOG_TAG] }), false);
  assert.equal(has({ slug: "blog-1", tags: ["Новини"] }), true);
  assert.equal(has({ slug: "unknown", tags: [BLOG_TAG] }), true);
  assert.equal(has({ slug: "blog-1", tags: [BLOG_TAG], cardStyle: "hero" }), true);
  assert.equal(has({ slug: "unknown", tags: ["Новини"] }), false);
}));
