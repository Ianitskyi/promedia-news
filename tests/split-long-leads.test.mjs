import test from "node:test";
import assert from "node:assert/strict";
import { splitLead } from "../scripts/split-long-leads.mjs";

const long = "Це друге речення, яке має лишитися окремим абзацом після ліду, без жодних змін у словах.";
test("розрив абзацу після першого речення, слова ті самі", () => {
  const src = `Перше речення новини, у якому достатньо слів, щоб воно було справжнім лідом. ${long}\n\nДалі.`;
  const r = splitLead(src);
  assert.equal(r.rest, long);
  assert.equal(r.body.replace(/\s+/g, " "), src.replace(/\s+/g, " "));
});
test("німецька дата «25. November» — не кінець речення", () => {
  const r = splitLead(`Das Parlament hat am 25. November eine lange Resolution zu den Medien verabschiedet. ${long}`, "de");
  assert.match(r.lead, /verabschiedet\.$/);
});
