import test from 'node:test';
import assert from 'node:assert/strict';
import { sillQuestion, ORDINALS } from './sill.mjs';

const seeded = (seed) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

test('a sill asks for one catch by its place in the order, with three different answers', () => {
  for (let s = 1; s < 200; s += 1) {
    const caught = ['berry', 'flour', 'berry', 'bone', 'furrow', 'flour'];
    const q = sillQuestion(caught, seeded(s));
    assert.ok(q);
    assert.equal(q.answer, caught[q.at]);
    assert.equal(q.ordinal, ORDINALS[q.at]);
    assert.equal(new Set(q.options).size, 3);
    assert.ok(q.options.includes(q.answer));
  }
});

test('nothing is asked of a leg with too little in it, and the wrong answers come from the leg when they can', () => {
  assert.equal(sillQuestion([], Math.random), null);
  assert.equal(sillQuestion(['berry'], Math.random), null);
  const q = sillQuestion(['berry', 'flour', 'bone'], seeded(3));
  assert.deepEqual([...q.options].sort(), ['berry', 'bone', 'flour']);
});
