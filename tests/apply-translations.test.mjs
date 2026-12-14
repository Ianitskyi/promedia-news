import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { main } from "../scripts/apply-translations.mjs";
import { normalizePolish, normalizeFrench } from "../src/lib/translateLang.js";
import { normalizeGerman } from "../src/lib/translateDe.js";

test("city names are fixed in text but never inside URLs", () => {
  const url = "https://commons.wikimedia.org/wiki/File:Spot_(night)_-_Blackout_in_Kyiv.jpg?ref=thefix.media";
  assert.equal(normalizePolish(`Kyiv: [Lviv](${url}), ${url} i Kharkiv`), `Kijów: [Lwów](${url}), ${url} i Charków`);
  const de = "https://example.org/Kiew-Odessa";
  assert.equal(normalizeGerman(`Kiew [Odessa](${de})`), `Kyjiw [Odesa](${de})`);
  const fr = "https://example.org/a/Kiev_Yanitskyi";
  assert.ok(normalizeFrench(`Kiev [x](${fr})`).includes(`](${fr})`));
});

test("apply translations: state is read in batches, full text only for files to be written", () => {
  const root = mkdtempSync(join(tmpdir(), "apply-"));
  mkdirSync(join(root, "pl"));
  for (let i = 0; i < 150; i++) {
    writeFileSync(join(root, "pl", `a${i}.json`), JSON.stringify({ slug: `a${i}`, lang: "pl",
      sourceUpdatedAt: "2026-12-01T00:00:00Z", title: "Tytuł", excerpt: "Lead", bodyMd: "Tekst" }));
  }
  const calls = { batch: 0, full: 0, write: 0 };
  const run = (sql, isFile) => {
    if (isFile) { calls.write++; return []; }
    if (sql.includes("slug IN (")) {
      calls.batch++;
      return [...sql.matchAll(/'(a\d+)'/g)].map(([, slug]) => ({ slug, src: "2026-12-01T00:00:00Z",
        cur_title: slug === "a7" ? null : "Tytuł", cur_excerpt: "Lead", tr_at: "2026-12-02T00:00:00Z" }));
    }
    calls.full++;
    return [{ id: 7, body_md: "Текст", cover_crop_data: null }];
  };
  const result = main(run, root);
  assert.deepEqual(calls, { batch: 2, full: 1, write: 1 });
  assert.deepEqual(result.applied, ["/pl/article/a7"]);
  assert.equal(result.skipped, 149);
  assert.deepEqual(result.failures, []);
});
