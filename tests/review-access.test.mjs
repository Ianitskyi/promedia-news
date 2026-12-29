import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { isTrustedReviewRequest, REVIEW_AUDIENCE } from "../src/lib/githubOidc.js";
import { handleEditorialReview, isArticleRequest, isClaudeConflictNews } from "../src/lib/editorialReview.js";

const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const alg = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const good = await crypto.subtle.generateKey(alg, true, ["sign", "verify"]);
const evil = await crypto.subtle.generateKey(alg, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", good.publicKey)), kid: "k1" };
const fetcher = async () => new Response(JSON.stringify({ keys: [jwk] }));
const now = Date.now(), sec = Math.floor(now / 1000);
const claims = { iss: "https://token.actions.githubusercontent.com", aud: REVIEW_AUDIENCE, exp: sec + 300, nbf: sec - 10,
  repository: "Ianitskyi/promedia-news", event_name: "workflow_dispatch",
  workflow_ref: "Ianitskyi/promedia-news/.github/workflows/editorial-review.yml@refs/heads/main" };
async function check(change = {}, key = good.privateKey, header = { alg: "RS256", kid: "k1" }) {
  const body = `${b64(header)}.${b64({ ...claims, ...change })}`;
  const sig = Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body))).toString("base64url");
  return isTrustedReviewRequest(new Request("https://x", { headers: { Authorization: `Bearer ${body}.${sig}` } }), { fetcher, now });
}

test("review start: only our workflow on main is trusted", async () => {
  assert.equal(await check(), true);
  assert.equal(await check({}, evil.privateKey), false);
  assert.equal(await check({ repository: "stranger/promedia-news" }), false);
  assert.equal(await check({ workflow_ref: claims.workflow_ref.replace("main", "other") }), false);
  assert.equal(await check({ workflow_ref: "Ianitskyi/promedia-news/.github/workflows/x.yml@refs/heads/main" }), false);
  assert.equal(await check({ aud: "other" }), false);
  assert.equal(await check({ exp: sec - 600 }), false);
  assert.equal(await check({ event_name: "pull_request" }), false);
  assert.equal(await check({}, good.privateKey, { alg: "none", kid: "k1" }), false);
  assert.equal(await isTrustedReviewRequest(new Request("https://x"), { fetcher, now }), false);
});

test("review start without a token is refused before any OpenAI or GitHub call", async () => {
  const env = { OPENAI_API_KEY: "k", DB: { prepare: () => { throw new Error("не мало дійти до бази"); } } };
  const url = "https://x/api/editorial-review";
  const res = await handleEditorialReview(new Request(url, { method: "POST", body: "{}" }), env, new URL(url));
  assert.equal(res.status, 401);
});

test("ChatGPT reviews articles only", () => {
  assert.equal(isArticleRequest("---\nkind: article\npass: 1\nslug: a\n---\nтекст"), true);
  assert.equal(isArticleRequest("---\nkind: news\npass: 1\nslug: a\n---\nkind: article\n"), false);
  assert.equal(isArticleRequest("без шапки"), false);
  const r = spawnSync("node", ["scripts/editorial-review.mjs", "x.md", "--slug", "a", "--kind", "news"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /NEWS_BY_CLAUDE/);
});

test("новина про Claude чи Anthropic іде в ChatGPT лише з позначкою і згадкою в заголовку", () => {
  const req = (head, title) => `---\n${head}\npass: 2\nslug: a\n---\n# ${title}\n\nтекст`;
  assert.equal(isClaudeConflictNews(req("kind: news\nconflict: claude", "Користувачі Claude скасовують підписки")), true);
  assert.equal(isClaudeConflictNews(req("kind: news\nconflict: claude", "Інша новина")), false);
  assert.equal(isClaudeConflictNews(req("kind: news", "Користувачі Claude")), false);
  assert.equal(isClaudeConflictNews("---\nkind: news\n---\n# Claude\nconflict: claude\n"), false);
});
