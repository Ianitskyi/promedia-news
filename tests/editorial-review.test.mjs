import test from "node:test";
import assert from "node:assert/strict";
import { REVIEW_SCHEMA, reviewModels, reviewPlan, reviewInstructions, handleEditorialReview } from "../src/lib/editorialReview.js";
import { renderReviewMd, validateResult } from "../scripts/lib/review-format.mjs";

function strictOk(s) {
  if (s.type === "object") {
    assert.equal(s.additionalProperties, false);
    assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort());
    Object.values(s.properties).forEach(strictOk);
  } else if (s.type === "array") strictOk(s.items);
}

test("review schema is valid for OpenAI strict mode", () => strictOk(REVIEW_SCHEMA));

test("economy plan: search only when a source text is missing (13.12.2026)", () => {
  const withTexts = "\n<!-- SOURCE-TEXTS -->\n### Джерело 1: https://x\n\nтекст";
  const news = reviewPlan({}, "---\nkind: news\npass: 1\n---\n" + withTexts);
  assert.deepEqual([news.models[0], news.searches, news.effort], ["gpt-6-luna", 0, "low"]);
  const newsMissing = reviewPlan({}, "---\nkind: news\npass: 1\n---\n" + withTexts + "\n(текст не отримано: HTTP 403)");
  assert.equal(newsMissing.searches, 2);
  assert.equal(reviewPlan({}, "---\nkind: news\npass: 1\n---\nбез джерел").searches, 2);
  const a1 = reviewPlan({}, "---\nkind: article\npass: 1\n---\n" + withTexts);
  assert.deepEqual([a1.models[0], a1.searches], ["gpt-5.4-mini", 0]);
  const a3 = reviewPlan({}, "---\nkind: article\npass: 3\n---\n");
  assert.deepEqual([a3.models[0], a3.searches], ["gpt-5.4-nano", 0]);
  assert.equal(reviewModels({ OPENAI_REVIEW_MODEL_NEWS: "x" }, "kind: news")[0], "x");
});

test("instructions forbid AI-generated images and include house rules", () => {
  const t = reviewInstructions("ПРАВИЛО-123");
  assert.match(t, /ПРАВИЛО-123/);
  assert.match(t, /генерувати зображення/);
});

test("endpoint rejects paths outside reviews/requests and bad commits", async () => {
  const env = { OPENAI_API_KEY: "k", DB: { prepare: () => ({ run: async () => {}, bind: () => ({ first: async () => null, run: async () => {} }) }) } };
  const call = (body) => handleEditorialReview(new Request("https://x/api/editorial-review", { method: "POST", body: JSON.stringify(body) }), env, new URL("https://x/api/editorial-review"));
  assert.equal((await call({ path: "content/articles/a.json", commit: "a".repeat(40) })).status, 400);
  assert.equal((await call({ path: "reviews/requests/a-p1.md", commit: "main" })).status, 400);
  assert.equal((await call({ path: "reviews/requests/../x.md", commit: "a".repeat(40) })).status, 400);
  assert.equal(await handleEditorialReview(new Request("https://x/other"), env, new URL("https://x/other")), null);
});

test("report renders and validates", () => {
  const result = { verdict: "minor_fixes", summary: "S", factCheck: [{ claim: "C", status: "wrong", evidence: "E", sourceUrl: "u", fix: "F" }],
    plagiarism: [], style: [], houseRules: [], presentation: [], headlineOptions: ["H"], illustration: [{ type: "video", what: "W", whereInText: "P", sourceHint: "" }] };
  assert.equal(validateResult(result), "");
  assert.notEqual(validateResult({ verdict: "ok" }), "");
  const md = renderReviewMd({ slug: "s", pass: 1, reviewer: "chatgpt", result });
  assert.match(md, /❌ C/);
  assert.match(md, /Варіанти заголовка/);
});

import { estimateCost, logAiUsage } from "../src/lib/aiUsage.js";

test("AI cost estimate counts tokens and web searches", () => {
  const e = estimateCost({ model: "gpt-5-mini-2025-08-07", usage: { input_tokens: 1_000_000, input_tokens_details: { cached_tokens: 0 }, output_tokens: 100_000 },
    output: [{ type: "web_search_call" }, { type: "web_search_call" }, { type: "message" }] });
  assert.equal(e.searches, 2);
  assert.ok(Math.abs(e.cost - (0.25 + 0.2 + 0.02)) < 1e-9);
});

test("usage logging never throws", async () => {
  await logAiUsage({ DB: { prepare: () => { throw new Error("db down"); } } }, "x", { usage: {} });
  await logAiUsage({}, "x", null);
});

test("fillMissingSources: Worker довантажує джерела, які скрипт не отримав", async () => {
  const { fillMissingSources, sourcesMissing } = await import("../src/lib/editorialReview.js");
  const body = "<html><body><article>" + "<p>OnlyFans paid creators $5.80 billion in fiscal 2024.</p>".repeat(20) + "</article></body></html>";
  const fetcher = async url => url.includes("ok.example")
    ? new Response(body, { headers: { "content-type": "text/html" } })
    : new Response("nope", { status: 403 });
  const text = "чернетка\n\n<!-- SOURCE-TEXTS -->\n## ТЕКСТИ ДЖЕРЕЛ\n\n### Джерело 1: https://ok.example/a\n(текст не отримано: HTTP 403; за потреби перевір вебпошуком)\n\n### Джерело 2: https://bad.example/b\n(текст не отримано: таймаут; за потреби перевір вебпошуком)";
  const r = await fillMissingSources(text, fetcher);
  assert.equal(r.filled, 1);
  assert.match(r.text, /### Джерело 1: https:\/\/ok\.example\/a\n\nOnlyFans paid creators/);
  assert.match(r.text, /### Джерело 2: https:\/\/bad\.example\/b\n\(текст не отримано: таймаут/);
  assert.equal(sourcesMissing(r.text), true);
  const none = await fillMissingSources("без джерел", fetcher);
  assert.equal(none.filled, 0);
});
