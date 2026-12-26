import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEEDS, folioFor, outFront, readFolios } from './folio-reasons.mjs';

const { pieces } = JSON.parse(readFileSync(new URL('../../content/world/worktable.json', import.meta.url), 'utf8'));
const noon = (y, m, d) => new Date(y, m - 1, d, 12);

test('every folio on the worktable says why it is here, and is only ever pointed at', () => {
  assert.equal(new Set(pieces.map((p) => p.id)).size, pieces.length);
  pieces.forEach((p) => {
    assert.ok(p.because?.length > 40, `${p.id}: no reason`);
    assert.equal(p.paint?.length, 3, `${p.id}: a mime needs three colours`);
    assert.ok(p.out?.chapters?.length, `${p.id}: belongs to no chapter`);
    if (p.out.deed) assert.ok(DEEDS[p.out.deed], `${p.id}: ${p.out.deed} is not a deed`);
    [p.href, p.thumb].forEach((url) => assert.match(url, /^https:\/\/spwashi\.com\//));
    assert.doesNotMatch(p.because, /wap\s*boy|wabo|\bfigure\b|dregg/i);
  });
});

test('every chapter of both books has a folio for its mimes to work on', () => {
  for (let n = 1; n <= 26; n += 1) assert.ok(pieces.some((p) => p.out.chapters.includes(n)), `Chapter ${n}`);
});

test('the reason named is the reason used, nearest first', () => {
  const now = noon(2027, 1, 12);
  assert.equal(outFront(pieces, { now }).kind, 'turn');
  const read = outFront(pieces, { now, chapter: 6 });
  assert.equal(read.kind, 'chapter');
  assert.match(read.why, /Chapter Six/);
  assert.ok(read.piece.out.chapters.includes(6));
  const broke = outFront(pieces, { now, deeds: { glass: true } });
  assert.equal(broke.piece.out.deed, 'glass');
  assert.match(broke.why, /a pane that was not there/);
  assert.equal(outFront(pieces, { now: noon(2027, 3, 14), chapter: 6 }).kind, 'day');
  const pressed = outFront(pieces, { now: noon(2027, 3, 14), chapter: 6, last: pieces[2].id });
  assert.equal(pressed.piece.id, pieces[2].id);
  assert.equal(outFront([], { now }), null);
});

test('with no other reason, everyone gets a turn', () => {
  const out = new Set();
  for (let d = 0; d < pieces.length; d += 1) out.add(outFront(pieces, { now: noon(2027, 1, 1 + d) }).piece.id);
  assert.equal(out.size, pieces.length);
});

test('a mime works on a page that belongs there and is not yet clear', () => {
  const six = pieces.find((p) => p.out.chapters.includes(6));
  assert.equal(folioFor(pieces, 6).id, six.id);
  const others = pieces.filter((p) => p.out.chapters.includes(15));
  assert.ok(others.length > 1, 'Chapter 15 has two');
  assert.equal(folioFor(pieces, 15, { [others[0].id]: 'clear' }).id, others[1].id);
  assert.ok(folioFor(pieces, 15, Object.fromEntries(pieces.map((p) => [p.id, 'clear']))), 'all clear, and still something to do');
});

test('a stored shelf of folios holds only what could have been pressed', () => {
  assert.deepEqual(readFolios({ 'folio-2026-10-18-01': 'clear', 'folio-x': 'clear', nope: 'clear', 'folio-2026-09-26-03': 'smudged' }), { 'folio-2026-10-18-01': 'clear' });
  [null, 3, 'x', []].forEach((bad) => assert.deepEqual(readFolios(bad), {}));
});
