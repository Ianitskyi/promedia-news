import test from "node:test";
import assert from "node:assert/strict";
import { briefReport, groupBrief } from "../pulse/brief.js";

const row = (eventName, eventCount, totalUsers, extra = {}) => ({ eventName, eventCount, totalUsers, ...extra });

test("Пульс рахує прослуховування BRIEF: почали, половина, до кінця", async () => {
  const data = {
    "": [row("brief_play", 7, 3), row("brief_progress", 4, 2), row("brief_complete", 2, 1)],
    hostName: [row("brief_play", 2, 1, { hostName: "brief.promedia.report" }), row("brief_play", 5, 2, { hostName: "news.promedia.report" })],
    date: [row("brief_play", 5, 2, { date: "20261222" }), row("brief_play", 2, 1, { date: "20261221" })],
    city: [], deviceCategory: [],
  };
  const r = await briefReport(async (b) => data[b.dimensions[1]?.name || ""], { startDate: "today", endDate: "today" });
  assert.deepEqual([r.people, r.started, r.half, r.finished], [3, 7, 4, 2]);
  assert.equal(r.sites[0].host, "news.promedia.report");
  assert.deepEqual(r.daily.map((d) => d.date), ["2026-12-21", "2026-12-22"]);
});

test("Без прослуховувань — нулі, чужі події не рахуються", async () => {
  const r = await briefReport(async () => [], {});
  assert.deepEqual([r.people, r.started, r.half, r.finished], [0, 0, 0, 0]);
  assert.deepEqual(groupBrief([row("page_view", 9, 9)], ""), []);
});
