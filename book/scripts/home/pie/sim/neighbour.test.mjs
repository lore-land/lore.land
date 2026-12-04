import test from 'node:test';
import assert from 'node:assert/strict';
import { NEIGHBOUR, knowsYou, loafLift, visitChance, crustFor } from './neighbour.mjs';

test('she remembers what was shared, and the road shows it, within bounds', () => {
  assert.equal(knowsYou(0), false);
  assert.equal(knowsYou(1), true);
  assert.equal(loafLift(0), 1);
  assert.ok(loafLift(2) > loafLift(1));
  assert.equal(loafLift(50), loafLift(NEIGHBOUR.most));
  assert.equal(visitChance(0), 0);
  assert.equal(visitChance(3), NEIGHBOUR.visit);
  assert.equal(crustFor(0.2, 'savoury'), 0.2 * NEIGHBOUR.savoury);
  assert.equal(crustFor(0.2, 'sweet'), 0.2);
});
