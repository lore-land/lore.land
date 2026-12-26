import test from 'node:test';
import assert from 'node:assert/strict';
import { LAMPS, STAYS, nextStroke, sceneAt } from './midnight.mjs';
import { guestHere } from './guests.mjs';

const stroke = new Date(2027, 0, 1).getTime();

test('the stroke is the first moment of the reader’s own New Year', () => {
  assert.equal(nextStroke(new Date(2026, 11, 25, 9).getTime()), stroke);
  assert.equal(nextStroke(stroke - 1), stroke);
  assert.equal(nextStroke(stroke), new Date(2028, 0, 1).getTime());
});

test('a lamp a second, and the thirteenth exactly on the stroke', () => {
  assert.deepEqual(sceneAt(stroke - 13001, stroke), { phase: 'before', lit: 0 });
  for (let s = LAMPS; s >= 1; s -= 1) assert.deepEqual(sceneAt(stroke - s * 1000, stroke), { phase: 'lighting', lit: LAMPS - s }, `${s} seconds before`);
  assert.deepEqual(sceneAt(stroke - 1, stroke), { phase: 'lighting', lit: 12 }, 'not a moment early');
  assert.deepEqual(sceneAt(stroke, stroke), { phase: 'turned', lit: 13 });
  assert.equal(sceneAt(stroke + STAYS * 1000, stroke).phase, 'over');
});

test('Santa leaves on the same stroke the lamps are lit by', () => {
  assert.ok(guestHere('santa', stroke - 1));
  assert.equal(guestHere('santa', stroke), false);
});
