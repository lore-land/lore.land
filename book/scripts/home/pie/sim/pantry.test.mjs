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

test('the pantry says what each choice is missing, and nothing when it can be had', async () => {
  const { pantryNeeds } = await import('./pantry.mjs');
  const off = pantryNeeds({ live: false, berries: 3, pinches: 3, crust: 1, filling: 1, minimum: 0.14 });
  assert.match(off.eat, /Start a carry/);
  assert.ok(Object.values(off.trades).every((why) => /Start a carry/.test(why)));
  const base = { live: true, berries: 1, pinches: 1, crust: 1, filling: 1, sigil: '~', minimum: 0.14 };
  const ready = pantryNeeds(base);
  assert.equal(ready.eat, '');
  assert.equal(ready.bane, '');
  assert.ok(Object.values(ready.trades).every((why) => why === ''));
  assert.match(pantryNeeds({ ...base, berries: 0 }).eat, /No boonberry/);
  assert.match(pantryNeeds({ ...base, sigil: '.' }).eat, /pantry room/);
  assert.match(pantryNeeds({ ...base, filling: 0.05 }).eat, /10% filling/);
  assert.match(pantryNeeds({ ...base, pinches: 0 }).bane, /squash a baneberry/);
  assert.match(pantryNeeds({ ...base, crust: 0.2 }).trades.savoury, /Not enough flour to/);
  assert.match(pantryNeeds({ ...base, crust: 0.2, filling: 0.2 }).trades.savoury, /flour and filling/);
  assert.match(pantryNeeds({ ...base, lockedUntil: (id) => (id === 'savoury' ? 10 : 0) }).trades.savoury, /Chapter 10/);
});
