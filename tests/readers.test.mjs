import test from "node:test";
import assert from "node:assert/strict";
import { computeRank, initialCommentStatus, validateComment, validateDisplayName, cappedAmount, DAILY_COIN_CAP, rankLabel } from "../src/lib/readers.js";
import { buildAuthorizeUrl, verifyIdToken, safeReturnTo, readSessionToken, hasReaderSession, readerAuthConfig, b64url, sessionCookie, sha256b64url } from "../src/lib/readerAuth.js";

test("ranks: reader → intern after first approved comment → reporter at thresholds", () => {
  assert.equal(computeRank({}), "reader");
  assert.equal(computeRank({ approvedComments: 1 }), "intern");
  assert.equal(computeRank({ approvedComments: 5, coins: 99 }), "intern");
  assert.equal(computeRank({ approvedComments: 5, coins: 100 }), "reporter");
  assert.equal(computeRank({ approvedComments: 9, coins: 300, rejectedLast30: 1 }), "intern");
  assert.equal(rankLabel("reporter"), "Репортер");
});

test("premoderation: only reporters skip it; blocked readers cannot comment", () => {
  assert.equal(initialCommentStatus("reader"), "pending");
  assert.equal(initialCommentStatus("intern"), "pending");
  assert.equal(initialCommentStatus("reporter"), "approved");
  assert.equal(initialCommentStatus("reporter", { blocked: true }), null);
});

test("comment validation trims, strips control chars, limits length", () => {
  assert.deepEqual(validateComment("  Добре \u0007 написано  "), { ok: true, body: "Добре  написано" });
  assert.equal(validateComment("a").ok, false);
  assert.equal(validateComment("x".repeat(2001)).error, "too_long");
  assert.equal(validateComment("a\n\n\n\nb").body, "a\n\nb");
  assert.equal(validateComment(null).ok, false);
});

test("display names: no links, no staff-looking names", () => {
  assert.equal(validateDisplayName("Олена К.").ok, true);
  assert.equal(validateDisplayName("Редакція ПроМедіа").ok, false);
  assert.equal(validateDisplayName("admin").ok, false);
  assert.equal(validateDisplayName("http://x.y").ok, false);
  assert.equal(validateDisplayName("я").ok, false);
});

test("daily coin cap", () => {
  assert.equal(cappedAmount(10, 0), 10);
  assert.equal(cappedAmount(10, DAILY_COIN_CAP - 4), 4);
  assert.equal(cappedAmount(10, DAILY_COIN_CAP), 0);
});

test("returnTo accepts only same-site relative paths", () => {
  assert.equal(safeReturnTo("/uk/news/x"), "/uk/news/x");
  assert.equal(safeReturnTo("//evil.example"), "/");
  assert.equal(safeReturnTo("https://evil.example"), "/");
  assert.equal(safeReturnTo("/\\evil"), "/");
});

test("config is off unless explicitly enabled with all values", () => {
  assert.equal(readerAuthConfig({}).ready, false);
  const full = { READER_ACCOUNTS_ENABLED: "true", READER_AUTH_ISSUER: "https://x.supabase.co/auth/v1/", READER_OAUTH_CLIENT_ID: "c", READER_OAUTH_CLIENT_SECRET: "s", READER_OAUTH_REDIRECT_URI: "https://news.promedia.report/auth/callback" };
  assert.equal(readerAuthConfig(full).ready, true);
  assert.equal(readerAuthConfig(full).issuer, "https://x.supabase.co/auth/v1");
  assert.equal(readerAuthConfig({ ...full, READER_ACCOUNTS_ENABLED: "false" }).ready, false);
});

test("authorize URL carries PKCE S256, state, minimal scopes", async () => {
  const cfg = { issuer: "https://acc.example/auth/v1", clientId: "cid", redirectUri: "https://news.example/auth/callback" };
  const url = new URL(await buildAuthorizeUrl(cfg, { state: "st", codeVerifier: "verifier-123" }));
  assert.equal(url.origin + url.pathname, "https://acc.example/auth/v1/oauth/authorize");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("code_challenge"), await sha256b64url("verifier-123"));
  assert.equal(url.searchParams.get("scope"), "openid email profile");
  assert.equal(url.searchParams.get("state"), "st");
});

test("session cookie: HttpOnly, Secure, host-only; parsing", () => {
  const c = sessionCookie("A".repeat(43));
  assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.doesNotMatch(c, /Domain=/);
  const req = new Request("https://n.example/", { headers: { cookie: `x=1; pm_reader=${"A".repeat(43)}` } });
  assert.equal(readSessionToken(req), "A".repeat(43));
  assert.equal(hasReaderSession(new Request("https://n.example/")), false);
});

// ---- ID token verification with a real ES256 key ----
async function makeIdToken(claims, { kid = "k1", alg = "ES256", keyPair } = {}) {
  const enc = new TextEncoder();
  const head = b64url(enc.encode(JSON.stringify({ alg, kid, typ: "JWT" })));
  const body = b64url(enc.encode(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keyPair.privateKey, enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}

test("ID token: valid ES256 token passes; wrong aud/iss/expired/forged fail", async () => {
  const keyPair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const other = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const jwks = async () => ({ keys: [{ ...pub, kid: "k1" }] });
  const cfg = { issuer: "https://acc.example/auth/v1", clientId: "cid" };
  const now = Date.now(); const sec = Math.floor(now / 1000);
  const good = { iss: cfg.issuer, aud: "cid", sub: "8f2b6a3c-1d4e-4f5a-9b6c-7d8e9f0a1b2c", email: "r@example.test", exp: sec + 300, iat: sec };

  const ok = await verifyIdToken(await makeIdToken(good, { keyPair }), cfg, jwks, now);
  assert.equal(ok.sub, good.sub); assert.equal(ok.email, "r@example.test");

  await assert.rejects(verifyIdToken(await makeIdToken({ ...good, aud: "other" }, { keyPair }), cfg, jwks, now), /aud/);
  await assert.rejects(verifyIdToken(await makeIdToken({ ...good, iss: "https://evil/auth/v1" }, { keyPair }), cfg, jwks, now), /iss/);
  await assert.rejects(verifyIdToken(await makeIdToken({ ...good, exp: sec - 3600 }, { keyPair }), cfg, jwks, now), /exp/);
  await assert.rejects(verifyIdToken(await makeIdToken(good, { keyPair: other }), cfg, jwks, now), /signature/);
  await assert.rejects(verifyIdToken(await makeIdToken(good, { keyPair, kid: "nope" }), cfg, jwks, now), /kid/);
  await assert.rejects(verifyIdToken(await makeIdToken(good, { keyPair, alg: "HS256" }), cfg, jwks, now), /alg/);
});
