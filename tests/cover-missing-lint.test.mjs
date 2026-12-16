import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lintArticle} from '../src/lib/articleLint.js';

const mdif = JSON.parse(readFileSync('content/articles/2026-12-16-mdif-10-idei-dlia-rozvytku-media-u-2027-rotsi.json', 'utf8'));

test('новина без обкладинки не проходить лінтер, навіть з винятком', () => {
  const a = {...mdif, cover: undefined, lintExceptions: [{rule: 'cover-missing', why: 'x'}, {rule: 'photo-caption', why: 'x'}]};
  const r = lintArticle(a, {file: 'x.json'});
  assert.equal(r.ok, false);
  assert.ok(r.issues.some(i => i.rule === 'cover-missing' && i.level === 'error'));
  assert.ok(r.issues.some(i => i.rule === 'photo-caption' && i.level === 'error'));
});
