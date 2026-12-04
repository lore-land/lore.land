import test from 'node:test';
import assert from 'node:assert/strict';
import { createSupply, laneFor, GIVE } from './supply.mjs';

const seeded = (seed = 7) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

test('each good comes as often as its chance says, and never after a long drought', () => {
  for (const chance of [0.05, 0.11, 0.2, 0.34]) {
    const supply = createSupply(seeded(13));
    const rows = 20000;
    let came = 0; let last = 0; let longest = 0;
    for (let r = 1; r <= rows; r += 1) {
      if (supply.due('berry', chance)) { came += 1; longest = Math.max(longest, r - last); last = r; }
    }
    assert.ok(Math.abs(came / rows - chance) < chance * 0.03, `chance ${chance}: came ${came / rows}`);
    assert.ok(longest <= Math.ceil((1 + 2 * GIVE) / chance) + 1, `chance ${chance}: a drought of ${longest} rows`);
  }
});

test('the gaps are steadier than a coin flip on every row', () => {
  const rand = seeded(29);
  const supply = createSupply(rand);
  const coin = seeded(31);
  const gapsOf = (hit) => { const g = []; let last = 0; for (let r = 1; r <= 20000; r += 1) if (hit()) { g.push(r - last); last = r; } return g; };
  const cv = (g) => { const m = g.reduce((a, b) => a + b, 0) / g.length; return Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / g.length) / m; };
  const ours = cv(gapsOf(() => supply.due('berry', 0.2)));
  const flips = cv(gapsOf(() => coin() < 0.2));
  assert.ok(ours < flips * 0.5, `cv ${ours.toFixed(2)} vs a coin's ${flips.toFixed(2)}`);
});

test('a chance of nothing banks nothing, and a good owed comes on the next row', () => {
  const supply = createSupply(seeded(5));
  for (let r = 0; r < 500; r += 1) assert.equal(supply.due('boneberry', 0), false);
  let first = 0;
  while (!supply.due('pile', 0.2)) first += 1;
  supply.owe('pile');
  assert.equal(supply.due('pile', 0.2), true);
});

test('goods take different lanes in a row, near the way through, and baneberries lie off it', () => {
  const rand = seeded(3);
  const counts = { berry: [0, 0, 0], baneberry: [0, 0, 0] };
  for (let i = 0; i < 6000; i += 1) {
    const safe = i % 5;
    const free = [0, 1, 2, 3, 4];
    const taken = new Set();
    const a = laneFor('berry', free, taken, safe, rand); taken.add(a);
    const b = laneFor('baneberry', free, taken, safe, rand);
    assert.notEqual(a, b);
    counts.berry[Math.min(2, Math.abs(a - safe))] += 1;
    counts.baneberry[Math.min(2, Math.abs(b - safe))] += 1;
  }
  assert.ok(counts.berry[1] > counts.berry[2], 'a berry is most often a step from the way');
  assert.ok(counts.baneberry[0] < counts.berry[0], 'a baneberry is less often on the way than a berry');
  assert.equal(laneFor('berry', [2], new Set([2]), 2, rand), null);
});
