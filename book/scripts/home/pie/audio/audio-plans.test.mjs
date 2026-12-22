import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { colourPlan, LEVEL_CELLS, harmonicBridgePlan, chapterArcPlan, chapterCadencePlan, FIELD_PITCH_SEMITONES, FIELD_DOUBLING_WALK, FIELD_TRIADS, FIELD_QUARTETS, SHELF_ENTRY, fieldChapterPlan, callAnswerTimingPlan } from './harmony.mjs';
import { jazzStyleFor, registerJazzStyle, registerJazzLean, jazzPhrasePlan, compVoicingPlan, walkingBassPlan } from './jazz.mjs';
import { pitchName, pocketNote } from './pocket-note.mjs';
import { composePhraseVariation, themeFlourishPlan, characterArcPlan, temporalThemePlan, tropeChallengePlan, piApproximationPlan, characterCounterpointPlan, chapterIncipitPlan, callbackCuePlan, responseGrammarPlan, companionAcousticPlan, carrierRhythmSignature, rainCheckPlan } from './story-plans.mjs';
import { setSoundConfig, setSoundFeel, setSoundPlace } from '../../pie-sound.mjs';
import { roomPlan, shelfColorParams, stingPlan, ambiencePlan, materialPlan } from './scored-plans.mjs';
import { readLevels } from '../../pie-rhythm.mjs';
import { motifMemoryPlan } from '../../../modules/audio-model.mjs';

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
  assert.equal(ch1.shelfEntry.bonk.semi, SHELF_ENTRY.bane.semi);
  assert.equal(ch1.shelfEntry.honk.semi, SHELF_ENTRY.boon.semi);
  assert.equal(ch1.shelfEntry.bonk.enters, 'bane');
  assert.equal(ch1.shelfEntry.honk.enters, 'boon');
  assert.equal(ch1.shelfEntry.bone.semi, 7);
});

test('a pocket note borrows the pulse and the nearest note, and leaves the bar grid out', () => {
  assert.equal(pitchName(293.66), 'D');
  assert.equal(pitchName(392), 'G');
  const bone = pocketNote({ chapter: 1, shelf: 'bone' });
  assert.match(bone.note, /Chapter 01/);
  assert.match(bone.note, /96 beats in a minute, near D/);
  assert.match(bone.note, /Bone keeps a fifth/);
  assert.match(bone.note, /marimba/);
  assert.match(bone.note, /Opening, then rising/);
  assert.match(bone.note, /Nothing brought in/);
  assert.doesNotMatch(bone.note, /Suno|\[Verse\]|\[Chorus\]|BPM/);
  const sung = pocketNote({ chapter: 9, shelf: 'honk', lines: 'Private line' });
  assert.match(sung.note, /112 beats in a minute, near G/);
  assert.match(sung.note, /answers late/);
  assert.match(sung.note, /Private line/);
  assert.match(sung.note, /not part of the tune/);
  assert.match(pocketNote({ chapter: 7, shelf: 'boon' }).note, /The cell swings/);
  assert.match(pocketNote({ chapter: 99, shelf: 'nope' }).note, /96 beats in a minute/);
  assert.match(pocketNote({ chapter: 99, shelf: 'nope' }).note, /Bone keeps a fifth/);
});

test('bonk and honk enter bane and boon instead of keeping styles of their own', () => {
  assert.equal(jazzStyleFor('bonk'), jazzStyleFor('bane'));
  assert.equal(jazzStyleFor('honk'), jazzStyleFor('boon'));
  const room = { chapter: 3, progress: 0.3, richness: 0.4 };
  assert.equal(jazzPhrasePlan({ ...room, presence: 'bonk' }).style, 'bebop_bite');
  assert.equal(jazzPhrasePlan({ ...room, presence: 'honk' }).style, 'lydian_court');
  assert.equal(jazzPhrasePlan({ ...room, presence: 'bone' }).style, 'open_quartal');
  assert.equal(jazzPhrasePlan({ chapter: 15, progress: 0.3, presence: 'bonk' }).style, 'bebop_bite');
  assert.equal(jazzPhrasePlan({ chapter: 15, progress: 0.3, presence: 'honk' }).style, 'lydian_court');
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

test('characterCounterpointPlan and chapterIncipitPlan compose bounded multi-voice chapter musicality', () => {
  const b1 = characterCounterpointPlan('boof', 1, { motif: [0, 2, 4, 7], settled: false });
  const b2 = characterCounterpointPlan('clem', 23, { motif: [0, 5, 7, 5], settled: true });
  assert.equal(b1.book, 1);
  assert.equal(b2.book, 2);
  assert.ok(b1.notes.length >= 2 && b2.notes.length >= 3);
  assert.ok(b2.notes.every((n) => n.vol > 0 && n.vol <= 0.03));

  const inc = chapterIncipitPlan(26, [0, 2, 4, 7, 9, 12], { jazz: true });
  assert.equal(inc.bassSemi, -12);
  assert.equal(inc.bloomSemi, 14);
  assert.equal(inc.notes.length, 8);
  assert.deepEqual(inc.notes.map((note) => note.at), [0, 0, 2, 4, 6, 8, 10, 12]);
  assert.equal(inc.notes[0].voice, 'marimba');
  assert.equal(inc.notes.at(-1).voice, 'vibes');
  assert.equal(chapterIncipitPlan(1, [0, 4], { minor: true }).bloomSemi, 15);
  assert.equal(chapterIncipitPlan(1, [0, 4], { open: true }).bloomSemi, 17);
  assert.deepEqual(characterCounterpointPlan('boof', 1, { motif: null }).notes.map((note) => note.at), [1, 2]);
  for (const note of chapterIncipitPlan(1, [NaN, Infinity]).notes) {
    assert.ok(Number.isFinite(note.semi));
  }
});

test('every authored chapter development is played in order and resolves', () => {
  const text = readFileSync(new URL('../../../../../.spw/runtime/pie-levels.spw', import.meta.url), 'utf8');
  const { levels } = readLevels(text);
  assert.equal(Object.keys(levels).length, 26);
  for (const [chapter, level] of Object.entries(levels)) {
    assert.equal(level.development?.length, 8, `chapter ${chapter} has an eight-bar development`);
    const phrase = level.development.map((_, bar) => motifMemoryPlan({ motif: level.motif, development: level.development, bar, guideTone: 5 }));
    assert.deepEqual(phrase.map((plan) => plan.form), level.development, `chapter ${chapter} follows its written forms`);
    assert.equal(phrase.at(-1).form, 'resolve', `chapter ${chapter} closes its phrase`);
    assert.equal(phrase.at(-1).notes.at(-1), 5, `chapter ${chapter} reaches its guide tone`);
  }
});

test('GF(13) boonhonk field musical model keeps mirrors as tritones, answers as inversions, and zero as a rest', () => {
  // Doubling walk generates the chromatic scale 0..11 in order.
  assert.deepEqual(FIELD_DOUBLING_WALK.map((seat) => FIELD_PITCH_SEMITONES[seat]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  // Mirrors (n + m = 13) sit a tritone apart.
  for (let n = 1; n <= 12; n += 1) {
    const a = fieldChapterPlan(n);
    const m = fieldChapterPlan(a.mirrorSeat);
    assert.equal(Math.abs(a.semitones - m.semitones), 6, `mirror pair ${n} and ${a.mirrorSeat} is a tritone`);
    const ans = fieldChapterPlan(a.answerSeat);
    assert.equal((a.semitones + ans.semitones) % 12, 0, `answer pair ${n} and ${a.answerSeat} inverts around 0`);
  }
  // Imaginary roots 5 & 8 are both mirror and answer of each other.
  assert.equal(fieldChapterPlan(5).isImaginary, true);
  assert.equal(fieldChapterPlan(8).isImaginary, true);
  assert.equal(fieldChapterPlan(5).mirrorSeat, 8);
  assert.equal(fieldChapterPlan(5).answerSeat, 8);
  // Zero chapters (13 and 26) end on a rest.
  for (const z of [13, 26]) {
    const plan = fieldChapterPlan(z);
    assert.equal(plan.isZero, true);
    assert.equal(plan.semitones, null);
    assert.equal(plan.endsOnRest, true);
  }
  // Triads and quartets partition 1..12 cleanly.
  assert.deepEqual([...FIELD_TRIADS.flat()].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual([...FIELD_QUARTETS.flat()].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  // Book Two chapters carry their own harmonic cells.
  assert.equal(chapterArcPlan({ chapter: 18, progress: 0.9, bar: 0 }).single, true);
  assert.equal(chapterArcPlan({ chapter: 20, progress: 0.4, bar: 1 }).complement, true);
  assert.equal(chapterArcPlan({ chapter: 23, progress: 0.4, bar: 1 }).pedalHolds, true);
  assert.equal(chapterArcPlan({ chapter: 26, progress: 0.9, bar: 0 }).tries, true);
});

test('callAnswerTimingPlan distinguishes early, held, and open call-and-answer phrasing', () => {
  const early = callAnswerTimingPlan({ pulseBpm: 104, mode: 'early', barPairs: 2 });
  const held = callAnswerTimingPlan({ pulseBpm: 104, mode: 'held', barPairs: 2 });
  const open = callAnswerTimingPlan({ pulseBpm: 104, mode: 'open', barPairs: 2 });
  assert.equal(early.companyEnters, false);
  assert.ok(early.replyBeatInPair < early.releaseBeatInPair);
  assert.equal(held.companyEnters, true);
  assert.ok(held.replyBeatInPair > held.releaseBeatInPair);
  assert.ok(held.events.some((e) => e.role === 'company'));
  assert.equal(open.spaceOpen, true);
  assert.equal(open.events.some((e) => e.role === 'honk'), false);
  assert.equal(open.workPulseBeats.length, 16);
});

test('responseGrammarPlan, companionAcousticPlan, carrierRhythmSignature, and setSoundConfig validation stay bounded', () => {
  assert.deepEqual(responseGrammarPlan('catch').intervals, [0, 2]);
  assert.deepEqual(responseGrammarPlan('knock').intervals, [0, -6]);
  assert.deepEqual(responseGrammarPlan('satisfied').intervals, [7, 0]);
  assert.deepEqual(responseGrammarPlan('just_right').intervals, [0, 4, 7, 12]);

  assert.equal(companionAcousticPlan('fool').delayBeats, 1);
  assert.equal(companionAcousticPlan('washer').padThin, true);
  assert.equal(companionAcousticPlan('washer').notes.length, 0);
  assert.equal(companionAcousticPlan('honk_cross', { pan: 0.5 }).pan, -0.5);
  assert.ok(companionAcousticPlan('genie', { price: 5 }).notes[0].semi > companionAcousticPlan('genie', { price: 1 }).notes[0].semi);

  assert.equal(carrierRhythmSignature('figure').voiced, false);
  assert.equal(carrierRhythmSignature('figure').restsCount, true);
  assert.equal(carrierRhythmSignature('clown').idiom, 'offbeat');

  // setSoundConfig reports clamped and unknown terms cleanly without throwing.
  const report = setSoundConfig({ swing: 'lilt', roomAir: 9, badKey: 'x', layers: { clowns: 2.5, ghost: 1 } });
  assert.equal(report.ok, false);
  assert.ok(report.applied.includes('swing'));
  assert.ok(report.clamped.some((c) => c.key === 'roomAir' && c.applied === 1.8));
  assert.ok(report.clamped.some((c) => c.key === 'layers.clowns' && c.applied === 1.5));
  assert.ok(report.unknown.includes('badKey'));
  assert.ok(report.unknown.includes('layers.ghost'));
  // Restore clean defaults.
  setSoundConfig({ swing: 'chapter', roomAir: 1, layers: { clowns: 1 } });
  setSoundFeel('field');
  setSoundPlace({ chapter: 7, level: { root: 293.66, tempo: 96, motif: [2, 4, 7] } });
  setSoundFeel('written');
});

test('all 26 chapters own LEVEL_CELLS, distinct incipit voices, chapterCadencePlan, and callbackCuePlan', () => {
  const validVoices = new Set(['marimba', 'kalimba', 'vibes', 'celesta', 'musicBox', 'honk']);
  const ids = new Set();
  const incipitVoices = new Set();
  for (let ch = 1; ch <= 26; ch += 1) {
    const cell = LEVEL_CELLS[ch];
    assert.ok(cell, `chapter ${ch} missing LEVEL_CELLS entry`);
    assert.ok(cell.id && !ids.has(cell.id), `duplicate or empty cell id for chapter ${ch}`);
    ids.add(cell.id);
    assert.ok(cell.leadVoice && validVoices.has(cell.leadVoice), `invalid leadVoice for chapter ${ch}`);
    const inc = chapterIncipitPlan(ch, [0, 4, 7]);
    incipitVoices.add(inc.leadVoice);
    assert.ok(inc.notes.length >= 5);
  }
  assert.ok(incipitVoices.size >= 4, 'expected diverse chapter incipit voices across 26 chapters');

  const cadWithhold = chapterCadencePlan({ chapter: 9, outcome: 'carried' });
  assert.equal(cadWithhold.homeBass, -5);
  const cadSingle = chapterCadencePlan({ chapter: 14, outcome: 'carried' });
  assert.equal(cadSingle.homeSemis.length, 1);
  assert.equal(cadSingle.approachSemis.length, 1);
  const cadBackdoor = chapterCadencePlan({ chapter: 2, outcome: 'carried' });
  assert.equal(cadBackdoor.approachBass, -14);
  const cadTries = chapterCadencePlan({ chapter: 15, outcome: 'carried' });
  assert.equal(cadTries.approachSemis.length, 3);
  const cadZeroRest = chapterCadencePlan({ chapter: 13, outcome: 'carried', field: true, endsOnRest: true });
  assert.equal(cadZeroRest.restOnly, true);
  assert.equal(cadZeroRest.homeSemis.length, 0);

  const cbSetup = callbackCuePlan({ stage: 'setup', step: 1, count: 3, sign: 'bane' });
  const cbTurn = callbackCuePlan({ stage: 'turn', step: 2, count: 3, sign: 'bane' });
  const cbBane = callbackCuePlan({ stage: 'payoff', step: 3, count: 3, sign: 'bane' });
  const cbBoon = callbackCuePlan({ stage: 'payoff', step: 3, count: 3, sign: 'boon' });
  assert.equal(cbSetup.notes.length, 2);
  assert.equal(cbTurn.notes.length, 3);
  assert.equal(cbBane.notes[0].voice, 'tock');
  assert.equal(cbBoon.notes[0].voice, 'marimba');
  for (const cue of [cbSetup, cbTurn, cbBane, cbBoon]) {
    for (const note of cue.notes) {
      assert.ok(note.vol > 0 && note.vol <= 0.035);
    }
  }
});

test('rain check resolves in the first speaker’s voice and leaves the silent carrier a rest', () => {
  for (const who of ['clerk', 'bread_neighbor']) {
    const offer = rainCheckPlan(who, 'offer', 'porter', 0.125).notes;
    const repeat = rainCheckPlan(who, 'again', 'porter', 0.125).notes;
    assert.equal(repeat[1].at, offer[1].at * 2);
    const other = who === 'clerk' ? 'bread_neighbor' : 'clerk';
    const answer = (carrier) => rainCheckPlan(other, 'answer', carrier, 0.125).notes;
    assert.equal(answer('figure').length, 3);
    assert.equal(answer('figure').at(-1).voice, offer[0].voice);
    assert.equal(answer('figure').at(-1).deg, 0);
    assert.equal(answer('porter').length, 4);
    assert.ok(answer('porter')[2].at > answer('clown')[2].at);
    assert.equal(answer('porter').at(-1).at, 0.625);
  }
});
