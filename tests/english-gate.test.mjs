import test from 'node:test';
import assert from 'node:assert/strict';
import {missingEnglish, englishGate, englishReport} from '../scripts/lib/englishGate.mjs';

const full = {slug: 's', titleEn: 'T', excerptEn: 'E', bodyMdEn: 'B', cover: {caption: {uk: 'Підпис', en: 'Caption'}}, publishAt: '2026-12-21T16:00:00+02:00'};

test('повна англійська версія проходить', () => {
  assert.deepEqual(missingEnglish(full), []);
  assert.equal(englishGate(full), '');
});

test('без англійської не публікуємо', () => {
  const a = {...full, titleEn: '', bodyMdEn: undefined};
  assert.deepEqual(missingEnglish(a), ['titleEn', 'bodyMdEn']);
  assert.match(englishGate(a), /немає англійської версії/);
});

test('підпис обкладинки англійською обов\'язковий', () => {
  assert.deepEqual(missingEnglish({...full, cover: {caption: {uk: 'Підпис'}}}), ['cover.caption.en']);
  assert.deepEqual(missingEnglish({...full, cover: {caption: 'Підпис'}}), ['cover.caption.en']);
});

test('enLater діє лише з цитатою і строком до 24 годин', () => {
  const a = {...full, bodyMdEn: ''};
  assert.equal(englishGate({...a, enLater: {quote: 'Переклад увечері', until: '2026-12-21T22:00:00+02:00'}}), '');
  assert.match(englishGate({...a, enLater: {until: '2026-12-21T22:00:00+02:00'}}), /quote/);
  assert.match(englishGate({...a, enLater: {quote: 'Пізніше', until: '2026-12-25T22:00:00+02:00'}}), /24 години/);
});

test('звіт: опубліковане без EN — помилка, далеке заплановане — попередження', () => {
  const now = Date.parse('2026-12-21T19:30:00+02:00');
  const r = englishReport([
    {file: 'a.json', a: {...full, slug: 'live', titleEn: ''}},
    {file: 'b.json', a: {...full, slug: 'soon', titleEn: '', publishAt: '2026-12-22T07:00:00+02:00'}},
    {file: 'c.json', a: {...full, slug: 'later', titleEn: '', publishAt: '2026-12-28T07:00:00+02:00'}},
    {file: 'd.json', a: {...full, slug: 'deferred', titleEn: '', enLater: {quote: 'Увечері', until: '2026-12-21T22:00:00+02:00'}}},
    {file: 'e.json', a: {...full, slug: 'ok'}},
  ], now);
  assert.deepEqual(r.map(x => [x.slug, x.level]), [['live', 'error'], ['soon', 'error'], ['later', 'warning'], ['deferred', 'warning']]);
});
