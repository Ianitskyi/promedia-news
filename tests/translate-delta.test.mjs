import test from "node:test";
import assert from "node:assert/strict";
import { planDelta, mergeDelta, translateArticleDelta, splitParagraphs } from "../src/lib/translateDelta.js";

const OLD = "Абзац один.\n\nАбзац два.\n\nАбзац три.\n\nАбзац чотири.";
const TR = "Absatz eins.\n\nAbsatz zwei.\n\nAbsatz drei.\n\nAbsatz vier.";

test("delta: only the edited paragraph is sent for translation", () => {
  const plan = planDelta({ oldSource: OLD, newSource: OLD.replace("Абзац два.", "Абзац два, виправлений."), oldTranslation: TR });
  assert.equal(plan.mode, "delta");
  assert.deepEqual(plan.changed, [1]);
  assert.equal(mergeDelta(plan, ["Absatz zwei, korrigiert."]), "Absatz eins.\n\nAbsatz zwei, korrigiert.\n\nAbsatz drei.\n\nAbsatz vier.");
});

test("delta: inserted and removed paragraphs keep the rest aligned", () => {
  const edited = "Абзац один.\n\nНовий абзац.\n\nАбзац два.\n\nАбзац чотири.";
  const plan = planDelta({ oldSource: OLD, newSource: edited, oldTranslation: TR });
  assert.equal(plan.mode, "delta");
  assert.deepEqual(plan.changed, [1]);
  assert.equal(mergeDelta(plan, ["Neuer Absatz."]), "Absatz eins.\n\nNeuer Absatz.\n\nAbsatz zwei.\n\nAbsatz vier.");
});

test("delta: full translation when there is no snapshot, counts differ or most text changed", () => {
  assert.equal(planDelta({ oldSource: "", newSource: OLD, oldTranslation: TR }).mode, "full");
  assert.equal(planDelta({ oldSource: OLD, newSource: OLD, oldTranslation: "Nur ein Absatz." }).mode, "full");
  assert.equal(planDelta({ oldSource: OLD, newSource: "А.\n\nБ.\n\nВ.\n\nАбзац чотири.", oldTranslation: TR }).mode, "full");
});

function fakeDb(snapshot) {
  return {
    prepare: () => ({ run: async () => ({}), bind: () => ({ first: async () => snapshot, run: async () => ({}) }) })
  };
}

test("delta: translator gets only changed paragraphs; wrong paragraph count falls back to full", async () => {
  const row = { id: 7, title: "Заголовок", excerpt: "Лід", body_md: OLD.replace("Абзац три.", "Абзац три, новий."),
    title_de: "Titel", excerpt_de: "Lead", body_md_de: TR };
  const db = fakeDb({ title: "Заголовок", excerpt: "Лід", body_md: OLD });
  const sent = [];
  const fn = async (src) => { sent.push(src.body_md); return { title_de: "Titel", excerpt_de: "Lead", body_md_de: src.body_md === "Абзац три, новий." ? "Absatz drei, neu." : "FULL" }; };
  const r = await translateArticleDelta(db, "de", row, fn);
  assert.equal(r.mode, "delta");
  assert.deepEqual(sent, ["Абзац три, новий."]);
  assert.equal(splitParagraphs(r.out.body_md_de)[2], "Absatz drei, neu.");

  const bad = async (src) => ({ title_de: "Titel", excerpt_de: "Lead", body_md_de: src.body_md.includes("\n\n") ? "FULL" : "Eins.\n\nZwei." });
  const r2 = await translateArticleDelta(db, "de", row, bad);
  assert.equal(r2.mode, "full");
  assert.equal(r2.out.body_md_de, "FULL");
});

test("delta: no text change — no API call", async () => {
  const row = { id: 7, title: "Заголовок", excerpt: "Лід", body_md: OLD, title_de: "Titel", excerpt_de: "Lead", body_md_de: TR };
  const r = await translateArticleDelta(fakeDb({ title: "Заголовок", excerpt: "Лід", body_md: OLD }), "de", row, async () => { throw new Error("must not call"); });
  assert.equal(r.mode, "unchanged");
  assert.equal(r.out.body_md_de, TR);
});
