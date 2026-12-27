import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ELEMENTS, elementOf, lendsBy, kindsOf } from './elements.mjs';
import { WAYS } from './ways.mjs';
import { INGREDIENTS } from './sequences.mjs';
import { GOOD_OF } from './arrange.mjs';
import { KNOCKS, LOW, SLIPS, WIDE, SCENES } from '../../pie-world.mjs';

test('everything the road can lay, knock with or slip on has its line', () => {
  const made = [...readFileSync(new URL('./rows-run.mjs', import.meta.url), 'utf8').matchAll(/case '([a-z_]+)':/g)].map((m) => m[1]);
  const kinds = new Set([...made, ...Object.keys(KNOCKS), ...LOW, ...SLIPS, ...WIDE, ...SCENES.flatMap((s) => [...s.kinds, ...(s.low || [])])]);
  const missing = [...kinds].filter((kind) => !Object.hasOwn(ELEMENTS, kind));
  assert.deepEqual(missing, []);
});

test('what stands low or wide here is what the lanes let a hop over or lay across', () => {
  Object.entries(ELEMENTS).forEach(([kind, e]) => {
    if (e.stands === 'low') assert.ok(LOW.has(kind), `${kind} is low here and not in the lanes`);
    if (e.stands === 'wide') assert.ok(WIDE.has(kind), `${kind} is wide here and not in the lanes`);
    if (e.stands === 'tall') assert.ok(!LOW.has(kind), `${kind} is tall here and hoppable in the lanes`);
    if (e.lends?.hop) assert.ok(LOW.has(kind), `${kind} lends by a hop, so it has to be hoppable`);
  });
});

test('a thing lends only ways there are, and goes in the bowl only as something the bowl knows', () => {
  Object.entries(ELEMENTS).forEach(([kind, e]) => {
    Object.values(e.lends || {}).forEach((way) => assert.ok(Object.hasOwn(WAYS, way), `${kind}: ${way}`));
    if (e.into) assert.ok(Object.hasOwn(INGREDIENTS, e.into), `${kind}: ${e.into}`);
  });
  Object.keys(INGREDIENTS).forEach((item) => { assert.ok(kindsOf(item).length, `${item} has something on the road`); assert.ok(GOOD_OF[item], `${item} can be laid for`); });
  assert.equal(lendsBy('stone', 'hop'), 'toss');
  assert.equal(lendsBy('stone', 'step'), '');
  assert.equal(elementOf('no such thing').stands, 'tall');
});
