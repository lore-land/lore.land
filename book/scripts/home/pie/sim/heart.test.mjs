// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEART, HEART_EVENTS, edgeHolds, handsOf, heartAfter, heartDrift, moodOfHeart, stepAtEdge } from './heart.mjs';

test('kindness and deftness raise the heart, a knock lowers it, and it stays between 0 and 1', () => {
  assert.ok(heartAfter(0.5, 'satisfied') > 0.5);
  assert.ok(heartAfter(0.5, 'knocked') < 0.5);
  assert.equal(heartAfter(0.95, 'egg'), 1);
  assert.equal(heartAfter(0.05, 'knocked'), 0);
  assert.equal(heartAfter(0.5, 'something_else'), 0.5);
});

test('every event the heart answers is one the game raises', () => {
  const game = ['../../pie-game.mjs', './garden-run.mjs'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  Object.keys(HEART_EVENTS).forEach((event) => assert.ok(game.includes(`'${event}'`), `${event} is never raised`));
});

test('left alone, the heart drifts back to the middle and stops there', () => {
  let h = 1;
  for (let i = 0; i < 6000; i += 1) h = heartDrift(h, 1 / 60);
  assert.equal(h, HEART.start);
  assert.ok(heartDrift(0.2, 1) > 0.2);
});

test('a content carrier has steadier hands and longer at the edge; never worse than a little worse', () => {
  const low = handsOf(0);
  const high = handsOf(1);
  assert.ok(high.settle > low.settle && high.jostle < low.jostle && high.teeter > low.teeter);
  assert.ok(low.settle >= 0.8 && low.jostle <= 1.2, 'a sad carrier is only a little worse');
  assert.ok(low.teeter >= 0.3 && high.teeter <= 1, 'the edge is a moment, not a pause');
  assert.equal(moodOfHeart(0.9), 'glad');
  assert.equal(moodOfHeart(0.1), 'worried');
  assert.equal(moodOfHeart(0.5), 'calm');
});

test('at the edge, a step toward the lean catches the pie, and any other falls', () => {
  assert.equal(stepAtEdge(1, 0.6), 'caught');
  assert.equal(stepAtEdge(-1, 0.6), 'fell');
  assert.equal(stepAtEdge(1, 0), 'fell');
  assert.ok(edgeHolds({ cool: 0 }) && !edgeHolds({ cool: 2 }) && !edgeHolds({ cool: 0, spilling: true }));
});
