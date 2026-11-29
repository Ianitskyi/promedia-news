import test from "node:test";
import assert from "node:assert/strict";
import { normalizePolish, runLanguageTranslations, ENABLED, LANGUAGES } from "../src/lib/translateLang.js";
import { normalizeGerman } from "../src/lib/translateDe.js";

test("Polish: city names follow #CorrectUA, declined by Polish grammar", () => {
  assert.equal(normalizePolish("Konferencja w Kijowie i we Lwowie"), "Konferencja w Kyjiwie i we Lwiwie");
  assert.equal(normalizePolish("Z Kijowa do Charkowa"), "Z Kyjiwa do Charkiwa");
  assert.equal(normalizePolish("Kijów, Lwów, Charków, Odessa"), "Kyjiw, Lwiw, Charkiw, Odesa");
  assert.equal(normalizePolish("w Odessie, z Odessy, nad Odessą"), "w Odesie, z Odesy, nad Odesą");
  assert.equal(normalizePolish("w Charkowie"), "w Charkiwie");
  assert.equal(normalizePolish("Mikołajów i Czernihów"), "Mykołajiw i Czernihiw");
  assert.equal(normalizePolish("Kiev"), "Kyjiw");
});

test("Polish: correct names and unrelated words stay untouched", () => {
  const ok = "Kyjiw, Lwiw, Charkiw, Odesa, w Kyjiwie, we Lwiwie, Dniepr, Politechnika Lwowska, Kijowska";
  assert.equal(normalizePolish(ok), ok);
  assert.equal(normalizePolish("Andrii Yanitskyi"), "Andrii Ianitskyi");
  assert.equal(normalizePolish("„ProMedia”"), "„ProMedia”");
});

test("Polish auto-translation is switched off at stage 1 and does nothing", async () => {
  assert.equal(ENABLED.pl.projects, false);
  assert.equal(ENABLED.pl.articles, false);
  const env = { OPENAI_API_KEY: "x", DB: { prepare() { throw new Error("D1 must not be touched"); } } };
  assert.deepEqual(await runLanguageTranslations(env), {});
  assert.equal(LANGUAGES.pl.aiNote, "Tekst przetłumaczono z pomocą AI");
});

test("German normalisation is unchanged", () => {
  assert.equal(normalizeGerman("Kiew im Jänner"), "Kyjiw im Januar");
});
