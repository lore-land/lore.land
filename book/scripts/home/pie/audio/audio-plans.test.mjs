import test from 'node:test';
import assert from 'node:assert/strict';

import { colourPlan, harmonicBridgePlan, chapterArcPlan } from './harmony.mjs';
import { jazzStyleFor, registerJazzStyle, registerJazzLean, jazzPhrasePlan, compVoicingPlan, walkingBassPlan } from './jazz.mjs';
import { composePhraseVariation, themeFlourishPlan, characterArcPlan, temporalThemePlan, tropeChallengePlan, piApproximationPlan } from './story-plans.mjs';
import { roomPlan, shelfColorParams, stingPlan, ambiencePlan, materialPlan } from './scored-plans.mjs';

test('harmonicBridgePlan maps chapters onto the mod-13 ring and Pythagorean comma convergents', () => {
  const ch1 = harmonicBridgePlan(1);
  const ch14 = harmonicBridgePlan(14);
  assert.equal(ch1.book, 1);
  assert.equal(ch1.ringSeat, 1);
  assert.equal(ch1.octaveTwin, 14);
  assert.equal(ch14.book, 2);
  assert.equal(ch14.ringSeat, 1);
  assert.equal(ch14.octaveTwin, 1);
  assert.ok(ch1.commaCents > 23 && ch1.commaCents < 24);
  assert.match(ch1.earSpell, /^\^ear\{/);
});

test('custom jazz style and lean registries resolve through jazzPhrasePlan without mutating defaults', () => {
  const okStyle = registerJazzStyle('test_quartal_bright', {
    voicing: [5, 10, 14, 17],
    enclosure: false,
    layback: 0.01,
    pass: 7,
    approach: -1
  });
  assert.equal(okStyle, true);
  assert.equal(registerJazzLean('test_moment', 'test_quartal_bright'), true);
  assert.equal(jazzStyleFor('test_moment'), 'test_quartal_bright');
  const plan = jazzPhrasePlan({ motivation: 'test_moment', chapter: 3, progress: 0.4, richness: 0.8 });
  assert.equal(plan.style, 'test_quartal_bright');
  assert.deepEqual(plan.compSemis, [5, 10, 14, 17]);
  assert.equal(plan.walkLine.notes.length, 4);
  assert.ok(plan.compVoicing.every((n) => n >= 0 && n <= 16));
});

test('composePhraseVariation transforms motifs across retrograde, inversion, augmentation, and echo', () => {
  const base = themeFlourishPlan('boof', 'trick').notes;
  const retro = composePhraseVariation(base, 'retrograde');
  assert.deepEqual(retro.map((n) => n.deg), [...base].reverse().map((n) => n.deg));
  assert.deepEqual(retro.map((n) => n.at), base.map((n) => n.at));

  const inv = composePhraseVariation(base, 'invert');
  assert.equal(inv[0].deg, base[0].deg);
  assert.equal(inv[1].deg, 2 * base[0].deg - base[1].deg);

  const aug = composePhraseVariation(base, 'augment');
  assert.ok(aug[1].at > base[1].at);
  assert.ok(aug[0].dur > base[0].dur);

  const echoed = composePhraseVariation(base, 'echo', { delay: 0.2, decay: 0.5 });
  assert.equal(echoed.length, base.length * 2);
  assert.ok(echoed[echoed.length - 1].at >= base[base.length - 1].at + 0.19);
});

test('roomPlan, colourPlan, walkingBassPlan, and shelfColorParams preserve bounded acoustic invariants', () => {
  const colour = colourPlan('~', { jazz: true });
  assert.ok(colour.sung.length >= 2);
  const room = roomPlan({ ground: 'city', room: { secs: 9, damp: -2, early: [[0.01, 0.9], [0.02, 0.9]] } });
  assert.ok(room.secs <= 2.4 && room.secs >= 0.4);
  assert.ok(room.damp >= 0 && room.damp <= 1);
  const earlyEnergy = room.early.reduce((sum, [, g]) => sum + g * g, 0);
  assert.ok(earlyEnergy <= 0.5001);

  const neutral = shelfColorParams({});
  assert.equal(neutral.mode, 'unchanged');
  const boon = shelfColorParams({ boon: 5 });
  assert.equal(boon.mode, 'unchanged');
  assert.ok(boon.bright > neutral.bright);
  assert.ok(stingPlan('boon', { complete: true }).some((n) => n.part === 'cadence'));

  const walk = walkingBassPlan({ chapter: 10, progress: 0.4, bar: 1 });
  assert.equal(walk.approach, 'pedal');
  const arc = chapterArcPlan({ chapter: 9, progress: 0.9, bar: 3 });
  assert.equal(arc.withhold, true);
  assert.ok(compVoicingPlan({ bassOffset: 0, compSemis: [4, 7, 11], prevVoicing: [4, 7, 11] }).length === 3);
});

test('Book Two character motifs, characterArcPlan evolution, and worldbuilding ambiences/materials stay bounded', () => {
  for (const who of ['washer', 'crier', 'glazier', 'lockkeeper', 'clem', 'baker']) {
    const f = themeFlourishPlan(who, 'trick');
    assert.equal(f.who, who);
    assert.ok(f.notes.length >= 3);
  }
  const baneEarly = characterArcPlan('bane', 6);
  const baneSweet = characterArcPlan('bane', 20);
  assert.equal(baneEarly.phase, 'scheming');
  assert.equal(baneSweet.phase, 'orchard_jam');
  assert.notEqual(baneEarly.lean, baneSweet.lean);

  const boonEarly = characterArcPlan('boon', 6);
  const boonEnd = characterArcPlan('boon', 26);
  assert.equal(boonEnd.phase, 'carrying_plates');
  assert.ok(boonEnd.notes.length > boonEarly.notes.length);

  const washerCurtain = characterArcPlan('washer', 16);
  const washerHonour = characterArcPlan('washer', 26);
  assert.equal(washerCurtain.phase, 'behind_the_curtain');
  assert.equal(washerHonour.phase, 'place_of_honour');
  assert.ok(washerHonour.notes.length > washerCurtain.notes.length);

  for (const bed of ['scullery', 'belfry', 'canal', 'bakehouse']) {
    const a = ambiencePlan(bed);
    assert.ok(a && a.level <= 0.012);
  }
  for (const mat of ['stoneware', 'copper']) {
    const m = materialPlan(mat);
    assert.ok(m.length >= 2 && m.every((n) => n.vol <= 0.03));
  }
});

test('temporalThemePlan, tropeChallengePlan, and piApproximationPlan preserve bounded musicality and challenge progression', () => {
  const dawnGlass = temporalThemePlan({ hour: 6, theme: 'glass' });
  const nightStar = temporalThemePlan({ hour: 23, theme: 'starfield', elapsed: 180 });
  assert.equal(dawnGlass.period, 'dawn');
  assert.equal(nightStar.period, 'night');
  assert.equal(nightStar.style, 'gravy_hallway');
  assert.ok(dawnGlass.brightness > nightStar.brightness);
  assert.ok(nightStar.swingBoost > dawnGlass.swingBoost);

  const seedWap = tropeChallengePlan('wap', 'seed');
  const paidWap = tropeChallengePlan('wap', 'paid');
  assert.ok(seedWap.beatWindowMs > paidWap.beatWindowMs);
  assert.ok(paidWap.syncopation > seedWap.syncopation);
  assert.ok(paidWap.paceScale > seedWap.paceScale);
  assert.equal(paidWap.style, 'gravy_hallway');
  assert.ok(seedWap.moral.length > 10 && seedWap.notes.length >= 3);

  const pi0 = piApproximationPlan(0);
  const pi4 = piApproximationPlan(4);
  assert.equal(pi0.approx, '3');
  assert.equal(pi4.approx, '3.1415');
  assert.ok(pi4.remainder < pi0.remainder);
  assert.ok(pi4.swingBoost > pi0.swingBoost);
  assert.equal(pi4.notes.length, 5);
});
