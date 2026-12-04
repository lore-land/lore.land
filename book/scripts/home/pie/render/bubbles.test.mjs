import test from 'node:test';
import assert from 'node:assert/strict';
import { bubblesOf } from './bubbles.mjs';

const carrier = { y: 600 };

test('who has a bubble ahead, and what is in it', () => {
  const things = [
    { kind: 'bread_neighbor', y: 400, loaf: true },
    { kind: 'mime', y: 300 }, { kind: 'mimewall', y: 300 },
    { kind: 'beaver', y: 200 },
    { kind: 'stone', y: 350 }
  ];
  const got = bubblesOf(things, carrier);
  assert.deepEqual(got.map((b) => [b.thing.kind, b.kind, b.glyph]), [['bread_neighbor', 'thought', 'loaf'], ['mime', 'action', 'pane'], ['beaver', 'thought', 'hourglass']]);
});

test('a mime never speaks, and mimes nothing once its pane is broken', () => {
  const broken = bubblesOf([{ kind: 'mime', y: 300 }, { kind: 'mimewall', y: 300, shattered: true }], carrier);
  assert.equal(broken.length, 0);
  const all = bubblesOf([{ kind: 'mime', y: 300 }, { kind: 'mimewall', y: 300 }], carrier);
  assert.ok(all.every((b) => b.kind !== 'speech' && !b.text));
});

test('a neighbour who has shared before thinks of you; a satisfied clown says its word; at most a few at once', () => {
  assert.equal(bubblesOf([{ kind: 'bread_neighbor', y: 400, loaf: true }], carrier, { neighbourKnown: true })[0].glyph, 'heart');
  assert.deepEqual(bubblesOf([{ kind: 'clown', y: 400, wapped: true, wapT: 0.3, said: 'Ha!' }], carrier).map((b) => [b.kind, b.text]), [['speech', 'Ha!']]);
  const many = Array.from({ length: 9 }, (_, i) => ({ kind: 'beaver', y: 100 + i * 30 }));
  assert.equal(bubblesOf(many, carrier).length, 4);
  assert.equal(bubblesOf([{ kind: 'beaver', y: 590 }], carrier).length, 0, 'nothing right at the carrier');
});
