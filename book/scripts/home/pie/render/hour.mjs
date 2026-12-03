// @ts-check
/**
 * pie/render/hour.mjs — the board's hour: what time of day the road is lit for.
 *
 * Each place has always had one light (pie-draw.mjs skyFor). The hour is a second light laid over it, and it can
 * come from the book: every drawn section of a chapter carries a scene sketch, and the sketch has a `light` line
 * ("first grey dawn over a frost-white field", "deep blue dusk; every lantern along the winding alleys glows").
 * hourOfLight() reads the hour out of that line, so the lanes are lit the way the passage beside them is written.
 * Nothing here draws: hourWash() returns weights of the page's own palette, and the renderer mixes them.
 *
 * The hour is a number from 0 (first light) to 1 (night). ⚙ Setup › The board › Hour chooses where it comes from,
 * and that choice is the closed set HourMode (`HOUR_MODES`). hourModeOf() reads a stored value back into the set;
 * anything else, including a name of the day the sheet does not offer, is place. hourFor() handles every mode,
 * and does not type-check until a new one is given a meaning.
 *   place     no hour: each place keeps its one light (as before)
 *   passage   from the passage being carried through; where a section has no sketch, the last hour stands
 *   arc       every chapter is a day, dawn at its first line and night at its last
 *   dawn, noon, dusk, night   held. morning, day, afternoon and twilight are names a page can say, not holds
 *   clock     the reader's own clock
 */

/** @typedef {'paper' | 'deep' | 'ink' | 'muted' | 'accent' | 'gold' | 'hearth' | 'berry' | 'night'} Tone */
/** @typedef {keyof typeof HOUR_AT} HourName */
/** @typedef {{ at: number, name: HourName, top: Partial<Record<Tone, number>>, bottom: Partial<Record<Tone, number>>, stars: number, lamps: number }} HourKey */
/** @typedef {{ at: number | null, storm: boolean, word: HourName | 'storm' }} LightRead */
/** @typedef {{ at: number, storm: boolean }} HourLit */
/**
 * What ⚙ Setup › Hour may ask for. A held hour (`dawn`, `noon`, `dusk`, `night`) is also an {@link HourName}.
 * `morning`, `day`, `afternoon` and `twilight` are names a page can say, and not modes: holding one of them
 * would be a choice the sheet does not offer.
 * @typedef {typeof HOUR_MODES[number]} HourMode
 */
/**
 * Weights of the page's own palette, how many stars, how lit the lamps are, and where the sun or the moon stands.
 * @typedef {{ top: Array<[Tone, number]>, bottom: Array<[Tone, number]>, stars: number, lamps: number, disc: { x: number, y: number, sun: number, moon: number } }} HourWash
 */

/** Named hours on the 0..1 day. Names, not modes: see {@link HourMode}. */
export const HOUR_AT = Object.freeze({ dawn: 0.04, morning: 0.2, noon: 0.36, day: 0.44, afternoon: 0.54, dusk: 0.7, twilight: 0.83, night: 1 });

/** The closed set of Hour choices, in the order the sheet offers them. The type {@link HourMode} is this list. */
export const HOUR_MODES = /** @type {readonly ['place', 'passage', 'arc', 'dawn', 'noon', 'dusk', 'night', 'clock']} */ (['place', 'passage', 'arc', 'dawn', 'noon', 'dusk', 'night', 'clock']);

/** @type {ReadonlySet<string>} */
const HOUR_MODE_SET = new Set(HOUR_MODES);

/** Tones a wash may lean toward. Iterating these, not `Object.keys`, keeps each weight a {@link Tone}. */
const TONES = /** @type {readonly Tone[]} */ (['paper', 'deep', 'ink', 'muted', 'accent', 'gold', 'hearth', 'berry', 'night']);

/* The wash at each hour, as how far the sky's top and foot lean toward a colour of the page's own palette. Kept
 * shallow at the foot, where the carrier stands: the hour is weather, and nothing on the road is harder to see for it. */
/** @type {ReadonlyArray<HourKey>} */
export const HOUR_KEYS = Object.freeze([
  { at: 0, name: 'dawn', top: { hearth: 0.17, berry: 0.07 }, bottom: { accent: 0.05 }, stars: 0.15, lamps: 0.3 },
  { at: 0.2, name: 'morning', top: { gold: 0.07 }, bottom: {}, stars: 0, lamps: 0 },
  { at: 0.36, name: 'noon', top: { paper: 0.14 }, bottom: { paper: 0.05 }, stars: 0, lamps: 0 },
  { at: 0.54, name: 'afternoon', top: { gold: 0.1 }, bottom: {}, stars: 0, lamps: 0 },
  { at: 0.7, name: 'dusk', top: { hearth: 0.24, gold: 0.08 }, bottom: { night: 0.12 }, stars: 0.1, lamps: 0.55 },
  { at: 0.83, name: 'twilight', top: { berry: 0.24, night: 0.2 }, bottom: { night: 0.17 }, stars: 0.55, lamps: 0.85 },
  { at: 1, name: 'night', top: { night: 0.44 }, bottom: { night: 0.22 }, stars: 1, lamps: 1 }
]);

/* Words a light line uses, most particular first within a hour. The earliest word in the line decides: "deep blue
 * dusk; every lantern glows" is dusk with lanterns in it, not night. */
/** @type {ReadonlyArray<readonly [RegExp, number, HourName]>} */
const LIGHT_WORDS = Object.freeze([
  [/\b(first light|first grey|dawn|sunrise|sunbreak|daybreak)\b/, HOUR_AT.dawn, 'dawn'],
  [/\b(morning|early light)\b/, HOUR_AT.morning, 'morning'],
  [/\b(noon|midday|high sun)\b/, HOUR_AT.noon, 'noon'],
  [/\b(afternoon|late light)\b/, HOUR_AT.afternoon, 'afternoon'],
  [/\b(sunset|dusk|level amber|last light|evening|long (?:teal )?shadows?)\b/, HOUR_AT.dusk, 'dusk'],
  [/\b(twilight|gloaming|violet)\b/, HOUR_AT.twilight, 'twilight'],
  [/\b(night|midnight|moon\w*|starlight|black water)\b/, HOUR_AT.night, 'night'],
  // A lamp is a light somebody lit: indoors by day as often as not, so it reads as lamps-on, not as the dead of night.
  [/\b(lamplight|lamp|lanterns?|lantern-gold|candle\w*)\b/, HOUR_AT.twilight, 'twilight'],
  [/\b(sunlight|daylight|window-light|sun)\b/, HOUR_AT.day, 'day']
]);
/* A likeness ("load-light like lightning frozen in amber") is not weather. */
const STORM = /(?<!like )\b(storm\w*|lightning|thunder\w*|squall)\b/;

const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));

/**
 * The hour a scene sketch's light line names, or null when it names none (then the hour before it stands).
 * @param {unknown} text
 * @returns {LightRead | null}
 */
export function hourOfLight(text) {
  const line = String(text || '').toLowerCase();
  if (!line.trim()) return null;
  /** @type {{ index: number, at: number, word: HourName } | null} */
  let first = null;
  for (const [pattern, at, word] of LIGHT_WORDS) {
    const found = pattern.exec(line);
    if (found && (first === null || found.index < first.index)) first = { index: found.index, at, word };
  }
  const storm = STORM.test(line);
  // Weather that names no hour brings the storm and leaves the hour where it stood.
  if (first === null) return storm ? { at: null, storm, word: 'storm' } : null;
  return { at: first.at, storm, word: first.word };
}

/**
 * A stored choice as a mode. Anything the sheet does not offer — a name of the day, a blank, a hand-edited
 * record — is `place`, so the board keeps each place's own light instead of inventing a hold.
 * The set is {@link HOUR_MODES}, so a new mode is accepted here as soon as it is listed. `hourFor` is what
 * refuses to compile until that mode has a meaning.
 * @param {unknown} value
 * @returns {HourMode}
 */
export function hourModeOf(value) {
  if (typeof value !== 'string' || !HOUR_MODE_SET.has(value)) return 'place';
  return /** @type {HourMode} */ (value);
}

/**
 * The reader's clock as an hour of the board's day: first light at five, noon at twelve, dusk at six, night from ten.
 * An omitted clock is the clock now. Passing `undefined` is the same omission: a default parameter does not
 * fill an explicit `undefined`, and the board asks for the clock that way.
 * @param {Date} [now]
 * @returns {number}
 */
export function hourOfClock(now) {
  const clock = now instanceof Date ? now : new Date();
  const t = clock.getHours() + clock.getMinutes() / 60;
  /** @type {ReadonlyArray<[number, number]>} */
  const marks = [[0, 1], [4.5, 1], [5.5, HOUR_AT.dawn], [8, HOUR_AT.morning], [12, HOUR_AT.noon], [15, HOUR_AT.afternoon], [18, HOUR_AT.dusk], [20, HOUR_AT.twilight], [22, 1], [24, 1]];
  for (let i = 1; i < marks.length; i += 1) {
    const [t0, h0] = marks[i - 1];
    const [t1, h1] = marks[i];
    // Night to dawn runs back across the day's seam (1 to 0.04): it is the one stretch that falls.
    if (t <= t1) return h0 + (h1 - h0) * ((t - t0) / Math.max(0.001, t1 - t0));
  }
  return 1;
}

/**
 * The hour the board is lit for, or null when the mode is `place` (each place keeps its one light).
 * The `default` is `never`: a mode added to {@link HOUR_MODES} does not type-check until it is handled here.
 * @param {HourMode} mode
 * @param {{ progress?: number, light?: LightRead | null, last?: number | null, now?: Date }} [at]
 * @returns {HourLit | null}
 */
export function hourFor(mode, { progress = 0, light = null, last = null, now } = {}) {
  switch (mode) {
    case 'place':
      return null;
    case 'arc':
      return { at: clamp01(0.02 + clamp01(progress) * 0.98), storm: false };
    case 'passage':
    {
      const at = light?.at ?? last;
      return at == null ? null : { at, storm: Boolean(light?.storm) };
    }
    case 'clock':
      return { at: hourOfClock(now), storm: false };
    case 'dawn':
    case 'noon':
    case 'dusk':
    case 'night':
      return { at: HOUR_AT[mode], storm: false };
    default: {
      const unreachable = /** @type {never} */ (mode);
      return unreachable;
    }
  }
}

/** The hour's name, for a readout. @param {number} at @returns {HourName} */
export function hourName(at) {
  let best = HOUR_KEYS[0];
  HOUR_KEYS.forEach((key) => { if (Math.abs(key.at - at) < Math.abs(best.at - at)) best = key; });
  return best.name;
}

/**
 * The wash for an hour: weights toward the palette's own tones for the sky's top and its foot, how many stars,
 * how lit the lamps are, and where the sun or the moon stands (x and y as shares of the board's width and of the
 * band of sky it crosses; 0 is the left and the top).
 * @param {number} at
 * @param {{ storm?: boolean }} [opts]
 * @returns {HourWash}
 */
export function hourWash(at, { storm = false } = {}) {
  const h = clamp01(at);
  let i = 1;
  while (i < HOUR_KEYS.length - 1 && HOUR_KEYS[i].at < h) i += 1;
  const a = HOUR_KEYS[i - 1];
  const b = HOUR_KEYS[i];
  const k = clamp01((h - a.at) / Math.max(0.001, b.at - a.at));
  /** @param {'top' | 'bottom'} part @returns {Array<[Tone, number]>} */
  const blend = (part) => {
    /** @type {Array<[Tone, number]>} */
    const weights = [];
    TONES.forEach((tone) => {
      const w = (a[part][tone] || 0) * (1 - k) + (b[part][tone] || 0) * k;
      if (w > 0.004) weights.push([tone, w]);
    });
    return weights;
  };
  const top = blend('top');
  const bottom = blend('bottom');
  if (storm) { top.push(['night', 0.16]); bottom.push(['night', 0.07]); }
  const moon = clamp01((h - 0.8) / 0.1);
  return {
    top,
    bottom,
    stars: (a.stars * (1 - k) + b.stars * k) * (storm ? 0.3 : 1),
    lamps: a.lamps * (1 - k) + b.lamps * k,
    disc: { x: h, y: 1 - Math.sin(Math.PI * Math.min(1, h * 0.96 + 0.02)), sun: storm ? 0 : clamp01((0.86 - h) / 0.1), moon: storm ? moon * 0.4 : moon }
  };
}
