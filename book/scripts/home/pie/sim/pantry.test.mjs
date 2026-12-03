import test from 'node:test';
import assert from 'node:assert/strict';
import { PANTRY_TRADES, planBerryMeal, planPantryTrade } from './pantry.mjs';

test('trades buy the named recipe with both ingredients and leave a whole slice', () => {
  for (const trade of PANTRY_TRADES) {
    const result = planPantryTrade(trade.id, 1, 1, 0.1);
    assert.equal(result.id, trade.id);
    assert.ok(result.crust >= 0.1 && result.filling >= 0.1);
    assert.equal(planPantryTrade(trade.id, trade.crust, 1, 0.1), null);
    assert.equal(planPantryTrade(trade.id, 1, trade.filling, 0.1), null);
  }
  assert.equal(planPantryTrade('royal', 1, 1, 0.1), null);
  assert.equal(planPantryTrade('savoury', NaN, 1, 0.1), null);
});

test('a carried boonberry gives a room-specific meal only in a pantry room', () => {
  assert.equal(planBerryMeal('~', 0), null);
  assert.equal(planBerryMeal('.', 2), null);
  assert.equal(planBerryMeal('constructor', 2), null);
  assert.equal(planBerryMeal('~', 1).stat, 'lit');
  assert.equal(planBerryMeal('*', 1).stat, 'glimpse');
  assert.equal(planBerryMeal('$', 1).stat, 'fed');
  assert.equal(planBerryMeal('?', 1).stat, 'trueAim');
});
