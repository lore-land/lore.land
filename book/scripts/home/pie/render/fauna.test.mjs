// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BODIES, TURN, herdOf, namedBy, planFauna, residentsOf } from './fauna.mjs';

const almanac = JSON.parse(readFileSync(new URL('../../../../content/world/almanac.json', import.meta.url), 'utf8'));
const wonders = almanac.wonders;
const W = 360;
const H = 560;
const at = (/** @type {Partial<Parameters<typeof planFauna>[0]>} */ more) => planFauna({ residents: residentsOf(14, wonders), density: 1, t: 3, scroll: 120, W, H, ...more });

test('every creature in the almanac has a body, and every body is a creature', () => {
  const creatures = wonders.filter((/** @type {{ kind: string }} */ w) => w.kind === 'creature').map((/** @type {{ id: string }} */ w) => w.id).sort();
  assert.deepEqual(Object.keys(BODIES).sort(), creatures);
});

test('a chapter has all its residents, not a chosen few, and they take turns at the sides', () => {
  const fourteen = residentsOf(14, wonders);
  assert.ok(fourteen.length >= 8, `Chapter Fourteen has ${fourteen.length}`);
  const seen = new Set();
  for (let turn = 0; turn < 8; turn += 1) at({ t: turn * TURN + 4 }).forEach((s) => seen.add(s.id));
  assert.deepEqual([...seen].sort(), fourteen.map((c) => c.id).sort());
  assert.equal(residentsOf(24, wonders).length, 0, 'a chapter the almanac gives nobody stays empty');
});

test('a creature the page names comes out, even where it is not a resident; a word inside a word does not count', () => {
  const herd = herdOf(wonders);
  assert.deepEqual(namedBy('The weathercocks on the roof swung round.', herd).map((c) => c.id), ['weathercocks']);
  assert.deepEqual(namedBy('She was a pagefoxglove sort of person.', herd), []);
  const guests = namedBy('The weathercocks swung round.', herd);
  assert.ok(at({ residents: [], named: guests }).some((s) => s.id === 'weathercocks'));
});

test('nobody at the sides stands in a lane: edge creatures keep to the edges, sky ones to the far sky, whales under it', () => {
  for (let n = 1; n <= 26; n += 1) {
    for (const t of [0.4, 7, 19.3, 41]) {
      planFauna({ residents: residentsOf(n, wonders), density: 2, t, scroll: t * 60, W, H, carrier: { x: 36, y: 468 } }).forEach((s) => {
        if (s.band === 'edge') assert.ok(s.x <= 24 || s.x >= W - 24, `Chapter ${n}: ${s.id} at x ${s.x}`);
        if (s.band === 'sky') assert.ok(s.y < 200, `Chapter ${n}: ${s.id} low in the sky at ${s.y}`);
        if (s.band === 'under') assert.ok(s.a <= 0.2, `Chapter ${n}: ${s.id} too solid under the road`);
        assert.ok(s.a <= 0.86);
      });
    }
  }
});

test('the same moment gives the same animals, and a still board does not move them', () => {
  assert.deepEqual(at({}), at({}));
  assert.deepEqual(at({ still: true, t: 3, scroll: 100 }), at({ still: true, t: 90, scroll: 4000 }));
  assert.deepEqual(at({ density: 0 }), []);
  assert.ok(at({ density: 2 }).length > at({ density: 1 }).length);
});

test('nobody teleports: far into a carry, a frame moves each neighbour a step, or round from the foot to the head', () => {
  for (const n of [2, 13, 14, 26]) {
    for (let i = 0; i < 40; i += 1) {
      const t = 200 + i * 0.37;
      const scroll = 30000 + i * 71;
      const a = planFauna({ residents: residentsOf(n, wonders), density: 1, t, scroll, W, H });
      const b = planFauna({ residents: residentsOf(n, wonders), density: 1, t: t + 0.016, scroll: scroll + 2, W, H });
      if (a.length !== b.length || a.some((s, k) => s.id !== b[k].id)) continue;   // the turn changed over
      a.forEach((s, k) => { const dy = Math.abs(b[k].y - s.y); assert.ok(dy < 24 || dy > H * 0.8, `Chapter ${n}: ${s.id} jumped ${dy.toFixed(0)} in a frame`); });
    }
  }
});

test('habits from the almanac: geese fly in nines, a pigeon sleeps through, a cricket hushes, the stag is only prints', () => {
  const only = (/** @type {string} */ id, /** @type {Record<string, unknown>} */ more = {}) => planFauna({ residents: herdOf(wonders).filter((c) => c.id === id), density: 1, t: 2.9, scroll: 0, W, H, ...more });
  assert.equal(only('jazz-geese').length, 9);
  const pigeon = only('gate-pigeons')[0];
  assert.equal(only('gate-pigeons', { carrier: { x: pigeon.x, y: pigeon.y + 18 } })[0].state, 'waiting');
  const cricket = only('hum-crickets')[0];
  assert.equal(only('hum-crickets', { carrier: { x: cricket.x, y: cricket.y + 18 } })[0].state, 'hushed');
  assert.ok(only('lag-stag').every((s) => s.shape === 'prints'));
  assert.ok(only('echo-wrens').some((s) => s.state === 'echo'));
});
