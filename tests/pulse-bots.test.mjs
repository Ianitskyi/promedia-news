import test from "node:test";
import assert from "node:assert/strict";
import { pickBotCountries } from "../pulse/bots.js";

test("Пульс відсіює прямі заходи, схожі на ботів, і ніколи — Україну", () => {
  const names = pickBotCountries([
    { country: "Singapore", sessions: 5, engagedSessions: 5 },
    { country: "Vietnam", sessions: 150, engagedSessions: 3 },
    { country: "United States", sessions: 100, engagedSessions: 60 },
    { country: "Poland", sessions: 10, engagedSessions: 0 },
    { country: "Ukraine", sessions: 500, engagedSessions: 1 },
  ]).map((r) => r.country);
  assert.deepEqual(names, ["Singapore", "Vietnam"]);
});
