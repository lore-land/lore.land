// @ts-check
/**
 * pie/audio/harmony.mjs — chapter keys, room sigil colours, level cells, four-movement arcs,
 * foreshadow degrees, and cross-host harmonic number-theory bridges.
 *
 * Pure and speaker-free: sound-check.mjs, pie-sound.mjs, and cross-host tools share one
 * harmonic truth without needing an AudioContext.
 */

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));

export const ROOTS = Object.freeze([
  293.66, 261.63, 329.63, 311.13, 277.18, 349.23, 293.66, 261.63, 392, 220, 246.94, 329.63, 293.66,
  261.63, 349.23, 329.63, 311.13, 277.18, 349.23, 293.66, 261.63, 392, 220, 246.94, 329.63, 293.66
]);
export const PULSES = Object.freeze([
  96, 92, 104, 88, 100, 108, 96, 92, 112, 84, 100, 104, 96,
  90, 108, 104, 88, 100, 108, 96, 92, 112, 84, 100, 104, 96
]);
export const MAJOR = Object.freeze([0, 2, 4, 7, 9]);
export const MINOR = Object.freeze([0, 3, 5, 7, 10]);
export const JAZZ_MAJOR = Object.freeze([0, 2, 4, 5, 7, 9, 11]);
export const DORIAN = Object.freeze([0, 2, 3, 5, 7, 9, 10]);
export const OPEN = Object.freeze([0, 2, 5, 7, 10]);

/** @typedef {{ bass: number, pcs: readonly number[], minor?: { bass: number, pcs: readonly number[] } }} ColourSpec */

/** @type {Readonly<Record<string, ColourSpec>>} */
export const COLOURS = Object.freeze({
  '.': { bass: 0, pcs: [0, 4, 7] },
  '!': { bass: 0, pcs: [0, 7] },
  '?': { bass: 0, pcs: [0, 2, 7] },
  '~': { bass: 5, pcs: [0, 4, 5, 9] },
  '@': { bass: 9, pcs: [0, 4, 9] },
  '&': { bass: 0, pcs: [0, 2, 4, 7] },
  '*': { bass: 0, pcs: [0, 4, 7, 9], minor: { bass: 0, pcs: [0, 3, 7, 10] } },
  '^': { bass: 7, pcs: [0, 2, 7] },
  '#': { bass: 4, pcs: [4, 7, 11] },
  '=': { bass: 2, pcs: [2, 9], minor: { bass: 7, pcs: [2, 7] } },
  '%': { bass: 2, pcs: [2, 5, 9], minor: { bass: 10, pcs: [2, 5, 10] } },
  '$': { bass: 5, pcs: [0, 5, 9] }
});

/** @type {Readonly<Record<string, ColourSpec>>} */
export const JAZZ = Object.freeze({
  '.': { bass: 0, pcs: [0, 4, 7, 11] },
  '!': { bass: 0, pcs: [0, 5, 10] },
  '?': { bass: 0, pcs: [0, 2, 7, 9] },
  '~': { bass: 5, pcs: [0, 4, 5, 7, 9] },
  '@': { bass: 9, pcs: [0, 4, 7, 9] },
  '&': { bass: 0, pcs: [0, 2, 4, 7, 11] },
  '*': { bass: 0, pcs: [0, 2, 4, 7, 9] },
  '^': { bass: 7, pcs: [2, 5, 7, 8, 11] },
  '#': { bass: 4, pcs: [2, 4, 7, 11] },
  '=': { bass: 2, pcs: [0, 2, 5, 9] },
  '%': { bass: 2, pcs: [0, 2, 4, 5, 9] },
  '$': { bass: 5, pcs: [0, 4, 5, 9, 11] }
});

/** @type {Readonly<Record<number, number>>} */
export const FALLS = Object.freeze({ 4: 3, 9: 8, 11: 10 });
/** @type {Readonly<Record<number, number>>} */
export const RAISES = Object.freeze({ 4: 5, 9: 10, 11: 10 });

/**
 * A room's chord as a plan, with no audio: its bass, its tones, the scale the line walks, and the tones it sings.
 * @param {string} sigil
 * @param {{ jazz?: boolean, minor?: boolean, open?: boolean }} [opts]
 */
export function colourPlan(sigil, { jazz = false, minor = false, open = false } = {}) {
  const table = jazz ? JAZZ : COLOURS;
  const base = table[sigil] || table['.'];
  const own = minor && base.minor ? base.minor : null;
  const colour = own || base;
  const fall = (/** @type {number} */ pc) => (minor && !own ? (FALLS[pc] ?? pc) : open ? (RAISES[pc] ?? pc) : pc);
  const scale = minor ? (jazz ? DORIAN : MINOR) : open ? OPEN : jazz ? JAZZ_MAJOR : MAJOR;
  const pcs = [...new Set(colour.pcs.map(fall))].sort((a, b) => a - b);
  let sung = pcs.filter((pc) => scale.includes(pc));
  if (sung.length < 2) sung = [...new Set([...sung, 0, 7])].sort((a, b) => a - b);
  return { sigil: table[sigil] ? sigil : '.', bass: fall(colour.bass), pcs, sung, scale: [...scale] };
}

/** @typedef {{ id: string, bridge?: string, comp?: string, harmony?: string, turnaround?: string, rising?: string, guide?: string, leadVoice?: 'marimba' | 'kalimba' | 'vibes' | 'celesta' | 'musicBox' | 'honk' }} LevelCell */

/** One cell of the shared form, per chapter (all 26 chapters), taken from `.spw/runtime/pie-levels.spw`. @type {Readonly<Record<number, Readonly<LevelCell>>>} */
export const LEVEL_CELLS = Object.freeze({
  1: Object.freeze({ id: 'torch_march', leadVoice: 'marimba' }),
  2: Object.freeze({ id: 'late_echo', bridge: 'backdoor', leadVoice: 'kalimba' }),
  3: Object.freeze({ id: 'sand_signals', rising: 'complement', leadVoice: 'kalimba' }),
  4: Object.freeze({ id: 'crosswind_gusts', comp: 'charleston', leadVoice: 'kalimba' }),
  5: Object.freeze({ id: 'quiet_rift', turnaround: 'withhold', leadVoice: 'marimba' }),
  6: Object.freeze({ id: 'threes', comp: 'charleston', leadVoice: 'celesta' }),
  7: Object.freeze({ id: 'uneven_oath', harmony: 'swing_only', leadVoice: 'vibes' }),
  8: Object.freeze({ id: 'well_drips', rising: 'pedal', leadVoice: 'vibes' }),
  9: Object.freeze({ id: 'missing_ninth', turnaround: 'withhold', leadVoice: 'honk' }),
  10: Object.freeze({ id: 'three_in_four', rising: 'pedal', leadVoice: 'marimba' }),
  11: Object.freeze({ id: 'early_bloom', guide: 'anticipate', leadVoice: 'musicBox' }),
  12: Object.freeze({ id: 'two_currents', rising: 'complement', leadVoice: 'kalimba' }),
  13: Object.freeze({ id: 'shell_door', guide: 'anticipate', leadVoice: 'vibes' }),
  14: Object.freeze({ id: 'one_beat', turnaround: 'single', leadVoice: 'celesta' }),
  15: Object.freeze({ id: 'three_knocks', turnaround: 'tries', leadVoice: 'marimba' }),
  16: Object.freeze({ id: 'scullery_rinse', bridge: 'backdoor', leadVoice: 'vibes' }),
  17: Object.freeze({ id: 'unasked_stamp', harmony: 'swing_only', leadVoice: 'kalimba' }),
  18: Object.freeze({ id: 'flour_hush', turnaround: 'single', leadVoice: 'musicBox' }),
  19: Object.freeze({ id: 'snail_clear', comp: 'charleston', leadVoice: 'celesta' }),
  20: Object.freeze({ id: 'every_third_chime', rising: 'complement', leadVoice: 'kalimba' }),
  21: Object.freeze({ id: 'fourteen_inches', comp: 'charleston', leadVoice: 'marimba' }),
  22: Object.freeze({ id: 'copper_drop', guide: 'anticipate', leadVoice: 'celesta' }),
  23: Object.freeze({ id: 'night_dividers', rising: 'pedal', leadVoice: 'vibes' }),
  24: Object.freeze({ id: 'four_shutters', rising: 'complement', leadVoice: 'celesta' }),
  25: Object.freeze({ id: 'hearth_vent', comp: 'charleston', leadVoice: 'marimba' }),
  26: Object.freeze({ id: 'uneven_slice', turnaround: 'tries', leadVoice: 'honk' })
});

/** A foreshadow's parked scale degrees (never the root). */
export const DEBT_PCS = Object.freeze([2, 4, 5, 7, 9]);

/** @param {number} degree */
export const debtPc = (degree) => DEBT_PCS[(Math.round(Number(degree) || 1) - 1 + DEBT_PCS.length) % DEBT_PCS.length];

/** Step a downbeat off a parked degree. @param {number} semi @param {number | null | undefined} degree */
export const offDebt = (semi, degree) => {
  if (degree == null) return semi;
  const pc = ((semi % 12) + 12) % 12;
  if (pc !== debtPc(degree)) return semi;
  return semi + 2;
};

/** Deterministic FNV-1a 32-bit hash for trope/foreshadow IDs. @param {unknown} text */
export function nameHash(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0) || 0; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** A foreshadow's parked scale degree, 1 through 5, never the root. @param {string} id */
export function foreshadowDegree(id) {
  return (nameHash(String(id || 'mark')) % DEBT_PCS.length) + 1;
}

/**
 * Where a foreshadow stands across its chapter appearances.
 * @param {string} id
 * @param {{ chapter?: number, appearances?: number[], movement?: string }} [opts]
 */
export function foreshadowPlan(id, { chapter = 1, appearances = [], movement = '' } = {}) {
  const degree = foreshadowDegree(id);
  const chs = [...new Set((appearances || []).map((n) => Math.floor(Number(n))).filter((n) => n > 0))].sort((a, b) => a - b);
  const chapterN = Math.max(1, Math.floor(Number(chapter) || 1));
  if (!chs.length) return { id: String(id || ''), degree, stage: 'whisper', mayLand: false, turned: false, first: null, last: null, appearances: /** @type {number[]} */ ([]) };
  const first = chs[0];
  const last = chs[chs.length - 1];
  const idx = chs.indexOf(chapterN);
  const onlyHere = chs.length === 1;
  const mayLand = chapterN === last && (!onlyHere || movement === 'turnaround');
  let stage = 'glimpse';
  if (idx < 0 || chapterN < first) stage = 'whisper';
  else if (idx === 0 && !onlyHere) stage = 'whisper';
  else if (mayLand) stage = 'reveal';
  else if (chapterN === last || idx === chs.length - 2) stage = 'passage';
  return { id: String(id || ''), degree, stage, mayLand, turned: stage === 'passage', first, last, appearances: chs };
}

/**
 * Four-movement harmonic progression through a chapter (`0..1` progress):
 * opening -> rising -> bridge -> turnaround, modulated by LEVEL_CELLS.
 * @param {{ progress?: number, bar?: number, step?: number, stage?: number, chapter?: number }} [opts]
 */
export function chapterArcPlan({ progress = 0, bar = 0, step = 0, stage = 1, chapter = 0 } = {}) {
  const p = clamp(Number(progress) || 0, 0, 1);
  const inPhrase = ((Math.floor(Number(bar) || 0) % 4) + 4) % 4;
  const movement = p < 0.25 ? 'opening' : p < 0.55 ? 'rising' : p < 0.82 ? 'bridge' : 'turnaround';
  const cell = LEVEL_CELLS[Math.floor(Number(chapter) || 0)] || null;
  let bassCycle = movement === 'opening'
    ? [0, 0, 0, 5]
    : movement === 'rising'
      ? [0, 5, 2, 7]
      : movement === 'bridge'
        ? [-3, 5, 4, 7]
        : [2, 7, 0, 7];
  let guideCycle = movement === 'opening'
    ? [4, 4, 3, 2]
    : movement === 'rising'
      ? [4, 5, 2, 11]
      : movement === 'bridge'
        ? [3, 9, 8, 11]
        : [5, 11, 4, 9];
  const pedalHolds = Boolean(cell?.rising === 'pedal' && movement === 'rising');
  const withhold = Boolean(cell?.turnaround === 'withhold' && movement === 'turnaround');
  const single = Boolean(cell?.turnaround === 'single' && movement === 'turnaround');
  const tries = Boolean(cell?.turnaround === 'tries' && movement === 'turnaround');
  const complement = Boolean(cell?.rising === 'complement' && (movement === 'rising' || movement === 'bridge'));
  const anticipate = Boolean(cell?.guide === 'anticipate');
  if (cell?.bridge === 'backdoor' && movement === 'bridge') bassCycle = [0, 10, 5, 0];
  if (pedalHolds) bassCycle = [0, 0, 0, 5];
  if (withhold) bassCycle = [2, 7, 7, 2];
  if (single) { bassCycle = [0, 0, 0, 0]; guideCycle = [4, 4, 4, 4]; }
  if (tries) bassCycle = [2, 7, 5, 0];
  const bassOffset = bassCycle[inPhrase];
  const guideToneOffset = guideCycle[inPhrase];
  const turnOffset = step === 12 ? (movement === 'turnaround' ? 2 : 7) : (movement === 'bridge' ? 4 : -5);
  const motifForm = movement === 'opening' ? 'prime' : movement === 'rising' ? 'answer' : movement === 'bridge' ? 'inversion' : 'resolve';
  const harmonyRole = movement === 'opening' ? 'tonic_pedal' : movement === 'rising' ? 'subdominant_walk' : movement === 'bridge' ? 'mediant_bridge' : 'cadential_ii_V_I';
  /** @type {number | null} */
  let motifDeg = (step === 8 && stage >= 2 && movement !== 'opening')
    ? (movement === 'rising' ? (inPhrase % 2 ? 2 : 1) : movement === 'bridge' ? 3 + (inPhrase % 2) : 4)
    : (step === 12 && stage >= 2 && movement === 'turnaround')
      ? 5
      : null;
  if (withhold || single) motifDeg = null;
  return {
    movement,
    inPhrase,
    bassOffset,
    guideToneOffset,
    turnOffset,
    motifForm,
    harmonyRole,
    motifDeg,
    cell: cell?.id || '',
    leadVoice: cell?.leadVoice || 'kalimba',
    pedalHolds,
    withhold,
    single,
    tries,
    complement,
    anticipate,
    volMul: movement === 'turnaround' ? 1.15 : movement === 'bridge' ? 1.08 : 1
  };
}

/**
 * Per-chapter closing cadence plan (speaker-free): honours each chapter's LEVEL_CELLS character
 * (withheld ninths hang open on V, kept Thursdays close on one spare beat, backdoor chapters step
 * through bVII, three-knock chapters knock three times into home) and GF(13) field zero-rests.
 * @param {{ chapter?: number, outcome?: string, jazz?: boolean, minor?: boolean, open?: boolean, field?: boolean, endsOnRest?: boolean }} [opts]
 */
export function chapterCadencePlan({ chapter = 1, outcome = 'carried', jazz = false, minor = false, open = false, field = false, endsOnRest = false } = {}) {
  const ch = clamp(Math.round(Number(chapter) || 1), 1, 26);
  const cell = LEVEL_CELLS[ch] || null;
  const leadVoice = cell?.leadVoice || 'celesta';
  const cleanOutcome = ['won', 'back', 'held', 'carried'].includes(outcome) ? outcome : 'carried';
  if (field && endsOnRest) {
    return {
      chapter: ch,
      cell: cell?.id || '',
      outcome: cleanOutcome,
      restOnly: true,
      leadVoice,
      approachBass: -17,
      approachSemis: /** @type {number[]} */ ([]),
      homeBass: -12,
      homeSemis: /** @type {number[]} */ ([]),
      homeVoice: leadVoice,
      tailSteps: 4
    };
  }
  const approachBass = cell?.bridge === 'backdoor' ? -14 : -17;
  const approachSemis = cell?.turnaround === 'single'
    ? [7]
    : cell?.turnaround === 'tries'
      ? [2, 7, 5]
      : cell?.bridge === 'backdoor'
        ? [10, 14]
        : (minor || open ? [7, 10] : [7, 9]);
  if (cleanOutcome === 'won') {
    return {
      chapter: ch, cell: cell?.id || '', outcome: cleanOutcome, restOnly: false, leadVoice,
      approachBass, approachSemis,
      homeBass: jazz ? -16 : -15,
      homeSemis: jazz ? [12, 15, 19] : [12],
      homeVoice: 'vibes',
      tailSteps: 4
    };
  }
  if (cleanOutcome === 'back') {
    return {
      chapter: ch, cell: cell?.id || '', outcome: cleanOutcome, restOnly: false, leadVoice,
      approachBass, approachSemis,
      homeBass: -12,
      homeSemis: jazz ? [11, 14, 16, 19] : [12, 16, 19],
      homeVoice: 'celesta',
      tailSteps: 4
    };
  }
  if (cleanOutcome === 'held') {
    return {
      chapter: ch, cell: cell?.id || '', outcome: cleanOutcome, restOnly: false, leadVoice,
      approachBass, approachSemis,
      homeBass: -12,
      homeSemis: jazz ? [9, 14, 15] : [12, 15],
      homeVoice: jazz ? 'vibes' : 'marimba',
      tailSteps: 4
    };
  }
  // 'carried' — colour the resolution with the chapter's own cell character.
  if (cell?.turnaround === 'withhold') {
    return {
      chapter: ch, cell: cell.id, outcome: cleanOutcome, restOnly: false, leadVoice,
      approachBass, approachSemis,
      homeBass: -5,
      homeSemis: jazz ? [11, 14, 17] : [7, 14],
      homeVoice: leadVoice === 'honk' ? 'vibes' : leadVoice,
      tailSteps: 4
    };
  }
  if (cell?.turnaround === 'single') {
    return {
      chapter: ch, cell: cell.id, outcome: cleanOutcome, restOnly: false, leadVoice,
      approachBass, approachSemis,
      homeBass: -12,
      homeSemis: [12],
      homeVoice: leadVoice,
      tailSteps: 3
    };
  }
  const homeSemis = jazz
    ? (minor ? [9, 14, 15] : [11, 14, 16])
    : [12, minor ? 15 : open ? 17 : 16];
  return {
    chapter: ch,
    cell: cell?.id || '',
    outcome: cleanOutcome,
    restOnly: false,
    leadVoice,
    approachBass,
    approachSemis,
    homeBass: -12,
    homeSemis,
    homeVoice: jazz ? 'vibes' : (leadVoice === 'honk' ? 'celesta' : leadVoice),
    tailSteps: 4
  };
}

/**
 * The GF(13) boonhonk field pitch table (`.spw/surfaces/boonhonk-field.spw`):
 * chapter n mod 13 mapped by discrete log base 2 (the doubling walk visits all 12 nonzero
 * seats in chromatic order; mirrors n + m = 13 sit a tritone apart; multiplicative answers
 * n * m ≡ 1 mod 13 invert around chapter 1; chapter 13 / 26 is the zero element: a rest).
 * @type {Readonly<Record<number, number | null>>}
 */
export const FIELD_PITCH_SEMITONES = Object.freeze({
  1: 0, 2: 1, 3: 4, 4: 2, 5: 9, 6: 5, 7: 11, 8: 3, 9: 8, 10: 10, 11: 7, 12: 6, 13: null
});

/** Generator-2 doubling walk through GF(13)*: chromatic order 0..11. */
export const FIELD_DOUBLING_WALK = Object.freeze([1, 2, 4, 8, 3, 6, 12, 11, 9, 5, 10, 7]);

/** How a shelf enters the harmony. Bonk uses bane's semitone and honk uses
 * boon's colour. Neither is a key of its own.
 * @type {Readonly<Record<string, { enters: string, semi: number }>>}
 */
export const SHELF_ENTRY = Object.freeze({
  boon: Object.freeze({ enters: 'boon', semi: 2 }),
  bane: Object.freeze({ enters: 'bane', semi: 1 }),
  bone: Object.freeze({ enters: 'bone', semi: 7 }),
  bonk: Object.freeze({ enters: 'bane', semi: 1 }),
  honk: Object.freeze({ enters: 'boon', semi: 2 })
});

/** Cosets of the cube roots of unity {1, 3, 9} — four augmented triads (boon, bane, bone). */
export const FIELD_TRIADS = Object.freeze([
  Object.freeze([1, 3, 9]),
  Object.freeze([2, 5, 6]),
  Object.freeze([4, 10, 12]),
  Object.freeze([7, 8, 11])
]);

/** Cosets of the fourth roots of unity {1, 5, 8, 12} — three diminished sevenths. */
export const FIELD_QUARTETS = Object.freeze([
  Object.freeze([1, 5, 8, 12]),
  Object.freeze([2, 3, 10, 11]),
  Object.freeze([4, 6, 7, 9])
]);

/** Multiplicative inverses in GF(13)*: n * m ≡ 1 (mod 13). @type {Readonly<Record<number, number | null>>} */
const FIELD_ANSWERS = Object.freeze({
  1: 1, 2: 7, 3: 9, 4: 10, 5: 8, 6: 11, 7: 2, 8: 5, 9: 3, 10: 4, 11: 6, 12: 12, 13: null
});

/**
 * Pure GF(13) boonhonk field musical descriptor for any chapter.
 * Trial mode (`=feel[field]`) uses `fieldRootHz`, `invertMotif`, and `endsOnRest` without changing
 * the default roots authored by ear in `pie-levels.spw`.
 * @param {number} [chapter]
 * @param {{ baseRootHz?: number }} [opts]
 */
export function fieldChapterPlan(chapter = 1, { baseRootHz = 293.66 } = {}) {
  const ch = Math.max(1, Math.floor(Number(chapter) || 1));
  const ringSeat = ((ch - 1) % 13) + 1;
  const book = Math.floor((ch - 1) / 13) + 1;
  const isZero = ringSeat === 13;
  const semitones = FIELD_PITCH_SEMITONES[ringSeat] ?? null;
  const base = Number.isFinite(Number(baseRootHz)) && Number(baseRootHz) > 0 ? Number(baseRootHz) : 293.66;
  const fieldRootHz = semitones == null ? base : Number((base * 2 ** (semitones / 12)).toFixed(2));
  const mirrorSeat = isZero ? null : 13 - ringSeat;
  const answerSeat = FIELD_ANSWERS[ringSeat] ?? null;
  const isImaginary = ringSeat === 5 || ringSeat === 8;
  const triad = isZero ? null : (FIELD_TRIADS.find((t) => t.includes(ringSeat)) || null);
  const quartet = isZero ? null : (FIELD_QUARTETS.find((q) => q.includes(ringSeat)) || null);
  const doublingIndex = isZero ? -1 : FIELD_DOUBLING_WALK.indexOf(ringSeat);
  // Answer partners on the higher side of the pair invert their earlier twin's motif.
  const invertMotif = answerSeat != null && answerSeat < ringSeat;
  return {
    chapter: ch,
    ringSeat,
    book,
    isZero,
    semitones,
    fieldRootHz,
    mirrorSeat,
    answerSeat,
    isImaginary,
    invertMotif,
    endsOnRest: isZero,
    triad: triad ? [...triad] : null,
    quartet: quartet ? [...quartet] : null,
    doublingIndex
  };
}

/**
 * Call-and-answer timing plan (modeled on the D-centered boon/bone/honk/bane rehearsal):
 * compares an early reply (ahead of release, blocking company entry), a held reply
 * (waiting past release so company can enter), and an open silence (pulse persists whole).
 * @param {{ pulseBpm?: number, mode?: 'early' | 'held' | 'open', barPairs?: number }} [opts]
 */
export function callAnswerTimingPlan({ pulseBpm = 104, mode = 'held', barPairs = 4 } = {}) {
  const bpm = clamp(Number(pulseBpm) || 104, 48, 180);
  const beatSec = 60 / bpm;
  const pairs = clamp(Math.floor(Number(barPairs) || 4), 1, 8);
  const cleanMode = mode === 'early' || mode === 'open' ? mode : 'held';
  const workPulseBeats = Array.from({ length: pairs * 8 }, (_, i) => i);
  const callSemis = Object.freeze([0, 3, 5]);   // D-F-G opening call (boon)
  const replySemis = Object.freeze([3, 2, 0]);  // F-E-D answer (honk)
  const releaseBeatInPair = 6;                  // late in bar 2 of each 2-bar pair (bane)
  const replyBeatInPair = cleanMode === 'early' ? 5 : cleanMode === 'held' ? 7 : null;
  const companyEnters = cleanMode === 'held';
  const events = [];
  for (let pair = 0; pair < pairs; pair += 1) {
    const baseBeat = pair * 8;
    callSemis.forEach((semi, i) => {
      events.push({ role: 'boon', semi, beat: baseBeat + i * 0.5, atSec: Number(((baseBeat + i * 0.5) * beatSec).toFixed(4)) });
    });
    if (replyBeatInPair != null) {
      replySemis.forEach((semi, i) => {
        const beat = baseBeat + replyBeatInPair + i * 0.5;
        events.push({ role: 'honk', semi, beat, atSec: Number((beat * beatSec).toFixed(4)) });
      });
    }
    if (companyEnters) {
      events.push({ role: 'company', semi: 7, beat: baseBeat + 7.5, atSec: Number(((baseBeat + 7.5) * beatSec).toFixed(4)) });
    }
  }
  return {
    pulseBpm: bpm,
    beatSec: Number(beatSec.toFixed(4)),
    mode: cleanMode,
    barPairs: pairs,
    releaseBeatInPair,
    replyBeatInPair,
    workPulseBeats,
    companyEnters,
    spaceOpen: cleanMode === 'open',
    releaseHeld: cleanMode === 'held',
    events
  };
}

/**
 * Cross-host harmonic number-theory bridge (audio-jazz-rhythm/PLAN.md):
 * computes the chapter's mod-13 ring seat (Book One <-> Book Two octave twin),
 * GF(13) boonhonk field relations, continued-fraction Pythagorean comma convergents
 * (1/2, 3/5, 7/12 vs 2^(7/12)), and bounded earcon ratios for cross-host ^ear{} export.
 * @param {number} [chapter]
 */
export function harmonicBridgePlan(chapter = 1) {
  const ch = Math.max(1, Math.floor(Number(chapter) || 1));
  const ringSeat = ((ch - 1) % 13) + 1;
  const book = Math.floor((ch - 1) / 13) + 1;
  const rootHz = ROOTS[(ch - 1) % ROOTS.length] || 293.66;
  const pulseBpm = PULSES[(ch - 1) % PULSES.length] || 96;
  const field = fieldChapterPlan(ch);
  const commaRatio = 531441 / 524288;
  return {
    chapter: ch,
    book,
    ringSeat,
    octaveTwin: book === 1 ? ch + 13 : ringSeat,
    rootHz,
    pulseBpm,
    field,
    shelfEntry: SHELF_ENTRY,
    commaCents: Number((1200 * Math.log2(commaRatio)).toFixed(2)),
    convergents: Object.freeze([
      { label: '1/2', ratio: 2 ** (1 / 2), cents: 600 },
      { label: '3/5', ratio: 2 ** (3 / 5), cents: 720 },
      { label: '7/12', ratio: 2 ** (7 / 12), cents: 700 },
      { label: '3/2', ratio: 1.5, cents: Number((1200 * Math.log2(1.5)).toFixed(2)) }
    ]),
    earSpell: `^ear{ .chapter[${ch}] .ring[${ringSeat}] %tempo[${pulseBpm}] %root[${Math.round(rootHz)}] }`
  };
}
