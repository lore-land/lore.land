#!/usr/bin/env node
// @ts-check
/**
 * sound-check.mjs — the scored hooks (pie-sound.mjs, the sound-design trial) held to what scored.spw promises, without a
 * speaker (npm run sound:check). Sound can be measured, not judged: this checks the plans, not how they sound.
 *   the bed's colour stays in range, an even vector is the bed as it was, and no shelf is a key or a mode
 *   stings plan in key for every shelf, a completed chain adds a cadence, and stings rate-limit and soften
 *   a trope motif grows with its stage for every trope, the same tune every time, a refrain only once named
 *   the figure is unvoiced, the mime is the rest, and the hooks are silent with no speaker and no switch
 *   every scene has a ground, a room and a bed; rooms stay in range and can be told apart; a bed sits far under a
 *   catch; a material is placed in the chord or over the bass; no place names a key; unasked, the chapter's rule stands
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sound from '../home/pie-sound.mjs';
import { CHAPTER_SCENE, SCENES, SCENE_WHIMSY_DEFAULTS } from '../home/pie-world.mjs';
import { cadenceOf } from '../modules/spw-cadence.mjs';
import { chapterKey, chapterDevelopmentPlan, transitionPlan, playNavigationTransition, swingBeat } from '../modules/spw-sound.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
/** @type {string[]} */
const fails = [];
const fail = (/** @type {string} */ why) => fails.push(why);
const notes = [];

// The bed's colour.
{
  const RANGES = { bright: [-9, -3], room: [0.3, 0.75], echo: [0.12, 0.38], wet: [0.06, 0.16], padTone: [0.7, 1.4], dry: [0, 0.6] };
  const even = sound.shelfColorParams({ boon: 1, bane: 1, bone: 1, bonk: 1, honk: 1 });
  const none = sound.shelfColorParams({});
  const base = { bright: -6, room: 0.5, echo: 0.22, wet: 0.1, padTone: 1, dry: 0 };
  Object.entries(base).forEach(([k, v]) => {
    if (Math.abs(/** @type {any} */ (even)[k] - v) > 1e-9) fail(`an even vector changes the bed's ${k}`);
    if (Math.abs(/** @type {any} */ (none)[k] - v) > 1e-9) fail(`an empty vector changes the bed's ${k}`);
  });
  let r = 7;
  const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < 400; i += 1) {
    const v = { boon: rand() ** 2 * 3, bane: rand() ** 2 * 3, bone: rand() ** 2 * 3, bonk: rand() ** 2 * 3, honk: rand() ** 2 * 3 };
    const p = sound.shelfColorParams(v);
    Object.entries(RANGES).forEach(([k, [lo, hi]]) => { const x = /** @type {any} */ (p)[k]; if (!(x >= lo && x <= hi)) fail(`shelfColor ${k} ${x} is out of [${lo}, ${hi}] for ${JSON.stringify(v)}`); });
    if (p.mode !== 'unchanged' || Object.keys(p).some((k) => /minor|major|key|scale/.test(k))) fail('a shelf selected a key or a mode');
  }
  const lean = (/** @type {string} */ shelf) => sound.shelfColorParams({ [shelf]: 1 });
  if (!(lean('boon').bright > even.bright && lean('boon').room > even.room)) fail('a boon lean is not brighter and roomier');
  if (!(lean('bone').bright < even.bright && lean('bone').padTone < even.padTone)) fail('a bone lean is not darker');
  if (!(lean('bonk').dry > 0 && lean('bonk').room < even.room)) fail('a bonk lean is not drier');
  if (!(lean('honk').echo > even.echo && lean('honk').wet > even.wet)) fail('a honk lean has no more echo');
  if (!(lean('bane').room < even.room)) fail('a bane lean is not forward and close');
  notes.push(`shelfColor: 400 random vectors in range; boon bright ${lean('boon').bright.toFixed(1)} dB, bone ${lean('bone').bright.toFixed(1)}, bonk dry ${lean('bonk').dry.toFixed(2)}, honk echo ${lean('honk').echo.toFixed(2)}`);
}

// Stings.
{
  sound.SCORED_SHELVES.forEach((shelf) => {
    const set = sound.stingPlan(shelf);
    const done = sound.stingPlan(shelf, { complete: true });
    if (!set.length) fail(`${shelf}: no sting`);
    if (!(done.length > set.length)) fail(`${shelf}: a completed chain adds no cadence`);
    [...set, ...done].forEach((n) => { if (n.tone == null && n.bass == null && n.voice !== 'tock') fail(`${shelf}: a sting note is placed in no chord, scale or bass`); });
    if (set.some((n) => (n.vol || 0) > 0.05)) fail(`${shelf}: a sting is louder than a catch`);
  });
  let st = null;
  const a = sound.admitSting(st, 'boon', 10); st = a.state;
  const b = sound.admitSting(st, 'bane', 10.4);
  if (!a.play || b.play) fail('two stings within the gap both played');
  const vols = [];
  let t = 20;
  for (let i = 0; i < 6; i += 1) { const g = sound.admitSting(st, 'boon', t); st = g.state; vols.push(g.play ? g.vol : 0); t += 1; }
  if (!(vols[1] < vols[0] && vols[2] < vols[1])) fail(`a repeated sting does not soften: ${vols.map((v) => v.toFixed(2)).join(', ')}`);
  if (!vols.includes(0)) fail('a sting heard once a second never rests');
  const rested = sound.admitSting(st, 'boon', t + 30);
  if (!rested.play || rested.vol < 0.9) fail('a sting does not recover after a rest');
  notes.push(`stings: gap ${sound.STING_GAP}s; the same shelf once a second plays at ${vols.map((v) => v.toFixed(2)).join(', ')}, and recovers after half a minute`);
}

// Trope motifs.
{
  /** @type {{ id: string }[]} */
  const tropes = JSON.parse(readFileSync(resolve(ROOT, 'book/content/world/tropes.json'), 'utf8')).tropes;
  const counts = new Set();
  tropes.forEach((tr) => {
    const sizes = [0, 1, 2, 3, 4].map((s) => sound.motifPlan(tr.id, s).notes.length);
    if (sizes.some((n, i) => i && n < sizes[i - 1]) || sizes[0] !== 1 || sizes[4] <= sizes[2]) fail(`${tr.id}: the motif does not grow by stage (${sizes.join(', ')})`);
    counts.add(sizes.join(','));
    if (JSON.stringify(sound.motifPlan(tr.id, 2)) !== JSON.stringify(sound.motifPlan(tr.id, 2))) fail(`${tr.id}: the motif is not the same tune twice`);
    const shape = sound.tropeShape(tr.id);
    if (Math.max(...shape) - Math.min(...shape) > 7) fail(`${tr.id}: the motif wanders past an octave`);
    if (sound.motifPlan(tr.id, 1, { refrain: 3 }).notes.length !== sizes[1]) fail(`${tr.id}: a refrain is heard before the trope is named`);
    const r = sound.motifPlan(tr.id, 4, { refrain: 3 }).notes;
    const tail = r.slice(sizes[4]);
    if (tail.length !== 6 || tail.some((n, i) => i >= 2 && n.vol >= tail[i - 2].vol)) fail(`${tr.id}: a refrain does not come back quieter each time`);
  });
  const tunes = new Set(tropes.map((tr) => sound.tropeShape(tr.id).join(' ')));
  notes.push(`trope motifs: ${tropes.length} tropes, notes by stage ${[...counts].join(' / ')}; ${tunes.size} different tunes`);
}

// Characters' own time.
{
  const line = '@boof{ ?scent !dig ~ &berry ^up .ground }';
  const fig = sound.cadencePlan('figure', cadenceOf(line, 'figure'));
  const mime = sound.cadencePlan('mime', cadenceOf(line, 'mime'));
  if (fig.voiced || fig.notes.length) fail('the figure is voiced');
  if (!mime.rest || mime.voiced) fail('the mime is not the rest');
  ['boof', 'genie', 'clown', 'bonewap', 'ants'].forEach((who) => {
    const p = sound.cadencePlan(who, cadenceOf(line, who));
    if (!p.voiced || p.notes.length > 16) fail(`${who}: not voiced, or longer than sixteen hits`);
    if (p.notes.some((n) => n.vol > 0.025)) fail(`${who}: louder than a quiet voice`);
  });
  notes.push(`own time: figure unvoiced, mime the rest, boof ${sound.cadencePlan('boof', cadenceOf(line, 'boof')).notes.length} hits, genie ${sound.cadencePlan('genie', cadenceOf(line, 'genie')).notes.length}`);
}

// Places: each scene's ground, room and bed (pie-world SCENES acoustic), and its material.
{
  const BED_CEILING = 0.012;     // a bed, and a drop of rain, at most
  const STING_CEILING = 0.05;    // a catch: what the stings above are held under
  const A_KEY = /key|root|mode|minor|major|scale/i;
  /** @type {(v: unknown) => boolean} */
  const namesAKey = (v) => (typeof v === 'string' ? A_KEY.test(v)
    : Array.isArray(v) ? v.some(namesAKey)
      : v && typeof v === 'object' ? Object.entries(v).some(([k, x]) => A_KEY.test(k) || namesAKey(x)) : false);
  /** The one predicate a bed is held to: its level, and its drops' level, under the bed ceiling and far under a catch.
   *  @param {{ level?: unknown, drops?: { level?: unknown } } | null} p */
  const quietBed = (p) => Boolean(p) && [p?.level, p?.drops ? p.drops.level : 0].every((l) => typeof l === 'number' && l >= 0 && l <= BED_CEILING && l < STING_CEILING / 2);
  /** @param {ReturnType<typeof sound.roomPlan>} p @param {string} who */
  const inRange = (p, who) => {
    const nums = [p.secs, p.damp, p.bright, p.darken, p.decay, p.onset, ...p.early.flat()];
    if (nums.some((x) => !Number.isFinite(x))) return fail(`${who}: a room has a number that is not one`);
    if (!(p.secs >= 0.4 && p.secs <= 2.4)) fail(`${who}: a room lasts ${p.secs}s`);
    if (!(p.damp >= 0 && p.damp <= 1)) fail(`${who}: damp ${p.damp}`);
    if (p.early.length > 8) fail(`${who}: ${p.early.length} reflections`);
    if (p.early.some(([at, g]) => !(at > 0 && at < p.secs && g >= 0 && g <= 0.6))) fail(`${who}: a reflection outside the room, or louder than 0.6`);
    if (p.weighed && p.early.reduce((sum, [, g]) => sum + g * g, 0) > 0.5 + 1e-9) fail(`${who}: the reflections outweigh half the tail`);
    // The tail's filter must keep a coefficient between 0 and 1 to its end, or the impulse is not a sound at all.
    if (!(p.bright < 1 && p.bright - p.darken > 0.02)) fail(`${who}: the tail's filter leaves (0, 1): ${p.bright} falling by ${p.darken}`);
    if (!(p.decay * p.secs >= 6)) fail(`${who}: the tail is cut off before it has died (${(p.decay * p.secs).toFixed(2)})`);
    if (!(p.onset >= 0.005 && p.onset <= 0.04)) fail(`${who}: the tail swells in over ${p.onset}s`);
    return undefined;
  };

  // The two rooms the lanes have always had are still themselves, and still two.
  const field = sound.roomPlan('field');
  const city = sound.roomPlan({ ground: 'city' });
  const WAS = {
    field: { secs: 1.8, early: [[0.006, 0.45]], damp: 0.8, bright: 0.5, darken: 0.42, decay: 3.8, onset: 0.025, weighed: false },
    city: { secs: 1.2, early: [[0.009, 0.5], [0.017, 0.38], [0.026, 0.3], [0.041, 0.22], [0.057, 0.15]], damp: 0.2, bright: 0.68, darken: 0.5, decay: 5.4, onset: 0.01, weighed: false }
  };
  if (JSON.stringify(field) !== JSON.stringify(WAS.field) || JSON.stringify(city) !== JSON.stringify(WAS.city)) fail('an old room is not the room it was');
  if (JSON.stringify(field) === JSON.stringify(city) || !(field.secs > city.secs && field.early.length < city.early.length)) fail('the field and the city are one room');
  if (JSON.stringify(sound.roomPlan('anywhere')) !== JSON.stringify(city) || JSON.stringify(sound.roomPlan(null)) !== JSON.stringify(city)) fail('a ground with no name is not the city');
  // A place's room lies on the line through them: at their damp it has their brightness and their decay.
  /** @type {['field' | 'city', typeof field][]} */ ([['field', field], ['city', city]]).forEach(([ground, was]) => {
    const p = sound.roomPlan({ ground, room: { secs: was.secs, early: was.early, damp: was.damp } });
    if (Math.abs(p.bright - was.bright) > 1e-9 || Math.abs(p.darken - was.darken) > 1e-9 || Math.abs(p.decay - was.decay) > 1e-9 || !p.weighed) fail(`a place's room at the ${ground}'s damp is not on the ${ground}'s line`);
  });

  // Wild inputs are held in range.
  const wild = sound.roomPlan({ ground: 'x', room: { secs: 99, early: Array.from({ length: 20 }, (_, i) => [9 + i, 9]), damp: -4 } });
  if (wild.secs !== 2.4 || wild.early.length !== 8 || wild.damp !== 0) fail(`a wild room is not held in: ${JSON.stringify(wild)}`);
  if (sound.roomPlan({ room: { secs: -1, damp: 7 } }).secs !== 0.4 || sound.roomPlan({ room: { secs: -1, damp: 7 } }).damp !== 1) fail('a room shorter than short, or damper than damp');
  [{ room: { secs: NaN, early: 'no', damp: '0.3' } }, { room: { early: [[NaN, 1], ['a', 'b'], null, [0.01, -3], [0.02, Infinity]] } }, { ground: 'field', room: {} }, { room: [] }]
    .forEach((odd, i) => inRange(sound.roomPlan(odd), `odd room ${i}`));
  let r = 11;
  const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < 400; i += 1) {
    const early = Array.from({ length: Math.floor(rand() * 14) }, () => [rand() * 3 - 0.5, rand() * 4 - 1]);
    inRange(sound.roomPlan({ ground: rand() < 0.5 ? 'field' : 'city', room: { secs: rand() * 12 - 2, early, damp: rand() * 6 - 2 } }), `random room ${i}`);
  }

  // Every scene has an acoustic, and the six can be told apart on paper.
  const plans = SCENES.map((sc) => {
    const a = sc.acoustic;
    if (!a || !['field', 'city'].includes(a.ground) || !a.room || !Number.isFinite(a.room.secs) || !Array.isArray(a.room.early) || !Number.isFinite(a.room.damp) || typeof a.ambience !== 'string') fail(`${sc.id}: no acoustic, or half of one`);
    const p = sound.roomPlan(a);
    inRange(p, sc.id);
    if (!p.weighed) fail(`${sc.id}: its reflections are not weighed against its tail`);
    if (p.secs !== a.room.secs || p.damp !== a.room.damp || p.early.length !== a.room.early.length) fail(`${sc.id}: its room is written outside the range and was changed`);
    if (namesAKey(a) || namesAKey(p)) fail(`${sc.id}: a place names a key, a root or a mode`);
    return { id: sc.id, p };
  });
  /** @param {typeof field} a @param {typeof field} b */
  const apart = (a, b) => Math.abs(a.secs - b.secs) >= 0.15 || Math.abs(a.damp - b.damp) >= 0.1 || a.early.length !== b.early.length || Math.abs((a.early[0]?.[0] ?? 0) - (b.early[0]?.[0] ?? 0)) >= 0.004;
  plans.forEach((a, i) => plans.slice(i + 1).forEach((b) => { if (!apart(a.p, b.p)) fail(`${a.id} and ${b.id} are one room`); }));

  // Beds: every scene's has a plan, quiet by the one predicate; an unknown name has none.
  const beds = [...new Set(SCENES.map((sc) => sc.acoustic.ambience))];
  beds.forEach((name) => {
    const b = sound.ambiencePlan(name);
    if (!b) return fail(`${name}: a scene's bed has no plan`);
    if (!quietBed(b)) fail(`${name}: a bed, or its drops, is louder than ${BED_CEILING}`);
    if (!['white', 'pink', 'brown'].includes(b.colour)) fail(`${name}: colour ${b.colour}`);
    if (!(b.band.length === 2 && b.band[0] >= 40 && b.band[0] < b.band[1] && b.band[1] <= 12000)) fail(`${name}: band ${b.band}`);
    if (!(b.flutter.rate > 0 && b.flutter.rate <= 0.5 && b.flutter.depth >= 0 && b.flutter.depth <= 0.7)) fail(`${name}: a flutter that is not slow, or not a flutter`);
    if (b.drops && !(b.drops.everySec >= 0.3)) fail(`${name}: drops that are not sparse`);
    if (namesAKey(b)) fail(`${name}: a bed names a key, a root or a mode`);
    return undefined;
  });
  if (new Set(beds.map((name) => JSON.stringify(sound.ambiencePlan(name)))).size !== beds.length) fail('two beds are one bed');
  if (!SCENES.every((sc) => Boolean(sc.rain) === Boolean(sound.ambiencePlan(sc.acoustic.ambience)?.drops))) fail('rain is drawn where no drops fall, or falls where none is drawn');
  [undefined, null, '', 'thunder', 'constructor', 'toString', '__proto__', 42].forEach((name) => { if (sound.ambiencePlan(name) !== null) fail(`an unknown bed (${String(name)}) has a plan`); });
  // The negative control: the same predicate refuses a bed as loud as a catch, and drops as loud as one.
  if (quietBed({ level: 0.05 }) || quietBed({ level: 0.01, drops: { level: 0.05 } }) || quietBed(null) || !quietBed({ level: 0.012 })) fail('the bed predicate does not refuse a loud bed');

  // Without a scene, the chapter's number says the ground, as it always has; with one, the place does.
  const heardAnew = [];
  for (let n = 1; n <= 15; n += 1) {
    const was = sound.placePlan({ chapter: n });
    if (was.ground !== ([1, 2, 3, 7, 14].includes(n) ? 'field' : 'city') || was.room !== null || was.ambience !== null) fail(`chapter ${n}: with no scene, not the ground it always was`);
    const sc = SCENES.find((s) => s.id === /** @type {Record<number, string>} */ (CHAPTER_SCENE)[n]);
    if (!sc) { fail(`chapter ${n}: no scene`); continue; }
    const now = sound.placePlan({ chapter: n, scene: sc });
    if (now.ground !== sc.acoustic.ground || !now.room || now.ambience !== sc.acoustic.ambience) fail(`chapter ${n}: not heard where it is drawn`);
    if (now.ground !== was.ground) heardAnew.push(`${n} ${now.ground === 'field' ? 'grass' : 'cobble'}`);
  }
  if (sound.placePlan({ chapter: 5, scene: { id: 'nowhere' } }).ground !== 'city' || sound.placePlan({ chapter: 2, scene: null }).ground !== 'field') fail('a scene with no acoustic does not leave the chapter its rule');

  // Materials: the eight spw-sound.mjs names, and every scene's, each placed in the chord or over the bass and under a catch.
  const eight = (readFileSync(resolve(ROOT, 'book/scripts/modules/spw-sound.mjs'), 'utf8').match(/MATERIAL_WORDS = Object\.freeze\(\[([^\]]+)\]/)?.[1] || '').match(/[a-z]+/g) || [];
  if (eight.length !== 8) fail(`spw-sound.mjs names ${eight.length} materials, not eight`);
  [...new Set([...eight, ...Object.values(SCENE_WHIMSY_DEFAULTS).map((w) => w.material)])].forEach((m) => {
    const notes = sound.materialPlan(m);
    if (!notes.length) fail(`${m}: a material with no gesture`);
    notes.forEach((n) => {
      if (n.voice === 'hiss' ? !(n.band && n.band.length === 2) : n.tone == null && n.bass == null) fail(`${m}: a note placed in no chord and over no bass`);
      if (!(n.vol > 0 && n.vol <= 0.03 && n.vol < STING_CEILING)) fail(`${m}: louder than a quiet voice (${n.vol})`);
      if (!(n.at >= 0 && n.at <= 4 && n.dur > 0 && n.dur <= 0.9)) fail(`${m}: not one short gesture`);
    });
    if (namesAKey(notes)) fail(`${m}: a material names a key, a root or a mode`);
  });
  if (sound.materialPlan('velvet').length || sound.materialPlan('constructor').length || sound.materialPlan(null).length) fail('an unknown material has a gesture');

  // Silent with no speaker: nothing starts, nothing throws, and the place is still set.
  if (sound.setAmbience('rain') || sound.setAmbience(null) || sound.sceneMaterial('glass', 0) || sound.sceneMaterial('oak', 0.3, { after: 1 })) fail('a place sounded with no speaker');
  try {
    sound.setSoundPlace({ chapter: 3, scene: SCENES[2] });
    if (!sound.setSoundScene(SCENES[1]) || sound.setSoundScene(null) || sound.setSoundScene({ id: 'nowhere' })) fail('a door did not take a scene, or took none for one');
    sound.setSoundPlace({ chapter: 1 });
  } catch (err) { fail(`setting a place threw with no speaker: ${err}`); }

  const rain = sound.ambiencePlan('rain');
  notes.push(`places: ${SCENES.length} scenes, rooms ${plans.map(({ id, p }) => `${id} ${p.secs}s/${p.early.length}`).join(', ')}; 400 random rooms in range`);
  notes.push(`beds: ${beds.map((name) => `${name} ${sound.ambiencePlan(name)?.level}`).join(', ')} (ceiling ${BED_CEILING}); rain drops ${rain?.drops?.level} every ${rain?.drops?.everySec}s; ${eight.length} materials`);
  notes.push(`ground by scene: ${heardAnew.length ? `chapters ${heardAnew.join(', ')}` : 'no chapter changes'}; with no scene, every chapter as it was`);
}

// Silent with no speaker, and with the switch off.
{
  sound.setSoundDesign(null);
  if (sound.chainSting('boon') || sound.tropeMotif('wap', 2) || sound.cadenceVoice('boof', cadenceOf('!a', 'boof'))) fail('a hook sounded with no speaker');
  const off = sound.shelfColor({ boon: 1 });
  if (!off || off.bright !== -6 || off.dry !== 0) fail('with the trial off the bed is not left as it was');
  sound.setSoundDesign(true);
  if (sound.chainSting('boon')) fail('a hook sounded with no audio context');
  sound.setSoundDesign(null);
}

/* The feel (=feel[written|jazz]). As written is the chord table as it always was, so nobody's music moves unless
 * they choose jazz. Jazz keeps every tone a colour had (it adds tensions, it never takes a tone away) except the
 * lifted room, which becomes the dominant: its seventh and flat nine over the fifth. Whatever the key or its fall,
 * the line sings only tones of the scale it walks, and always at least two. */
{
  const SIGILS = ['.', '!', '?', '~', '@', '&', '*', '^', '#', '=', '%', '$'];
  /** @type {Record<string, number[]>} */
  const was = { '.': [0, 4, 7], '!': [0, 7], '?': [0, 2, 7], '~': [0, 4, 5, 9], '@': [0, 4, 9], '&': [0, 2, 4, 7], '*': [0, 4, 7, 9], '^': [0, 2, 7], '#': [4, 7, 11], '=': [2, 9], '%': [2, 5, 9], '$': [0, 5, 9] };
  let tensions = 0;
  SIGILS.forEach((sigil) => {
    const written = sound.colourPlan(sigil);
    if (written.pcs.join() !== was[sigil].join()) fail(`as written, ${sigil} is no longer the chord it was (${written.pcs})`);
    const jazz = sound.colourPlan(sigil, { jazz: true });
    if (sigil !== '^' && sigil !== '!' && !was[sigil].every((pc) => jazz.pcs.includes(pc))) fail(`jazz takes a tone away from ${sigil} (${jazz.pcs})`);
    tensions += jazz.pcs.length - written.pcs.length;
    for (const how of [{}, { minor: true }, { open: true }]) {
      const plan = sound.colourPlan(sigil, { jazz: true, ...how });
      if (plan.sung.length < 2 || !plan.sung.every((pc) => plan.scale.includes(pc) || pc === 0 || pc === 7)) fail(`jazz ${sigil} ${JSON.stringify(how)} sings outside its scale (${plan.sung} in ${plan.scale})`);
    }
  });
  const lifted = sound.colourPlan('^', { jazz: true });
  if (lifted.bass !== 7 || !lifted.pcs.includes(8) || !lifted.pcs.includes(5) || !lifted.pcs.includes(11)) fail(`jazz ^ is not the dominant seven with a flat nine over the fifth (${lifted.bass}: ${lifted.pcs})`);
  const blue = sound.colourPlan('!', { jazz: true });
  if (!blue.pcs.includes(10) || !blue.pcs.includes(5)) fail(`jazz ! is not fourths stacked with the flat seven (${blue.pcs})`);
  notes.push(`feel: as written, the twelve colours as they were; jazz adds ${tensions} tones across them, ^ becomes ${lifted.pcs.join(' ')} over ${lifted.bass} (the flat nine), ! becomes ${blue.pcs.join(' ')}`);
}

// Navigation consequence: chapter keys & voice-led room/chapter transition plans stay in key, quiet, and silent with no speaker.
{
  const anchors = [
    [1, 293.66],
    [4, 311.13],
    [5, 277.18],
    [10, 220],
    [13, 293.66],
    [14, 261.63]
  ];
  anchors.forEach(([ch, expected]) => {
    const k = chapterKey(ch);
    if (!k || Math.abs(k.root - expected) > 0.01) fail(`chapter ${ch} tonic mismatch: got ${k?.root}, expected ${expected}`);
  });
  if (chapterKey(0) !== null || chapterKey(-3) !== null) fail('invalid chapter number produced a key');

  const pairs = [
    { fromSigil: '.', toSigil: '?', toChapter: 1 },
    { fromSigil: '~', toSigil: '^', toChapter: 4, direction: 1 },
    { fromSigil: '*', toSigil: '@', toChapter: 10, direction: -1 },
    { fromChapter: 1, toChapter: 2, fromSigil: '*', toSigil: '.' },
    { fromChapter: 13, toChapter: 14, direction: 1 }
  ];
  pairs.forEach((opts, idx) => {
    const plan = transitionPlan(opts);
    if (!plan.notes.length || plan.notes.length > 3) fail(`navigation plan ${idx} has ${plan.notes.length} notes`);
    plan.notes.forEach((n) => {
      if (!Number.isFinite(n.f0) || n.f0 < 80 || n.f0 > 2400) fail(`navigation plan ${idx} frequency out of range: ${n.f0}`);
      if (!Number.isFinite(n.vol) || n.vol <= 0 || n.vol > 0.055) fail(`navigation plan ${idx} volume exceeds whisper bound: ${n.vol}`);
    });
  });
  if (playNavigationTransition({ fromSigil: '.', toSigil: '^', toChapter: 1 })) fail('navigation transition sounded with no browser/AudioContext');
  notes.push('navigation: chapter tonics Ch01 D4..Ch14 C4 aligned; room & chapter-door voice leading bounded <= 0.055, silent without speaker');
}

// Board movement, maneuvering tricks, and power-up / obstacle story cues stay in key, quiet, and unvoiced without AudioContext.
{
  const stepLeft = sound.boardStepPlan({ lane: 0, row: 0, prevLane: 2, prevRow: 0 });
  const stepRight = sound.boardStepPlan({ lane: 4, row: 1, prevLane: 2, prevRow: 0, diagonal: true, towardSafe: true });
  const bump = sound.boardStepPlan({ kind: 'bump', lane: 0, row: 0 });
  if (!stepLeft.notes.length || stepRight.notes.length < 2 || bump.notes[0].semiOffset >= 0) fail('board step plans lost directional contour');
  [stepLeft, stepRight, bump].forEach((p, idx) => {
    if (p.notes.some((n) => !Number.isFinite(n.vol) || n.vol <= 0 || n.vol > 0.03)) fail(`board step plan ${idx} volume out of bounds`);
  });

  ['hop_clear', 'apex', 'mime_glass', 'pierce', 'shield_hold', 'frill_catch', 'unkept_pass', 'bank_score'].forEach((kind) => {
    const t = sound.trickPlan(kind, { high: kind === 'hop_clear', clears: 2, count: 2 });
    if (!t.notes.length || t.notes.some((n) => n.vol <= 0 || n.vol > 0.045)) fail(`trickPlan(${kind}) out of bounds`);
  });

  const pLag = sound.powerStoryPlan({ timed: { lag: 5 } });
  const pLit = sound.powerStoryPlan({ timed: { lit: 7 } });
  const pUnkept = sound.powerStoryPlan({ timed: { unkept: 4.5 } });
  const pEcho = sound.powerStoryPlan({ charges: { echoes: 3 } });
  if (pLag.role !== 'lag' || pLag.notes[1].at < 0.2 || pLit.role !== 'lit' || pUnkept.role !== 'unkept' || pEcho.role !== 'echoes') {
    fail('powerStoryPlan roles or timing mismatch');
  }

  const banePass = sound.obstacleStoryPlan('clerk');
  const bonePass = sound.obstacleStoryPlan('stone');
  const boonPass = sound.obstacleStoryPlan('furrow');
  if (banePass?.lean !== 'bane' || bonePass?.lean !== 'bone' || boonPass?.lean !== 'boon') fail('obstacleStoryPlan leaning mismatch');
  if ([banePass, bonePass, boonPass].some((p) => !p || p.notes.some((n) => n.vol > 0.025))) fail('obstacleStoryPlan exceeded quiet ceiling');

  sound.playTone('trick', { kind: 'mime_glass' });
  sound.playTone('power_story', { timed: { lit: 7 } });
  sound.playTone('story_pass', { kind: 'clerk' });

  const movements = [0.1, 0.4, 0.7, 0.9].map((p) => sound.chapterArcPlan({ progress: p, bar: 1, step: 8, stage: 3 }).movement);
  if (movements.join(',') !== 'opening,rising,bridge,turnaround') fail(`chapterArcPlan movements mismatch: ${movements}`);
  const arcForms = [0.1, 0.4, 0.7, 0.9].map((p) => sound.chapterArcPlan({ progress: p, bar: 1, step: 8, stage: 3 }).motifForm);
  if (arcForms.join(',') !== 'prime,answer,inversion,resolve') fail(`chapterArcPlan motifForms mismatch: ${arcForms}`);
  const devMovements = [1, 3, 6, 8].map((idx) => chapterDevelopmentPlan({ chapter: 4, sectionIndex: idx, totalSections: 8, sigil: '&', jazz: true }).movement);
  if (devMovements.join(',') !== 'opening,rising,bridge,turnaround') fail(`chapterDevelopmentPlan movements mismatch: ${devMovements}`);
  const devOpen = chapterDevelopmentPlan({ chapter: 4, sectionIndex: 1, totalSections: 8, sigil: '.', jazz: false });
  const devTurn = chapterDevelopmentPlan({ chapter: 4, sectionIndex: 8, totalSections: 8, sigil: '.', jazz: true });
  if (!(devTurn.pcs.length > devOpen.pcs.length) || devTurn.guidePc == null) fail('chapterDevelopmentPlan did not enrich harmonic color across chapter progression');
  const jzPoise = sound.jazzPhrasePlan({ wobble: 0.08, combo: 0, richness: 0.4 });
  const jzEnclosure = sound.jazzPhrasePlan({ wobble: 0.38, combo: 2, richness: 0.6, step: 6 });
  const jzAltered = sound.jazzPhrasePlan({ wobble: 0.72, combo: 4, richness: 0.85, step: 6 });
  const jzBoon = sound.jazzPhrasePlan({ presence: 'boon', richness: 0.8 });
  const jzBane = sound.jazzPhrasePlan({ presence: 'bane', richness: 0.8 });
  const jzBackdoor = sound.jazzPhrasePlan({ progress: 0.65, bar: 1, step: 14, wobble: 0.12 });
  const jzUpper = sound.jazzPhrasePlan({ tropeStage: 'paid', wobble: 0.12 });
  const jzWonderBase = sound.jazzPhrasePlan({ wonderKind: 'creature', wonderChain: 0, richness: 0.5 });
  const jzWonderChain = sound.jazzPhrasePlan({ wonderKind: 'creature', wonderChain: 4, richness: 0.5 });
  if (jzWonderChain.style !== 'upper_structure' || !(jzWonderChain.compSemis.length > jzWonderBase.compSemis.length)) {
    fail('jazzPhrasePlan failed to deepen voicing for chained wonders');
  }
  const jzChainHome = sound.jazzPhrasePlan({ chapter: 6, wonderKind: 'creature', wonderChain: 4, richness: 0.5, wobble: 0.05, step: 0 });
  if (jzChainHome.style === 'upper_structure' || !jzChainHome.charleston || !jzChainHome.compSemis.includes(14) || !jzChainHome.compSemis.includes(21)) {
    fail('a wonder chain replaced chapter 6 instead of stacking on its threes');
  }
  if (jzPoise.style !== 'poised_69' || jzEnclosure.style !== 'enclosure' || !jzEnclosure.enclosure || jzAltered.style !== 'altered_dominant' || jzBoon.style !== 'lydian_court' || jzBane.style !== 'bebop_bite') {
    fail('jazzPhrasePlan failed to reflect gameplay dimensions');
  }
  if (jzBackdoor.style !== 'backdoor_cadence' || !jzBackdoor.backdoor || jzUpper.style !== 'upper_structure') {
    fail('jazzPhrasePlan failed to reflect backdoor cadence or trope-stage upper structure');
  }
  if (!(jzAltered.compSemis.length > jzPoise.compSemis.length)) fail('jazzPhrasePlan voicing density did not grow with richness/combo');
  // A chapter owns one cell. With no chapter, the clock still chooses the backdoor, as the lines above require.
  const arcEcho = sound.chapterArcPlan({ progress: 0.7, bar: 1, step: 0, stage: 2, chapter: 2 });
  const arcPlain = sound.chapterArcPlan({ progress: 0.7, bar: 1, step: 0, stage: 2, chapter: 4 });
  if (arcEcho.cell !== 'late_echo' || arcEcho.bassOffset !== 10 || arcPlain.bassOffset === 10) fail('chapter 2 bridge is not the backdoor, or another chapter borrowed it');
  const arcNinth = sound.chapterArcPlan({ progress: 0.9, bar: 0, step: 8, stage: 2, chapter: 9 });
  if (!arcNinth.withhold || arcNinth.bassOffset === 0 || arcNinth.motifDeg != null) fail('chapter 9 turnaround still cadences on the missing ninth');
  const arcHall = sound.chapterArcPlan({ progress: 0.4, bar: 1, step: 0, stage: 2, chapter: 10 });
  const hallWalk = sound.beatPocketPlan({ step: 4, bar: 1, progress: 0.4, stage: 2, chapter: 10 });
  if (!arcHall.pedalHolds || arcHall.bassOffset !== 0 || hallWalk.walkingBass) fail('chapter 10 rising still walks');
  const arcEarly = sound.chapterArcPlan({ progress: 0.4, bar: 0, step: 0, chapter: 11 });
  if (!arcEarly.anticipate || arcEarly.cell !== 'early_bloom') fail('chapter 11 guide does not arrive early');
  const arcRivers = sound.chapterArcPlan({ progress: 0.4, bar: 0, step: 0, chapter: 12 });
  if (!arcRivers.complement) fail('chapter 12 does not keep two currents');
  const arcThursday = sound.beatPocketPlan({ step: 4, bar: 0, progress: 0.9, stage: 2, chapter: 14 });
  if (!arcThursday.spare || arcThursday.walkingBass || arcThursday.ridePing) fail('chapter 14 turnaround is more than one beat');
  const tries = [0, 1, 2, 3].map((bar) => sound.chapterArcPlan({ progress: 0.9, bar, step: 0, chapter: 15 }).bassOffset);
  if (tries.join(',') !== '2,7,5,0') fail(`chapter 15 does not knock three ways and land (${tries})`);
  const jzEcho = sound.jazzPhrasePlan({ progress: 0.7, bar: 1, step: 14, wobble: 0.12, chapter: 2 });
  const jzNoClock = sound.jazzPhrasePlan({ progress: 0.65, bar: 1, step: 14, wobble: 0.12, chapter: 4 });
  if (!jzEcho.backdoor || jzEcho.style !== 'backdoor_cadence' || jzNoClock.backdoor || jzNoClock.style === 'backdoor_cadence') fail('a numbered chapter still takes its cadence from the clock');
  const jzOath = sound.jazzPhrasePlan({ wobble: 0.8, combo: 4, richness: 0.85, chapter: 7 });
  const jzAfter = sound.jazzPhrasePlan({ wobble: 0.8, combo: 4, richness: 0.85, chapter: 15 });
  const jzScheme = sound.jazzPhrasePlan({ presence: 'boon', motivation: 'scheme', richness: 0.8, chapter: 6 });
  const jzBaneStays = sound.jazzPhrasePlan({ presence: 'bane', wobble: 0.2, chapter: 15 });
  if (jzOath.style !== 'poised_69' || jzAfter.style === 'altered_dominant' || jzAfter.style === 'bebop_bite') fail('a level gave its harmony away to a wobble');
  if (jzScheme.style !== 'bebop_bite' || jzScheme.feeds !== '') fail('a live scheme did not outrank the court');
  if (jzBaneStays.style !== 'bebop_bite') fail('bane in the room lost its bite after the schemes ended');
  const jzThrees = sound.jazzPhrasePlan({ step: 10, chapter: 6, wobble: 0.05 });
  const jzNotThrees = sound.jazzPhrasePlan({ step: 10, wobble: 0.05 });
  if (!jzThrees.charleston || jzNotThrees.charleston) fail('the Charleston comp is not chapter 6\'s');
  const jzHot = sound.jazzPhrasePlan({ richness: 0.4, combo: 0, pace: 0.9 });
  const jzCool = sound.jazzPhrasePlan({ richness: 0.4, combo: 0, pace: 0.1 });
  if (!(jzHot.compSemis.length > jzCool.compSemis.length)) fail('pace did not change the voicing');
  const jzGrudge = sound.jazzPhrasePlan({ motivation: 'grudge', chapter: 6 });
  const jzReceipt = sound.jazzPhrasePlan({ motivation: 'receipt', richness: 0.8, chapter: 10 });
  if (jzGrudge.feeds !== 'bane' || jzGrudge.passOffset !== 1 || jzReceipt.feeds !== 'clear' || jzReceipt.style !== 'open_quartal') fail('a chain link did not voice-lead into the shelf it feeds');
  const bonkSting = sound.stingPlan('bonk');
  const honkSting = sound.stingPlan('honk');
  const boneDone = sound.stingPlan('bone', { complete: true }).filter((n) => n.part === 'cadence');
  if (bonkSting[bonkSting.length - 1]?.bass !== 1) fail('a bonk link does not end on bane\'s semitone');
  if (!honkSting.some((n) => n.far && n.tone === 2)) fail('a honk echo is not boon\'s colour');
  if (!boneDone.some((n) => n.bass === 7) || !boneDone.some((n) => n.bass === 0)) fail('a bone cadence does not put the tension down');
  const ninths = [8, 12].map((chapter) => sound.foreshadowPlan('ninth-honk', { chapter, appearances: [8, 9, 11, 12], movement: 'opening' }));
  const ninthHome = sound.foreshadowPlan('ninth-honk', { chapter: 12, appearances: [8, 9, 11, 12], movement: 'turnaround' });
  const hatEarly = sound.foreshadowPlan('hat', { chapter: 14, appearances: [14], movement: 'opening' });
  const hatHome = sound.foreshadowPlan('hat', { chapter: 14, appearances: [14], movement: 'turnaround' });
  if (sound.foreshadowDegree('ninth-honk') !== ninths[0].degree || ninths[0].mayLand || !ninthHome.mayLand || ninthHome.degree !== ninths[0].degree) fail('a foreshadow degree is not parked until its last chapter');
  if (hatEarly.mayLand || !hatEarly.turned || !hatHome.mayLand) fail('a foreshadow that lives in one chapter lands before its turnaround');
  const turned = sound.foreshadowPlan('ninth-honk', { chapter: 11, appearances: [8, 9, 11, 12], movement: 'bridge' });
  const jzDebt = sound.jazzPhrasePlan({ progress: 0.7, bar: 1, step: 14, wobble: 0.12, chapter: 11, foreshadow: 'ninth-honk', foreshadowChapters: [8, 9, 11, 12] });
  if (!turned.turned || !jzDebt.backdoor || jzDebt.parked == null) fail('a turned foreshadow did not open the backdoor, or it was allowed to land');
  notes.push(`level cells: ch2 backdoor, ch9 withholds, ch10 pedal, ch14 one beat, ch15 ${tries.join('-')}; a scheme outranks the court; foreshadow ninth-honk degree ${ninths[0].degree}`);
  // Collectible wonder syntax plans: unfound wonders probe with `?`, found wonders voice their answered sigil and container.
  ['creature', 'antique', 'artifact', 'contrivance', 'bracework', 'saying'].forEach((kind) => {
    const unfound = sound.wonderSyntaxPlan(kind, { found: false });
    const found = sound.wonderSyntaxPlan({ kind, spw: `*${kind}[c01]{ ~name }` }, { found: true, movement: 'rising' });
    if (unfound.sigil !== '?' || found.sigil === '?' || !(found.notes.length > unfound.notes.length)) {
      fail(`wonderSyntaxPlan(${kind}) did not distinguish unfound probe from answered wonder`);
    }
    if ([...unfound.notes, ...found.notes].some((n) => !Number.isFinite(n.vol) || n.vol <= 0 || n.vol > 0.045)) {
      fail(`wonderSyntaxPlan(${kind}) volume out of bounds`);
    }
  });
  sound.playTone('wonder', { kind: 'saying', spw: '#saying[c01]{ "hello" }' });
  sound.playTone('story_word', { deg: 2 });
  // Audio easter eggs and character theme flourishes: mathematical prophecies, golden spirals, infinite sliver tin, and theme responses.
  ['pi', 'golden', 'shepard', 'egg_warmth', 'boof_perk', 'genie_wish'].forEach((kind) => {
    const egg = sound.easterEggPlan(kind);
    if (!egg.notes.length || egg.notes.some((n) => !Number.isFinite(n.vol) || n.vol <= 0 || n.vol > 0.045)) {
      fail(`easterEggPlan(${kind}) failed or volume out of bounds`);
    }
  });
  if (sound.easterEggPlan('pi').notes.length !== 16) fail('easterEggPlan(pi) does not have 16 prophecy digits');
  if (sound.easterEggPlan('golden').notes.length !== 8) fail('easterEggPlan(golden) does not have 8 golden spiral steps');
  if (sound.easterEggPlan('shepard').notes.length !== 6) fail('easterEggPlan(shepard) does not have 6 partials');
  ['boof', 'boon', 'bane', 'bonewap', 'genie', 'porter', 'clerk', 'ants', 'figure'].forEach((who) => {
    const fl = sound.themeFlourishPlan(who);
    if (!fl.notes.length || fl.notes.some((n) => !Number.isFinite(n.vol) || n.vol <= 0 || n.vol > 0.045)) {
      fail(`themeFlourishPlan(${who}) failed or volume out of bounds`);
    }
  });
  sound.playTone('easter_egg', 'pi');
  sound.playTone('theme_flourish', { who: 'boof' });
  // One jazz vocabulary: every lean resolves to a style; gestures stay as written until the lean passes plain jazz.
  Object.entries(sound.JAZZ_LEANS).forEach(([who, style]) => { if (!sound.JAZZ_STYLES[style]) fail(`JAZZ_LEANS.${who} names no style (${style})`); });
  const honk = sound.powerStoryPlan({ acts: ['honk'] }).notes;
  if (sound.inflectGesture(honk, { lean: 'honk', amount: 1 }) !== honk || sound.inflectGesture(honk, { lean: 'honk', amount: 0 }) !== honk) fail('inflectGesture changed a gesture at plain jazz or as written');
  const leant = sound.inflectGesture(honk, { lean: 'honk', amount: 2 });
  const quartal = sound.inflectGesture(sound.obstacleStoryPlan('stone')?.notes || [], { lean: 'bone', amount: 1.5 });
  if (!(leant.length > honk.length) || !leant.some((n) => n.semi) || leant.some((n) => n.vol > 0.045 || n.at < 0)) fail('inflectGesture did not approach a landing within bounds');
  if (leant.some((n, i) => i && n.at < leant[i - 1].at) || !quartal.some((n) => n.semi === -2)) fail('inflectGesture out of order, or a lean lost its side');
  // Four-bar motif memory: state is derived from the phrase/bar, so the cell repeats deterministically and develops
  // prime -> answer -> inversion -> resolve without mutable playback state.
  const motifPhrase = [0, 1, 2, 3].map((bar) => sound.motifMemoryPlan({ motif: [0, 2, 4, 7], bar, guideTone: 5 }));
  const motifRepeat = sound.motifMemoryPlan({ motif: [0, 2, 4, 7], bar: 0, guideTone: 5 });
  if (motifPhrase.map((p) => p.form).join(',') !== 'prime,answer,inversion,resolve') fail('motifMemoryPlan did not develop a four-bar phrase');
  if (motifPhrase[0].notes.join(',') !== motifRepeat.notes.join(',')) fail('motifMemoryPlan did not remember the same phrase seed deterministically');
  if (motifPhrase[1].notes.join(',') === motifPhrase[0].notes.join(',') || motifPhrase[2].notes.join(',') === motifPhrase[0].notes.join(',')) fail('motifMemoryPlan answer/inversion did not transform the cell');
  if (motifPhrase[3].notes.at(-1) !== 5) fail(`motifMemoryPlan did not resolve to its guide tone (${motifPhrase[3].notes})`);
  const motifSafe = sound.motifMemoryPlan({ motif: [NaN, Infinity], bar: -1, guideTone: 14, parked: 2 });
  if (motifSafe.notes.length < 2 || motifSafe.notes.some((n) => !Number.isFinite(n) || ((n % 12) + 12) % 12 === 4)) fail('motifMemoryPlan did not sanitize input or keep a parked degree out');
  const motifUnknownForm = sound.motifMemoryPlan({ development: ['unknown'], bar: 0 });
  if (motifUnknownForm.form !== 'prime' || motifUnknownForm.phraseLength !== 4) fail('motifMemoryPlan did not fall back from an invalid development sequence');
  const development = ['prime', 'fragment', 'sequence', 'retrograde', 'inversion', 'augment', 'answer', 'resolve'];
  const developed = development.map((_form, bar) => sound.motifMemoryPlan({ motif: [0, 2, 4, 7, 9, 7], development, bar, guideTone: 5 }));
  if (developed.map((p) => p.form).join(',') !== development.join(',')) fail('motifMemoryPlan did not follow the Spw-authored development sequence');
  if (developed[1].notes.length !== 2 || developed[3].notes.join(',') !== [...developed[3].source].reverse().join(',')) fail('motifMemoryPlan did not fragment or retrograde its remembered cell');
  const primeEnd = developed[0].events.at(-1)?.at;
  const augmentedEnd = developed[5].events.at(-1)?.at;
  if (!(typeof primeEnd === 'number' && typeof augmentedEnd === 'number' && Number.isFinite(primeEnd) && Number.isFinite(augmentedEnd) && augmentedEnd > primeEnd) || developed[7].notes.at(-1) !== 5) fail('motifMemoryPlan did not augment its rhythm or resolve its longer arc');
  const nextCell = sound.motifMemoryPlan({ motif: [0, 2, 4, 7, 9, 7], development, bar: development.length, guideTone: 5 });
  if (nextCell.source.join(',') === developed[0].source.join(',')) fail('motifMemoryPlan did not develop the next cell from the full chapter motif');
  // Effects are planned in musical terms, then rendered through Web Audio. Distance darkens and recedes while the
  // named room profile controls reverb/echo independently; all values stay safe for browser AudioParams.
  const nearEffect = sound.acousticEffectPlan({ depth: 0, air: 0.35, song: 0.25, heat: 0, space: 'natural' });
  const farEffect = sound.acousticEffectPlan({ depth: 1, air: 0.35, song: 0.25, heat: 2, space: 'natural' });
  const closeEffect = sound.acousticEffectPlan({ depth: 0.4, air: 0.35, song: 0.25, space: 'close' });
  const hallEffect = sound.acousticEffectPlan({ depth: 0.4, air: 0.35, song: 0.25, space: 'hall' });
  if (!(farEffect.distance > nearEffect.distance && farEffect.directGain < nearEffect.directGain && farEffect.cutoffHz < nearEffect.cutoffHz && farEffect.roomSend > nearEffect.roomSend)) fail('acousticEffectPlan did not turn depth into distance, darkness, and room share');
  if (!(hallEffect.roomSend > closeEffect.roomSend && hallEffect.echoSend > closeEffect.echoSend)) fail('acousticEffectPlan did not keep named space profiles distinct');
  const safeEffect = sound.acousticEffectPlan({ depth: Infinity, air: -9, song: 12, heat: NaN, space: 'nowhere', role: 'music', mix: 'music', voicing: 'bright', dry: 4 });
  if (Object.values(safeEffect).some((v) => typeof v === 'number' && !Number.isFinite(v)) || safeEffect.roomSend < 0 || safeEffect.roomSend > 1 || safeEffect.echoSend < 0 || safeEffect.echoSend > 0.6) fail('acousticEffectPlan did not sanitize effect controls');
  const leftPosition = sound.acousticPositionPlan(farEffect, -1);
  const rightPosition = sound.acousticPositionPlan(farEffect, 1);
  const safePosition = sound.acousticPositionPlan({ distance: Infinity }, NaN);
  if (!(leftPosition.x < 0 && rightPosition.x > 0 && leftPosition.z === -farEffect.distance && Math.abs(leftPosition.x) <= 1.8) || Object.values(safePosition).some((v) => !Number.isFinite(v))) fail('acousticPositionPlan did not map lane/depth to bounded browser coordinates');
  // Rootless voice-led jazz comping, target-driven walking bass, combo density ducking, and swung spell timing.
  const vIi = sound.compVoicingPlan({ bassOffset: 2, compSemis: [3, 7, 10, 14] });
  const vV = sound.compVoicingPlan({ bassOffset: 7, compSemis: [4, 8, 10, 13], prevVoicing: vIi });
  const vI = sound.compVoicingPlan({ bassOffset: 0, compSemis: [4, 7, 9, 14], prevVoicing: vV });
  if ([...vIi, ...vV, ...vI].some((s) => s < 0 || s > 16)) fail('compVoicingPlan escaped warm mid-register [0, 16]');
  const avgMove = vV.reduce((sum, note, i) => sum + Math.abs(note - vIi[Math.min(i, vIi.length - 1)]), 0) / vV.length;
  if (!(avgMove <= 4)) fail(`compVoicingPlan ii->V jump too wide (avg ${avgMove.toFixed(2)} semitones)`);
  const vParked = sound.compVoicingPlan({ bassOffset: 0, compSemis: [4, 7, 9, 14], parked: 2 }); // degree 2 -> pc 4
  if (vParked[vParked.length - 1] % 12 === 4) fail('compVoicingPlan left a parked foreshadow degree on the top voice');
  const walkRising = sound.walkingBassPlan({ progress: 0.4, bar: 0, jazz: true });
  const walkTritone = sound.walkingBassPlan({ progress: 0.9, bar: 3, jazz: true, tritoneSub: true });
  const walkPedal = sound.walkingBassPlan({ progress: 0.4, bar: 1, chapter: 10, jazz: true });
  const walkWithhold = sound.walkingBassPlan({ progress: 0.9, bar: 0, chapter: 9, jazz: true });
  const walkSingle = sound.walkingBassPlan({ progress: 0.9, bar: 0, chapter: 14, jazz: true });
  if (walkRising.notes.length !== 4 || walkRising.notes[0] !== 0 || Math.abs(walkRising.notes[3] - walkRising.target) > 2) {
    fail(`walkingBassPlan did not approach next bar root (${walkRising.notes.join(',')} -> ${walkRising.target})`);
  }
  if (walkTritone.approach !== 'tritone' || walkTritone.notes[3] !== walkTritone.target + 1) fail('walkingBassPlan tritone approach mismatch');
  if (walkPedal.approach !== 'pedal' || walkPedal.notes.some((n) => n !== 0)) fail('walkingBassPlan did not hold Ch10 pedal');
  if (walkWithhold.approach !== 'withhold' || walkWithhold.notes[3] !== 7) fail('walkingBassPlan did not withhold Ch09 turnaround');
  if (walkSingle.approach !== 'single' || walkSingle.notes.some((n) => n !== 0)) fail('walkingBassPlan did not keep Ch14 single beat');
  const duckLow = sound.densityDuckFactor({ combo: 0, stage: 1, recentHeat: 0 });
  const duckHigh = sound.densityDuckFactor({ combo: 8, stage: 3, recentHeat: 2.5 });
  if (!(duckHigh.compGain < duckLow.compGain && duckHigh.rideGain < duckLow.rideGain && duckHigh.compGain >= 0.55 && duckHigh.rideGain >= 0.58)) {
    fail('densityDuckFactor failed to duck comping/ride cleanly under high combo');
  }
  if (swingBeat(1.5, 0.5) !== 1.5 || !(swingBeat(1.5, 0.62) > 1.5) || swingBeat(2, 0.62) !== 2) {
    fail('spw-sound swingBeat did not preserve downbeats or swing offbeats');
  }
  notes.push(`jazz voice-leading & pocket: motif ${motifPhrase.map((p) => p.form).join('->')} / ${development.join('->')}, depth ${nearEffect.distance.toFixed(1)}->${farEffect.distance.toFixed(1)}, ii->V avg move ${avgMove.toFixed(1)}st, walk ${walkRising.notes.join('->')} (target ${walkRising.target}), duck ${duckLow.compGain.toFixed(2)}->${duckHigh.compGain.toFixed(2)}, spell swing 1.5->${swingBeat(1.5, 0.62).toFixed(2)}`);
  notes.push('board & story cues: 4-movement chapter arc + reading development, 7 jazz styles (incl. backdoor & upper structure), 6 wonder syntax plans, lane/row step contour, 8 trick plans & story pass cues verified');

  // GF(13) boonhonk field tuning, call-and-answer timing, response grammar, and config validation.
  const fieldCh7 = sound.fieldChapterPlan(7);
  const fieldCh13 = sound.fieldChapterPlan(13);
  if (fieldCh7.answerSeat !== 2 || !fieldCh7.invertMotif || !fieldCh13.endsOnRest) fail('fieldChapterPlan broke GF(13) answer or zero-rest invariants');
  const heldCall = sound.callAnswerTimingPlan({ mode: 'held' });
  const earlyCall = sound.callAnswerTimingPlan({ mode: 'early' });
  if (!heldCall.companyEnters || earlyCall.companyEnters) fail('callAnswerTimingPlan did not distinguish held vs early company entry');
  if (sound.responseGrammarPlan('knock').intervals[1] !== -6 || sound.responseGrammarPlan('just_right').intervals.at(-1) !== 12) fail('responseGrammarPlan intervals drifted');
  if (sound.carrierRhythmSignature('figure').voiced) fail('carrierRhythmSignature voiced the unnamed figure');
  const cfgCheck = sound.setSoundConfig({ roomAir: 5, mysteryTerm: true });
  if (cfgCheck.ok || !cfgCheck.clamped.length || !cfgCheck.unknown.includes('mysteryTerm')) fail('setSoundConfig did not report clamped and unknown terms');
  sound.setSoundConfig({ roomAir: 1 });
  // Full 26-chapter LEVEL_CELLS coverage, chapterCadencePlan, and callbackCuePlan bounds.
  const cellIds = new Set();
  for (let ch = 1; ch <= 26; ch += 1) {
    const cell = sound.LEVEL_CELLS[ch];
    if (!cell?.id || !cell.leadVoice) fail(`chapter ${ch} lacks a LEVEL_CELLS entry or leadVoice`);
    else cellIds.add(cell.id);
  }
  if (cellIds.size !== 26) fail(`expected 26 unique LEVEL_CELLS ids, found ${cellIds.size}`);
  if (sound.chapterCadencePlan({ chapter: 9 }).homeBass !== -5 || sound.chapterCadencePlan({ chapter: 14 }).homeSemis.length !== 1 || !sound.chapterCadencePlan({ chapter: 13, field: true, endsOnRest: true }).restOnly) {
    fail('chapterCadencePlan did not preserve per-chapter cadence character');
  }
  ['setup', 'turn', 'payoff'].forEach((stage) => {
    const c = sound.callbackCuePlan({ stage, step: stage === 'payoff' ? 3 : stage === 'turn' ? 2 : 1, count: 3, sign: stage === 'payoff' ? 'boon' : 'bane' });
    if (!c.notes.length || c.notes.some((n) => n.vol <= 0 || n.vol > 0.035)) fail(`callbackCuePlan(${stage}) out of bounds`);
  });
  notes.push(`field & grammar: GF(13) pitch table + answer inversion + zero rest, 26 LEVEL_CELLS + chapterCadencePlan, callbackCuePlan, call/answer early/held/open, response intervals, and setSoundConfig validation verified`);
}

notes.forEach((n) => console.log(`  ${n}`));
if (fails.length) {
  console.error(`[sound] ${fails.length} problem${fails.length === 1 ? '' : 's'}:`);
  fails.slice(0, 30).forEach((f) => console.error(`  ✕ ${f}`));
  process.exit(1);
}
console.log('[sound] ok. Plans only: nobody has listened, and how it sounds is not judged here.');
