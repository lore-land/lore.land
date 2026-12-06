// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JOKES, READ, readJoke, meet, saving, wordsOf, callbackStage, QUOTED } from './pie-jokes.mjs';
import { REACTIONS } from './pie-reactions.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const pad2 = (/** @type {number} */ n) => String(n).padStart(2, '0');
const chapters = Object.fromEntries(
  QUOTED.map((n) => [n, JSON.parse(readFileSync(resolve(ROOT, `book/content/chapters/${pad2(n)}.json`), 'utf8'))])
);
const reactions = /** @type {Record<string, ReadonlyArray<{ who: string, mood: string, deed: string }>>} */ (/** @type {unknown} */ (REACTIONS));

test('all callbacks parse cleanly, quote valid released chapters, and cover boon and bane payoffs', () => {
  assert.ok(JOKES.length >= 11, 'expected expanded callback catalogue');
  for (const { joke, rule } of READ) {
    assert.deepEqual(rule.errors, [], `${joke.id} had parse errors`);
    assert.equal(joke.beats.length, rule.count, `${joke.id} beat count mismatch`);
  }
  const signs = new Set(READ.map(({ rule }) => rule.cost?.sign));
  assert.equal(signs.has('bane'), true);
  assert.equal(signs.has('boon'), true);
  const families = new Set(READ.map(({ rule }) => rule.setup.split(':')[0]));
  assert.equal(families.has('knock'), true);
  assert.equal(families.has('take'), true);
});

test('callbackStage progresses setup -> turn -> payoff cleanly', () => {
  const kiln = READ.find((r) => r.joke.id === 'kiln');
  assert.ok(kiln);
  const counts = {};
  const m1 = meet('knock:pane', { carrier: 'porter', heard: {}, counts });
  const m2 = meet('knock:pane', { carrier: 'porter', heard: {}, counts });
  const m3 = meet('knock:pane', { carrier: 'porter', heard: {}, counts });
  const m4 = meet('knock:pane', { carrier: 'porter', heard: {}, counts });
  assert.ok(m1 && m2 && m3);
  assert.equal(m4, null, 'callback must only land once per carry');
  assert.equal(callbackStage(m1).stage, 'setup');
  assert.equal(callbackStage(m1).label, 'Setup 1/3');
  assert.equal(callbackStage(m2).stage, 'turn');
  assert.equal(callbackStage(m2).label, 'Turn 2/3');
  assert.equal(callbackStage(m3).stage, 'payoff');
  assert.equal(callbackStage(m3).label, 'Payoff 3/3');
  assert.equal(wordsOf(m3.beat, { reactions, chapters, moment: 'knock:pane' })?.words, 'The bonk-kiln, which forgives old blows into new glass, is booked until spring.');
});

test('specific divider callback for genie outranks family knock callback without breaking priced', () => {
  const counts = {};
  const heard = { 'rumour-haggle': '2026-12-06' };
  const s1 = meet('knock:dividers', { carrier: 'genie', heard, counts });
  const s2 = meet('knock:dividers', { carrier: 'genie', heard, counts });
  assert.equal(s1?.joke.id, 'sliver');
  assert.equal(s2?.joke.id, 'sliver');
  assert.equal(s2?.last, true);
  assert.equal(wordsOf(s2.beat, { reactions, chapters })?.words, 'Pie-dividers never come out even; the sliver left over is the luck.');

  // Meanwhile, three pane knocks still land priced cleanly.
  const pCounts = {};
  assert.equal(meet('knock:pane', { carrier: 'genie', heard, counts: pCounts }), null);
  assert.equal(meet('knock:pane', { carrier: 'genie', heard, counts: pCounts }), null);
  const p3 = meet('knock:pane', { carrier: 'genie', heard, counts: pCounts });
  assert.equal(p3?.joke.id, 'priced');
  assert.equal(p3?.last, true);
  assert.equal(saving({ carrier: 'genie', heard, counts: pCounts }, reactions).length, 0);
});

test('take:glimpse and take:fed callbacks arm on heard margins and never fire for the unnamed figure', () => {
  const heard = { boonberry: '2026-12-06', 'rumour-clowns': '2026-12-06' };
  const cCounts = {};
  const g1 = meet('take:glimpse', { carrier: 'clown', heard, counts: cCounts });
  const g2 = meet('take:glimpse', { carrier: 'clown', heard, counts: cCounts });
  assert.equal(g1?.joke.id, 'noticed');
  assert.equal(g2?.joke.id, 'noticed');
  assert.equal(g2?.last, true);

  const pCounts = {};
  const f1 = meet('take:fed', { carrier: 'porter', heard, counts: pCounts });
  const f2 = meet('take:fed', { carrier: 'porter', heard, counts: pCounts });
  const f3 = meet('take:fed', { carrier: 'porter', heard, counts: pCounts });
  assert.equal(f1?.joke.id, 'secondpie');
  assert.equal(f2?.joke.id, 'secondpie');
  assert.equal(f3?.joke.id, 'secondpie');
  assert.equal(wordsOf(f3.beat, { reactions, chapters })?.words, 'No second pie.');

  // Unnamed figure never carries a callback.
  assert.equal(meet('knock:pane', { carrier: 'figure', heard, counts: {} }), null);
  assert.equal(meet('take:fed', { carrier: 'figure', heard, counts: {} }), null);
  assert.ok(readJoke('?joke[bad]{ @carrier[figure] ~setup[knock:pane] %count[2] ^payoff[lanes] =bane@porter{ @pane } }').errors.length > 0);
});
