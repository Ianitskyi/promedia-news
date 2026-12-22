import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {altByLang, coverAltSql} from '../scripts/lib/coverAlt.mjs';

const q = v => `'${String(v).replace(/'/g, "''")}'`;
const run = (cover, old) => JSON.parse(new DatabaseSync(':memory:').prepare(`SELECT ${coverAltSql(cover, q(JSON.stringify(old)), q)} AS x`).get().x);

test('правка опублікованої новини оновлює описи й не чіпає кадр і підпис', () => {
  const old = {alt: 'Старий', mobile: {x: 10, y: 20}, caption: {uk: 'Підпис'}};
  assert.deepEqual(run({alt: 'Новий', altEn: "Hall's stage", altCrh: 'Zal'}, old),
    {...old, alt: 'Новий', altByLang: {en: "Hall's stage", crh: 'Zal'}});
});

test('без перекладу опису правка нічого не змінює', () => {
  assert.equal(coverAltSql({alt: 'Опис'}, 'x', q), '');
  assert.deepEqual(altByLang({altEn: 'EN'}), {en: 'EN'});
});
