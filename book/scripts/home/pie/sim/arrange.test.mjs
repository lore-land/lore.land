import test from 'node:test';
import assert from 'node:assert/strict';
import { GOOD_OF, orderGoods, placeOnLine, placeOver, wantsOf } from './arrange.mjs';
import { createSupply, LENT } from './supply.mjs';
import { SEQUENCES, bowlAfter, towardOf } from './sequences.mjs';

const seeded = (seed = 7) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const CHANCES = { pile: 0.19, berry: 0.2, baneberry: 0.08, boneberry: 0.05, warm: 0.075 };
const ITEM = Object.fromEntries(Object.entries(GOOD_OF).map(([item, good]) => [good, item]));

/** A carrier who catches everything laid, on a road laid by chance or arranged. */
function carry(rows, arranged, seed) {
  const rand = seeded(seed);
  const supply = createSupply(rand);
  const came = {}; let made = 0; let bowl = [];
  for (let r = 0; r < rows; r += 1) {
    const due = Object.entries(CHANCES).filter(([g, p]) => supply.due(g, p)).map(([g]) => g);
    const laid = arranged ? orderGoods(due, { wants: wantsOf(towardOf(bowl)), here: Object.keys(CHANCES), supply, rand }) : due;
    laid.forEach((g) => { came[g] = (came[g] || 0) + 1; const got = bowlAfter(bowl, ITEM[g]); bowl = got.bowl; if (got.made) made += 1; });
  }
  return { came, made };
}

test('arranged, each good still comes as often as its chance says', () => {
  const rows = 12000;
  const { came } = carry(rows, true, 11);
  Object.entries(CHANCES).forEach(([g, p]) => assert.ok(Math.abs(came[g] / rows - p) < p * 0.05 + 0.002, `${g}: ${(came[g] / rows).toFixed(4)} for ${p}`));
});

test('and the same goods make a good many more recipes', () => {
  const by = carry(12000, false, 11).made;
  const arranged = carry(12000, true, 11).made;
  assert.ok(arranged > by * 1.35, `${by} by chance, ${arranged} arranged`);
});

test('a good is lent only so far, and one that cannot come here is never asked for', () => {
  const supply = createSupply(seeded(3));
  let lent = 0;
  while (supply.lend('berry')) lent += 1;
  assert.ok(lent <= Math.ceil(LENT + 1));
  const laid = orderGoods(['pile'], { wants: ['warm'], here: ['pile', 'berry'], supply: createSupply(seeded(3)), rand: () => 0 });
  assert.deepEqual(laid, ['pile']);
  assert.deepEqual(orderGoods([], { supply, rand: Math.random }), []);
});

test('what the bowl waits for is said as goods on the road, nearest recipe first', () => {
  assert.deepEqual(wantsOf([]), []);
  const wants = wantsOf(towardOf(['berry', 'berry']));
  assert.deepEqual([...wants].sort(), ['baneberry', 'warm']);
  Object.values(SEQUENCES).flat().forEach((item) => assert.ok(GOOD_OF[item]));
});

test('a fruit goes beyond a low thing in reach, a landing away; an arrow points at someone and back into the road', () => {
  assert.equal(placeOver([], 2, 200, () => 0), null);
  assert.equal(placeOver([0], 4, 200, () => 0), null, 'too far to reach');
  const over = placeOver([1, 4], 2, 200, () => 0);
  assert.equal(over.lane, 1);
  assert.ok(over.beyond >= 72 && over.beyond <= 112);
  assert.equal(placeOver([1], 2, 200, () => 0.99), null, 'not every time');
  const edge = placeOnLine({ lane: 4, angle: 0.5 }, 5, () => 0);
  assert.deepEqual([edge.angle, edge.lane], [-0.5, 3]);
  const mid = placeOnLine({ lane: 2, angle: -0.3 }, 5, () => 0);
  assert.deepEqual([mid.angle, mid.lane], [-0.3, 1]);
});
