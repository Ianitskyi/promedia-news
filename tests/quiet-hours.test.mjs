import test from "node:test";
import assert from "node:assert/strict";
import { isSocialQuietTime } from "../src/lib/quietHours.js";
import { runSocialAutopost } from "../src/lib/socialPost.js";
import { runThreadsAutopost } from "../src/lib/threads.js";

test("тиха пора: 20:00–08:00 за Києвом (взимку UTC+2, влітку UTC+3)", () => {
  assert.equal(isSocialQuietTime(new Date("2026-12-08T17:59:00Z")), false); // 19:59 Київ
  assert.equal(isSocialQuietTime(new Date("2026-12-08T18:00:00Z")), true);  // 20:00
  assert.equal(isSocialQuietTime(new Date("2026-12-08T23:30:00Z")), true);  // 01:30
  assert.equal(isSocialQuietTime(new Date("2026-12-09T05:59:00Z")), true);  // 07:59
  assert.equal(isSocialQuietTime(new Date("2026-12-09T06:00:00Z")), false); // 08:00
  assert.equal(isSocialQuietTime(new Date("2026-07-01T17:00:00Z")), true);  // 20:00 літнього часу
  assert.equal(isSocialQuietTime(new Date("2026-07-01T16:59:00Z")), false); // 19:59 літнього часу
});

test("уночі мережі нічого не роблять, навіть не звертаються до бази", async () => {
  const night = new Date("2026-12-08T21:00:00Z");
  const env = { DB: null, TELEGRAM_BOT_TOKEN: "t", BLUESKY_HANDLE: "h", BLUESKY_APP_PASSWORD: "p", THREADS_ACCESS_TOKEN: "x" };
  assert.deepEqual(await runSocialAutopost(env, night), { skipped: "quiet_hours" });
  assert.deepEqual(await runThreadsAutopost(env, night), { skipped: "quiet_hours" });
});
