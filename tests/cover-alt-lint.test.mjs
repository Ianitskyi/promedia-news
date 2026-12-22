import test from 'node:test';
import assert from 'node:assert/strict';
import {lintArticle} from '../src/lib/articleLint.js';

const alt = (cover, publishAt = '2026-12-23T10:00:00+02:00') =>
  lintArticle({slug: 's', title: 'Т', bodyMd: 'Т', publishAt, cover}).issues.filter(i => i.rule === 'cover-alt');

test('без опису англійською чи кримськотатарською — зауваження, а не помилка', () => {
  const r = alt({commonsFile: 'x.jpg', alt: 'Зала'});
  assert.equal(r.length, 1);
  assert.equal(r[0].level, 'warning');
  assert.match(r[0].message, /бракує: cover\.altEn, cover\.altCrh/);
});

test('з трьома описами, без обкладинки й для старих новин зауваження немає', () => {
  assert.equal(alt({commonsFile: 'x.jpg', alt: 'Зала', altEn: 'Hall', altCrh: 'Zal'}).length, 0);
  assert.equal(alt(undefined).length, 0);
  assert.equal(alt({commonsFile: 'x.jpg'}, '2026-12-20T10:00:00+02:00').length, 0);
});
