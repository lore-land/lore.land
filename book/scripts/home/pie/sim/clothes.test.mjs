import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOTHES, CLOTHES_IDS, MARKS_KEPT, cutFor, edgeWith, guardOf, lentAt, markFrom, ownOf, readWardrobe, wornFor } from './clothes.mjs';
import { FAMILIES } from './tilt.mjs';
import { CARRIERS, GUEST_CARRIERS } from '../../pie-world.mjs';

test('each garment belongs to someone who carries, and guards one thing nobody else’s does', () => {
  const who = [...CARRIERS, ...GUEST_CARRIERS].map((c) => c.id);
  const guards = CLOTHES_IDS.map((id) => CLOTHES[id].guards);
  CLOTHES_IDS.forEach((id) => {
    assert.ok(who.includes(CLOTHES[id].of), id);
    assert.ok(CLOTHES[id].guards === 'edge' || FAMILIES[CLOTHES[id].guards], id);
  });
  assert.equal(new Set(guards).size, guards.length);
  assert.equal(ownOf('figure'), '', 'the figure in plain lines wears nothing');
});

test('a hand-over lends what the leaver wears; the figure hands on what they were lent; home is home', () => {
  assert.deepEqual(lentAt('porter', 'clerk'), { wear: 'strap', home: '' });
  assert.deepEqual(lentAt('figure', 'clerk', 'strap'), { wear: 'strap', home: '' });
  assert.deepEqual(lentAt('figure', 'clerk'), { wear: '', home: '' });
  assert.deepEqual(lentAt('figure', 'porter', 'strap'), { wear: '', home: 'strap' });
  assert.deepEqual(lentAt('clerk', 'porter', 'strap'), { wear: 'waistcoat', home: 'strap' }, 'the porter has the strap back, and the clerk’s waistcoat besides');
  assert.deepEqual(lentAt('clerk', 'genie', 'strap'), { wear: 'waistcoat', home: '' }, 'one at a time: the clerk’s own is what is lent');
});

test('a garment eases its own family, the ribbon the edge, and nothing else changes', () => {
  assert.equal(guardOf('waistcoat', 'hurry'), 0.5);
  assert.equal(guardOf('waistcoat', 'knock'), 1);
  assert.equal(guardOf('', 'knock'), 1);
  assert.equal(edgeWith('ribbon'), 1.5);
  assert.equal(edgeWith('strap'), 1);
  assert.equal(cutFor('slip'), 'apron');
  assert.equal(cutFor('step'), '');
});

test('a garment comes back marked by the chapter, keeps a few marks, and a spoiled wardrobe reads as nothing', () => {
  assert.equal(markFrom(['berry', 'flour', 'berry']), 'berry');
  assert.equal(markFrom(['berry'], 4), 'knock');
  assert.equal(markFrom([]), 'none');
  let w = {};
  for (let i = 0; i < MARKS_KEPT + 3; i += 1) w = wornFor(w, 'ruff', i % 2 ? 'berry' : 'flour');
  assert.equal(w.ruff.worn, MARKS_KEPT + 3);
  assert.equal(w.ruff.marks.length, MARKS_KEPT);
  assert.deepEqual(readWardrobe(JSON.parse(JSON.stringify(w))), w);
  assert.deepEqual(readWardrobe('nonsense'), {});
  assert.deepEqual(readWardrobe({ cape: { worn: 1 }, ruff: { worn: -4, marks: ['cape', 'bone'] } }), { ruff: { worn: 0, home: 0, marks: ['bone'] } });
});
