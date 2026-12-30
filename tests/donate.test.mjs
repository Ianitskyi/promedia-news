import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { hmacMd5Hex, buildDonateParams, handleDonate, DONATE_MIN } from "../src/lib/donate.js";

test("HMAC-MD5 збігається з Node crypto", () => {
  for (const [k, m] of [["key", "The quick brown fox"], ["секрет", "ПроМедіа;500;UAH"], ["x".repeat(100), ""]]) {
    assert.equal(hmacMd5Hex(k, m), crypto.createHmac("md5", k).update(m).digest("hex"));
  }
});

test("підпис і щомісячні параметри", () => {
  const p = buildDonateParams({ merchant: "m", secret: "s", amount: 500, monthly: true, lang: "uk", now: Date.UTC(2026, 11, 29), ref: "R1" });
  const str = ["m", "promedia.report", "R1", p.orderDate, "500", "UAH", p.productName[0], "1", "500"].join(";");
  assert.equal(p.merchantSignature, crypto.createHmac("md5", "s").update(str).digest("hex"));
  assert.equal(p.regularMode, "monthly");
  assert.equal(p.dateNext, "29.01.2027");
  assert.equal(p.dateEnd, "29.12.2031");
  for (const k of ["regularBehavior", "regularMode", "regularAmount", "dateNext", "dateEnd", "regularOn"]) assert.ok(p[k], k);
  assert.equal(p.language, "UA");
  const once = buildDonateParams({ merchant: "m", secret: "s", amount: 1000, monthly: false, lang: "crh" });
  assert.equal(once.regularMode, undefined);
  assert.equal(once.language, "AUTO");
});

function req(body, origin = "https://news.promedia.report") {
  return new Request("https://news.promedia.report/api/donate", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
const url = new URL("https://news.promedia.report/api/donate");

test("endpoint: мінімум, origin, без ключа", async () => {
  const env = { WFP_SECRET_KEY: "s" };
  assert.equal((await handleDonate(req({ amount: DONATE_MIN - 1, email: "a@example.org" }), env, url)).status, 400);
  assert.equal((await handleDonate(req({ amount: 500, email: "a@example.org" }, "https://evil.example"), env, url)).status, 403);
  assert.equal((await handleDonate(req({ amount: 500, email: "a@example.org" }), {}, url)).status, 503);
  const ok = await handleDonate(req({ amount: 1000, monthly: true, lang: "en", email: "A@Example.org" }), env, url);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("Access-Control-Allow-Origin"), "https://news.promedia.report");
  const { params } = await ok.json();
  assert.equal(params.merchantAccount, "promedia_report");
  assert.equal(params.amount, "1000");
  assert.equal(params.clientEmail, "a@example.org");
  assert.equal((await handleDonate(req({ amount: 500 }), env, url)).status, 400, "без пошти не підписуємо");
  assert.equal(await handleDonate(req({}), env, new URL("https://news.promedia.report/api/other")), null);
});

test("CORS preflight повертає 204 без тіла", async () => {
  const r = await handleDonate(new Request("https://news.promedia.report/api/donate", { method: "OPTIONS", headers: { Origin: "https://promedia.report" } }), {}, url);
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://promedia.report");
});

test("річна підписка: 12 місяців, мінімум 5000", async () => {
  const p = buildDonateParams({ merchant: "m", secret: "s", amount: 10000, yearly: true, lang: "uk", now: Date.UTC(2026, 11, 30), ref: "PMDY-uk-1-a" });
  assert.equal(p.regularMode, "yearly");
  assert.equal(p.dateNext, "30.12.2027");
  assert.match(p.productName[0], /Щорічна/);
  const env = { WFP_SECRET_KEY: "s" };
  assert.equal((await handleDonate(req({ amount: 1000, period: "yearly", email: "a@example.org" }), env, url)).status, 400);
  const ok = await (await handleDonate(req({ amount: 5000, period: "yearly", email: "a@example.org" }), env, url)).json();
  assert.match(ok.params.orderReference, /^PMDY-/);
});
