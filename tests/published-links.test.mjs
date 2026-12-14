import { test } from "node:test";
import assert from "node:assert/strict";
import { filterMentions, relatedProfiles } from "../shared/published-links.mjs";
import { handlePublicRoute } from "../src/routes/public.js";
import { renderArticlePage } from "../src/lib/render.js";

test("Only published co-mentions link to other known profiles, ranked and deduplicated", () => {
  const map = new Map([["me", ["a", "b", "draft"].map(slug => ({slug}))]]);
  filterMentions(map, new Set(["a","b"]));
  const index = {a:["me","x","x","y","missing"],b:["y"],draft:["z"]};
  const profiles = new Map(["x","y","z","me"].map(slug => [slug,{slug}]));
  assert.deepEqual(relatedProfiles(map.get("me"),index,profiles,"me").map(p => p.slug), ["y","x"]);
});

test("Article editions link only to complete translations and the local archive", () => {
  const article = {slug:"demo",tags:"[]",title:"Тест",body_md:"OK",title_en:"Test",body_md_en:"Test",title_de:"Titel",published_at:"2026-12-01"};
  const html = renderArticlePage({article,lang:"uk",baseUrl:"https://news.promedia.report"});
  const links = html.split('article-editions">')[1].split("</p>")[0];
  assert.match(links, /href="\/en\/article\/demo"/);
  assert.doesNotMatch(links, /de\/article/);
  assert.match(links, /href="\/archive\/"/);
});

test("Legacy paths preserve language and query and never redirect an unknown article", async () => {
  const DB = {prepare: () => ({bind: slug => ({first: async () => slug === "demo" ? {slug} : null})})};
  const origin = "https://news.promedia.report";
  for (const [path, expected] of [["/uk/article/demo",""],["/article/demo.html",""],["/en/article/demo/","/en"],["/article/demo/?lang=en","/en"],["/article/missing/",null]]) {
    const url = new URL(path + (path.includes("?") ? "&" : "?") + "ref=test",origin);
    const res = await handlePublicRoute(new Request(url),{DB},url);
    assert.equal(res.status, expected === null ? 404 : 301);
    assert.equal(res.headers.get("location"),expected === null ? null : origin + expected + "/article/demo?ref=test");
  }
});
