import test from "node:test";
import assert from "node:assert/strict";
import { PRACTICE_TOPICS, renderArticlePage, renderHomepage } from "../src/lib/render.js";

const baseUrl = "https://news.promedia.report";
const article = {slug:"demo", title:"Тест", body_md:"Текст", tags:'["ШІ","автоматизація"]', published_at:"2026-11-01T10:00:00Z"};
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);

test("Localized topic metadata and article links across editions", () => {
  for (const lang of ["uk","en","crh","de","fr","pl"]) {
    const prefix = lang === "uk" ? "" : "/" + lang;
    for (const topic of PRACTICE_TOPICS) {
      const html = renderHomepage({articles:[article], lang, baseUrl, activeTopic:topic.id});
      const data = schema(html);
      assert.equal(data["@type"],"CollectionPage");
      assert.equal(data.name,topic.labels[lang]);
      assert.equal(data.inLanguage,lang);
      assert.equal(data.url,baseUrl+prefix+"/?topic="+topic.id);
      assert.equal(data.mainEntity.itemListElement[0].url,baseUrl+prefix+"/article/demo");
      assert.ok(html.includes(data.description));
    }
    const story = renderArticlePage({article,lang,baseUrl});
    assert.equal(story.split('href="'+prefix+'/?topic=technology"').length,2);
    assert.ok(!story.includes("?topic=money"));
  }
});

test("A matching social cover comes first, a stale one is excluded", () => {
  for (const src of ["/current.jpg","/old.jpg"]) {
    const cover = {cover_image_url:"/current.jpg",cover_crop_data:{og:{url:"/img/social/demo.jpg",signature:"v4|"+src+"|50|50"}}};
    const data = schema(renderArticlePage({article:{...article,...cover},lang:"uk",baseUrl}));
    const expected = [baseUrl+"/current.jpg"];
    if (src === "/current.jpg") expected.unshift(baseUrl+"/img/social/demo.jpg");
    assert.deepEqual(data.image,expected);
  }
});
