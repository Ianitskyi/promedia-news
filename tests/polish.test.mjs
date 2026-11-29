import test from "node:test";
import assert from "node:assert/strict";
import { normalizePolish, runLanguageTranslations, ENABLED, LANGUAGES } from "../src/lib/translateLang.js";
import { normalizeGerman } from "../src/lib/translateDe.js";

test("Polish: official Polish city names (KSNG), declined by Polish grammar", () => {
  assert.equal(normalizePolish("Konferencja w Kyjiwie i we Lwiwie"), "Konferencja w Kijowie i we Lwowie");
  assert.equal(normalizePolish("Z Kyjiwa do Charkiwa"), "Z Kijowa do Charkowa");
  assert.equal(normalizePolish("Kyjiw, Lwiw, Charkiw, Odesa"), "Kijów, Lwów, Charków, Odessa");
  assert.equal(normalizePolish("w Odesie, z Odesy, nad Odesą"), "w Odessie, z Odessy, nad Odessą");
  assert.equal(normalizePolish("Mykołajiw i Czernihiw"), "Mikołajów i Czernihów");
  assert.equal(normalizePolish("Kyiv, Kiev, Lviv"), "Kijów, Kijów, Lwów");
});

test("Polish: correct names and unrelated words stay untouched", () => {
  const ok = "Kijów, Lwów, Charków, Odessa, w Kijowie, we Lwowie, Dniepr, Iwano-Frankiwsk, Politechnika Lwowska, Kijowska";
  assert.equal(normalizePolish(ok), ok);
  assert.equal(normalizePolish("Andrii Yanitskyi"), "Andrii Ianitskyi");
  assert.equal(normalizePolish("„ProMedia”"), "„ProMedia”");
});

test("Polish stage 3: projects and news with a daily limit; switched-off languages touch nothing", async () => {
  assert.equal(ENABLED.pl.projects, true);
  assert.equal(ENABLED.pl.articles, true);
  assert.ok(ENABLED.pl.maxItemsPerRun <= 3);
  assert.ok(ENABLED.pl.maxArticlesPerRun <= 2);
  assert.equal(ENABLED.pl.articlesPerDay, 25);
  const env = { OPENAI_API_KEY: "x", DB: { prepare() { throw new Error("D1 must not be touched"); } } };
  assert.deepEqual(await runLanguageTranslations(env, { pl: { projects: false, articles: false } }), {});
  assert.equal(LANGUAGES.pl.aiNote, "Tekst przetłumaczono z pomocą AI");
});

test("German normalisation is unchanged", () => {
  assert.equal(normalizeGerman("Kiew im Jänner"), "Kyjiw im Januar");
});
