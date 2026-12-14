import test from "node:test";
import assert from "node:assert/strict";
import { handlePublicRoute } from "../src/routes/public.js";

test("/rules/ shows the approved community rules", async () => {
  const url = new URL("https://news.promedia.report/rules/");
  const res = await handlePublicRoute(new Request(url), {}, url);
  assert.equal(res.status, 200);
  const body = await res.text();
  assert.match(body, /Правила обговорень на ПроМедіа/);
  assert.match(body, /info@promedia\.report/);
  assert.match(body, /10 робочих днів/);
  assert.doesNotMatch(body, /andrii@|nastya@/);
});

test("/rules and language prefixes redirect to /rules/", async () => {
  for (const path of ["/rules", "/en/rules/", "/de/rules"]) {
    const url = new URL("https://news.promedia.report" + path + "?x=1");
    const res = await handlePublicRoute(new Request(url), {}, url);
    assert.equal(res.status, 301, path);
    assert.equal(res.headers.get("location"), "https://news.promedia.report/rules/?x=1");
  }
});
