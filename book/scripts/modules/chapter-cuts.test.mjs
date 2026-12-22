// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { cuts, cutPath, strips, tropeCuts, witnesses } from './chapter-cuts.mjs';

test('every cutout has a first plate and one place in a running joke', () => {
  const chapters = strips.flatMap(s => s.chapters).sort((a, b) => a - b);
  assert.deepEqual(chapters, Array.from({ length: 26 }, (_, i) => i + 1));
  for (const n of chapters) {
    assert.ok(cuts[n].every(Boolean));
    for (const path of [cutPath(n), cutPath(n).replace('/cutouts/', '/thumbs/')]) {
      assert.ok(existsSync(new URL('../../..' + path, import.meta.url)), path);
    }
  }
  for (const { witness } of strips) {
    assert.ok(witnesses[witness].every(Boolean));
    assert.ok(existsSync(new URL('../../images/cutouts/' + witness + '.webp', import.meta.url)));
  }
  assert.equal(cutPath(27), '/book/images/thumbs/27.webp');
});

test('the chapter chosen for each trope belongs to its story trail', () => {
  const { tropes } = JSON.parse(readFileSync(new URL('../../content/world/tropes.json', import.meta.url), 'utf8'));
  for (const t of tropes) {
    assert.ok(t.faces.story.chambers.includes(tropeCuts[t.id]), t.id);
  }
});
