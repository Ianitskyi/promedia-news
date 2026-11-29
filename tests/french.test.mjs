import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { normalizeFrench, runLanguageTranslations, ENABLED, LANGUAGES } from "../src/lib/translateLang.js";
import { normalizePolish } from "../src/lib/translateLang.js";

test("French: Ukrainian city names, not Russian forms", () => {
  assert.equal(normalizeFrench("Une conférence à Kiev et à Lvov"), "Une conférence à Kyiv et à Lviv");
  assert.equal(normalizeFrench("De Kharkov à Odesa"), "De Kharkiv à Odessa");
  assert.equal(normalizeFrench("Andrii Yanitskyi"), "Andrii Ianitskyi");
});

test("French: correct names and unrelated words stay untouched", () => {
  const ok = "Kyiv, Lviv, Kharkiv, Odessa, Dnipro, Kievskaïa (rue), « ProMedia »";
  assert.equal(normalizeFrench("Kyiv, Lviv, Kharkiv, Odessa, Dnipro, « ProMedia »"), "Kyiv, Lviv, Kharkiv, Odessa, Dnipro, « ProMedia »");
  assert.equal(normalizeFrench(ok), ok);
});

test("French auto-translation is switched off at stage 1 and does nothing", async () => {
  assert.equal(ENABLED.fr.projects, false);
  assert.equal(ENABLED.fr.articles, false);
  assert.equal(LANGUAGES.fr.aiNote, "Texte traduit avec l’aide de l’IA");
  const onlyFr = { fr: ENABLED.fr };
  const env = { OPENAI_API_KEY: "x", DB: { prepare() { throw new Error("D1 must not be touched"); } } };
  assert.deepEqual(await runLanguageTranslations(env, onlyFr), {});
});

test("French homepage exists, is French and is linked from every homepage", () => {
  const fr = readFileSync(new URL("../main-site/static/fr/index.html", import.meta.url), "utf8");
  assert.match(fr, /<html lang="fr"/);
  assert.match(fr, /<link rel="canonical" href="https:\/\/promedia.report\/fr\/">/);
  assert.ok(!fr.includes("What we do"));
  assert.ok(existsSync(new URL("../main-site/static/fr/support/index.html", import.meta.url)));
  for (const p of ["", "en/", "crh/", "de/", "pl/"]) {
    const s = readFileSync(new URL(`../main-site/static/${p}index.html`, import.meta.url), "utf8");
    assert.ok(s.includes('hreflang="fr" href="https://promedia.report/fr/"'), `hreflang fr on /${p}`);
  }
});

test("Polish normalisation is unchanged", () => {
  assert.equal(normalizePolish("Kyjiw"), "Kijów");
});
