import test from "node:test";
import assert from "node:assert/strict";
import { localizeInfographics, translationProblems } from "../src/lib/translateLang.js";

test("автопереклад підставляє англійську інфографіку замість української", () => {
  const uk = "Текст\n\n![Діаграма](/img/news/periphery-1-who-is-a-journalist-uk.png)\n\n*Підпис*\n\n![Фото](/img/news/photo.jpg)";
  const de = "Text\n\n![Grafik](/img/news/periphery-1-who-is-a-journalist-uk.png)\n\n*Bild*\n\n![Foto](/img/news/photo.jpg)";
  const out = localizeInfographics(de);
  assert.match(out, /periphery-1-who-is-a-journalist-en\.png/);
  assert.doesNotMatch(out, /-uk\.png/);
  assert.match(out, /\/img\/news\/photo\.jpg/);
  assert.deepEqual(translationProblems(uk, out), []);
});

test("загублена інфографіка все одно ловиться", () => {
  const uk = "![Діаграма](/img/news/chart-uk.png)";
  assert.notDeepEqual(translationProblems(uk, "Text without image"), []);
});
