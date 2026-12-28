import test from "node:test";
import assert from "node:assert/strict";
import { collect, render } from "../scripts/opportunities-digest.mjs";

const now = new Date("2027-01-05T09:00:00+02:00");
const make = (slug, deadline, extra = {}) => ({ slug, title: `Назва ${slug}: дедлайн 8 січня`, excerpt: "Опис.", tags: ["Можливості"], deadline, publishAt: "2026-12-20T11:00:00+02:00", ...extra });

test("ділить відкриті можливості за дедлайном і відкидає зайве", () => {
  const g = collect([
    make("later", "2027-02-20"), make("soon", "2027-01-08"), make("today", "2027-01-05"), make("closed", "2027-01-04"),
    make("always", "rolling", { title: "Назва always: без дедлайну" }),
    make("future", "2027-01-20", { publishAt: "2027-01-06T11:00:00+02:00" }),
    make("news", "2027-01-20", { tags: ["Новини"] }),
  ], now);
  assert.deepEqual(g.soon.map(i => i.slug), ["today", "soon"]);
  assert.deepEqual(g.later.map(i => i.slug), ["later"]);
  assert.deepEqual(g.rolling.map(i => i.slug), ["always"]);
  assert.equal(g.soon[1].title, "Назва soon");
  assert.equal(g.rolling[0].title, "Назва always");
});

test("блок про ПроМедіа є лише в листі", () => {
  const g = collect([make("soon", "2027-01-08")], now);
  assert.doesNotMatch(render(g, "site"), /Що нового в ПроМедіа/);
  assert.match(render(g, "letter"), /Що нового в ПроМедіа/);
  assert.match(render(g, "site"), /До 8 січня\. \[Назва soon\]/);
});
