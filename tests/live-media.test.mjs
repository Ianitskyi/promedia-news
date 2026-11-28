import test from "node:test";
import assert from "node:assert/strict";
import { coverMotions, coverVideoUrl, liveClasses, isVideoUrl, markdownToHtml } from "../src/lib/markdown.js";
import { renderArticlePage } from "../src/lib/render.js";

test("cover motions: only known effects, stable order, string or array", () => {
  assert.deepEqual(coverMotions({ motion: "glint+zoom" }), ["zoom", "glint"]);
  assert.deepEqual(coverMotions({ motion: ["shimmer", "wink", "zoom"] }), ["zoom", "shimmer"]);
  assert.deepEqual(coverMotions({}), []);
  assert.equal(liveClasses({ motion: "zoom+glint" }), " pm-live pm-live--zoom pm-live--glint");
  assert.equal(liveClasses({ motion: "wave" }), "");
});

test("video cover accepts only same-site or https mp4/webm", () => {
  assert.equal(coverVideoUrl({ video: "/img/news/a-loop.mp4" }), "/img/news/a-loop.mp4");
  assert.equal(coverVideoUrl({ video: "/img-storage/articles/0b1c-2d.webm" }), "/img-storage/articles/0b1c-2d.webm");
  assert.equal(coverVideoUrl({ video: "javascript:alert(1)//.mp4" }), "");
  assert.equal(coverVideoUrl({ video: "/img/news/a.gif" }), "");
  assert.equal(isVideoUrl('/img/news/x".mp4'), false);
});

test("[loop] in text is a muted autoplay-on-screen video with caption, [video] has controls", () => {
  const loop = markdownToHtml("[loop](/img/news/protest-loop.mp4)\n*Мітинг у Тбілісі. Відео: Civil.ge.*");
  assert.match(loop, /<figure class="article-video">/);
  assert.match(loop, /muted loop playsinline preload="none" data-pm-autoplay/);
  assert.match(loop, /data-pm-video-toggle/);
  assert.match(loop, /<figcaption class="article-caption">Мітинг у Тбілісі/);
  const video = markdownToHtml("[video](https://cdn.example.org/interview.mp4)");
  assert.match(video, /<video class="article-video-el" controls preload="metadata" playsinline src="https:\/\/cdn\.example\.org\/interview\.mp4">/);
  assert.doesNotMatch(markdownToHtml("[video](/img/news/x.exe)"), /<video/);
});

function article(meta) {
  return {
    id: 1, slug: "test", title: "Тест", excerpt: "Опис", body_md: "Текст.", tags: "[]", status: "published",
    published_at: "2026-11-29T10:00:00Z", updated_at: "2026-11-29T10:00:00Z", author_name: "Редакція",
    cover_image_url: "/img/news/tramp-media-cover.jpg", cover_crop_data: JSON.stringify(meta)
  };
}

test("article page: live photo frame keeps the image itself unchanged", () => {
  const html = renderArticlePage({ article: article({ motion: "zoom+glint", caption: { uk: "Підпис. Фото: X." } }), lang: "uk", baseUrl: "https://news.promedia.report" });
  assert.match(html, /<span class="pm-live-frame pm-live-frame--article pm-live pm-live--zoom pm-live--glint"><img class="article-cover" src="\/img\/news\/tramp-media-cover\.jpg"/);
  assert.match(html, /og:image" content="[^"]*tramp-media-cover\.jpg/);
});

test("article page: video cover uses the photo as poster", () => {
  const html = renderArticlePage({ article: article({ video: "/img/news/x-loop.mp4" }), lang: "uk", baseUrl: "https://news.promedia.report" });
  assert.match(html, /<video class="article-cover" src="\/img\/news\/x-loop\.mp4" poster="\/img\/news\/tramp-media-cover\.jpg"/);
});

test("animated photo gets a visible badge in every language", () => {
  for (const [lang, label] of [["uk", "Анімоване фото"], ["en", "Animated photo"], ["de", "Animiertes Foto"]]) {
    const html = renderArticlePage({ article: article({ video: "/img/news/x-loop.mp4", animated: true }), lang, baseUrl: "https://news.promedia.report" });
    assert.match(html, new RegExp(`<span class="pm-animated-badge">${label}</span>`));
  }
  const plain = renderArticlePage({ article: article({ video: "/img/news/x-loop.mp4" }), lang: "uk", baseUrl: "https://news.promedia.report" });
  assert.doesNotMatch(plain, /pm-animated-badge/);
});
