import test from 'node:test';
import assert from 'node:assert/strict';
import { boofInteractionFor } from './boof-beats.mjs';

test('every chapter 1..26 has a distinct Boof interaction', () => {
  const ids = new Set();
  for (let ch = 1; ch <= 26; ch += 1) {
    const beat = boofInteractionFor(ch);
    assert.equal(beat.chapter, ch);
    assert.ok(beat.tag.startsWith('BOOF · '));
    assert.ok(beat.says.length > 15);
    ids.add(beat.id);
  }
  assert.equal(ids.size, 26);
});

test('Boof rewards savoury boneberry companionship with extra warmth and poise', () => {
  const plain = boofInteractionFor(22, { hasBoneberry: false });
  const savoury = boofInteractionFor(22, { hasBoneberry: true });
  assert.equal(plain.mutateRecipe, 'savoury');
  assert.equal(savoury.boneberryBonus, true);
  assert.ok((savoury.aura || 0) > (plain.aura || 0));
  assert.ok((savoury.steadied || 0) > (plain.steadied || 0));
  assert.match(savoury.bark, /♪/);
  assert.match(savoury.says, /boneberry on your breath/);
  assert.doesNotMatch(plain.says, /on your breath/);
});
