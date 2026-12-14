import test from "node:test";
import assert from "node:assert/strict";
import { renderArticlePage, renderHomepage } from "../src/lib/render.js";

const baseUrl = "https://news.promedia.report";
const article = {slug:"demo",title:"Тест",body_md:"Текст",cover_image_url:"/cover.jpg",tags:JSON.stringify(["Ольга Руденко","CNN","CNN"]),published_at:"2026-11-01T12:00:00Z"};
test("Tagged profiles share identifiers across editions and only the lead image gets high priority", () => {
  for (const lang of ["uk","en","crh","de","pl","fr"]) {
    const html = renderArticlePage({article,lang,baseUrl});
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(data.mentions.length,2);
    const prefix = lang === "uk" ? "" : lang === "crh" ? "/crh" : "/en";
    assert.equal(data.mentions[0]["@id"],"https://people.promedia.report/olha-rudenko/#person");
    assert.equal(data.mentions[0].url,"https://people.promedia.report"+prefix+"/olha-rudenko/");
    assert.equal(data.mentions[1].url,"https://brands.promedia.report"+prefix+"/cnn/");
    assert.equal(data.author["@type"],"Organization");
    assert.equal(html.split('fetchpriority="high"').length,2);
    assert.ok(html.indexOf('rel="stylesheet"') < html.indexOf('application/ld+json'));
  }
  const front=renderHomepage({articles:[article,{...article,slug:"more"}],baseUrl,lang:"uk"});
  assert.equal(front.split('fetchpriority="high"').length,2);
});
