// @ts-check
/**
 * pie/audio/story-plans.mjs — pure tactile, narrative, wonder-syntax, easter-egg, and character
 * flourish note plans, plus composable phrase variation transforms.
 *
 * Speaker-free: every planner returns deterministic note arrays that pie-sound.mjs renders into
 * the chapter's key and active ear setting. Creative extensions can register new wonder kinds
 * or character flourishes via `registerWonderSyntax()` and `registerThemeFlourish()`, or derive
 * thematic variations via `composePhraseVariation()`.
 */

import { LEVEL_CELLS } from './harmony.mjs';

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));

/** @typedef {{ voice: string, deg?: number, bass?: number, octave?: number, semi?: number, at: number, dur: number, vol: number, side?: number }} StoryNote */
/** @typedef {{ sigil: string, container: string, lean: string, shape: readonly number[], voice: string }} WonderSyntaxMeta */

export const TEXTURES = Object.freeze({
  wap: Object.freeze(['splat', 'pillow', 'cream', 'bell']),
  steps: Object.freeze(['ground', 'tiptoe', 'felt', 'wood'])
});

const LANE_DEGS = Object.freeze([0, 2, 4, 7, 9]);
const STORY_BANE_KINDS = new Set(['banerose', 'clerk', 'dividers', 'throne', 'march', 'pane', 'baneberry', 'mime', 'mimewall']);
const STORY_BONE_KINDS = new Set(['stone', 'post', 'hole', 'ditch', 'snail', 'puddle', 'frost', 'beaver', 'boneberry']);

/**
 * Pure directional board-movement phrase plan for stepping across lanes and rows.
 * @param {{ lane?: number, row?: number, prevLane?: number, prevRow?: number, kind?: string, towardSafe?: boolean, diagonal?: boolean, dir?: number }} [opts]
 * @returns {{ notes: { semiOffset: number, dur: number, vol: number, at: number, panMul?: number }[] }}
 */
export function boardStepPlan({ lane = 2, row = 0, prevLane = lane, prevRow = row, kind = 'step', towardSafe = false, diagonal = false, dir = 1 } = {}) {
  const curL = clamp(Number(lane) || 0, 0, 4);
  const oldL = clamp(Number(prevLane) ?? curL, 0, 4);
  const curR = clamp(Number(row) || 0, 0, 4);
  const oldR = clamp(Number(prevRow) ?? curR, 0, 4);
  if (kind === 'bump') {
    return { notes: [{ semiOffset: -5, dur: 0.09, vol: 0.02, at: 0 }, { semiOffset: -12, dur: 0.14, vol: 0.016, at: 0.04 }] };
  }
  const start = LANE_DEGS[oldL] + oldR * 2;
  const dest = LANE_DEGS[curL] + curR * 2;
  if (kind === 'slide') {
    return { notes: [{ semiOffset: start + 12, dur: 0.12, vol: 0.018, at: 0 }, { semiOffset: dest + 19, dur: 0.2, vol: 0.02, at: 0.06 }] };
  }
  if (kind === 'climb' || curR !== oldR) {
    const up = curR > oldR || dir > 0;
    const notes = [
      { semiOffset: start + 12, dur: 0.11, vol: 0.016, at: 0 },
      { semiOffset: dest + (up ? 17 : 10), dur: 0.18, vol: 0.02, at: 0.055 }
    ];
    if (diagonal) notes.push({ semiOffset: dest + 24, dur: 0.18, vol: 0.014, at: 0.11 });
    return { notes };
  }
  const notes = [{ semiOffset: dest + 12, dur: 0.15, vol: 0.018, at: 0 }];
  if (diagonal) notes.unshift({ semiOffset: start + 12, dur: 0.1, vol: 0.014, at: 0 });
  if (towardSafe) notes.push({ semiOffset: dest + 19, dur: 0.2, vol: 0.017, at: 0.065 });
  return { notes };
}

/**
 * Pure maneuvering-trick note plan (hop clears, apex hangs, imaginary glass, shield warmth, bank shots).
 * @param {string} kind
 * @param {{ clears?: number, high?: boolean, inTime?: boolean, count?: number }} [opts]
 * @returns {{ notes: StoryNote[] }}
 */
export function trickPlan(kind, { clears = 1, high = false, inTime = false, count = 1 } = {}) {
  const n = Math.max(1, Math.min(4, Number(clears) || 1));
  const chain = Math.max(1, Math.min(4, Number(count) || 1));
  switch (kind) {
    case 'hop_clear': {
      if (high || n >= 2) {
        return {
          notes: [
            { voice: 'celesta', deg: 2, octave: 12, at: 0, dur: 0.18, vol: 0.026, side: -0.15 },
            { voice: 'vibes', deg: 4, octave: 12, at: 0.05, dur: 0.24, vol: 0.028, side: 0 },
            { voice: 'celesta', deg: 5 + Math.min(2, n - 1), octave: 12, at: 0.1, dur: 0.34, vol: 0.026, side: 0.18 }
          ]
        };
      }
      return {
        notes: [
          { voice: 'kalimba', deg: 2 + (inTime ? chain : 0), octave: 12, at: 0, dur: 0.16, vol: 0.026 },
          { voice: inTime ? 'celesta' : 'kalimba', deg: 4 + (inTime ? chain : 0), octave: 12, at: 0.06, dur: 0.24, vol: 0.024, side: 0.12 }
        ]
      };
    }
    case 'apex':
      return { notes: [{ voice: 'celesta', deg: 3 + Math.min(2, chain - 1), octave: 12, at: 0, dur: 0.22, vol: 0.02 }] };
    case 'mime_glass':
      return {
        notes: [
          { voice: 'celesta', deg: 4, octave: 24, at: 0, dur: 0.28, vol: 0.024, side: -0.2 },
          { voice: 'celesta', deg: 5, octave: 24, at: 0.045, dur: 0.34, vol: 0.02, side: 0.2 }
        ]
      };
    case 'pierce':
      return {
        notes: [
          { voice: 'vibes', deg: 3, octave: 12, at: 0, dur: 0.2, vol: 0.03 },
          { voice: 'celesta', deg: 5, octave: 12, at: 0.04, dur: 0.26, vol: 0.024 }
        ]
      };
    case 'shield_hold':
      return {
        notes: [
          { voice: 'marimba', bass: 0, at: 0, dur: 0.36, vol: 0.04 },
          { voice: 'vibes', deg: 2, octave: 12, at: 0.02, dur: 0.42, vol: 0.028, side: -0.12 },
          { voice: 'vibes', deg: 4, octave: 12, at: 0.09, dur: 0.48, vol: 0.024, side: 0.12 }
        ]
      };
    case 'frill_catch':
      return {
        notes: [
          { voice: 'marimba', bass: 0, at: 0, dur: 0.2, vol: 0.032 },
          { voice: 'kalimba', deg: 2, octave: 12, at: 0.03, dur: 0.18, vol: 0.022 }
        ]
      };
    case 'unkept_pass':
      return {
        notes: [
          { voice: 'musicBox', deg: 1, octave: 12, at: 0, dur: 0.22, vol: 0.02, side: -0.16 },
          { voice: 'musicBox', deg: 3, octave: 12, at: 0.055, dur: 0.28, vol: 0.02, side: 0.16 }
        ]
      };
    case 'bank_score':
      return {
        notes: [
          { voice: 'celesta', deg: 4, octave: 12, at: 0, dur: 0.24, vol: 0.028, side: -0.15 },
          { voice: 'celesta', deg: 6, octave: 12, at: 0.06, dur: 0.36, vol: 0.028, side: 0.15 }
        ]
      };
    default:
      return { notes: [{ voice: 'celesta', deg: 4, octave: 12, at: 0, dur: 0.2, vol: 0.02 }] };
  }
}

/**
 * Story gesture for a power-up spell: translates what the spell does in the book into a 2-4 note pulse motif.
 * @param {{ id?: string, timed?: Record<string, number>, acts?: string[], charges?: Record<string, number> } | null | undefined} power
 * @returns {{ role: string, notes: StoryNote[] }}
 */
export function powerStoryPlan(power) {
  const timed = power?.timed || {};
  const acts = power?.acts || [];
  const charges = power?.charges || {};
  if (timed.lag) {
    return {
      role: 'lag',
      notes: [
        { voice: 'marimba', bass: 12, at: 0, dur: 0.26, vol: 0.032 },
        { voice: 'vibes', deg: 2, octave: 12, at: 0.26, dur: 0.34, vol: 0.026, side: 0.14 }
      ]
    };
  }
  if (timed.lit) {
    return {
      role: 'lit',
      notes: [
        { voice: 'vibes', deg: 0, octave: 12, at: 0, dur: 0.26, vol: 0.024 },
        { voice: 'vibes', deg: 2, octave: 12, at: 0.07, dur: 0.3, vol: 0.024 },
        { voice: 'celesta', deg: 5, octave: 12, at: 0.14, dur: 0.42, vol: 0.022 }
      ]
    };
  }
  if (timed.unkept) {
    return {
      role: 'unkept',
      notes: [
        { voice: 'musicBox', deg: 0, octave: 12, at: 0, dur: 0.24, vol: 0.024, side: -0.15 },
        { voice: 'musicBox', deg: 3, octave: 12, at: 0.08, dur: 0.3, vol: 0.022, side: 0.15 },
        { voice: 'celesta', deg: 4, octave: 12, at: 0.16, dur: 0.38, vol: 0.02 }
      ]
    };
  }
  if (charges.echoes) {
    return {
      role: 'echoes',
      notes: [
        { voice: 'celesta', deg: 4, octave: 12, at: 0, dur: 0.22, vol: 0.03, side: -0.2 },
        { voice: 'celesta', deg: 4, octave: 12, at: 0.18, dur: 0.32, vol: 0.016, side: 0.2 }
      ]
    };
  }
  if (acts.includes('honk')) {
    return {
      role: 'honk',
      notes: [
        { voice: 'kalimba', deg: 2, octave: 12, at: 0, dur: 0.14, vol: 0.028, side: -0.2 },
        { voice: 'kalimba', deg: 4, octave: 12, at: 0.08, dur: 0.16, vol: 0.026, side: 0.2 },
        { voice: 'vibes', deg: 5, octave: 12, at: 0.18, dur: 0.28, vol: 0.024 }
      ]
    };
  }
  if (timed.true_aim) {
    return {
      role: 'true_aim',
      notes: [
        { voice: 'celesta', deg: 3, octave: 12, at: 0, dur: 0.14, vol: 0.024 },
        { voice: 'celesta', deg: 4, octave: 12, at: 0.06, dur: 0.14, vol: 0.022 },
        { voice: 'celesta', deg: 5, octave: 12, at: 0.12, dur: 0.3, vol: 0.024 }
      ]
    };
  }
  if (acts.includes('level') || acts.includes('forgive')) {
    return {
      role: 'settle',
      notes: [
        { voice: 'vibes', deg: 4, octave: 12, at: 0, dur: 0.22, vol: 0.024 },
        { voice: 'marimba', bass: 12, at: 0.09, dur: 0.34, vol: 0.03 }
      ]
    };
  }
  return {
    role: timed.glimpse ? 'glimpse' : 'story',
    notes: [
      { voice: 'vibes', deg: 2, octave: 12, at: 0, dur: 0.22, vol: 0.024 },
      { voice: 'celesta', deg: 4, octave: 12, at: 0.09, dur: 0.3, vol: 0.02 }
    ]
  };
}

/**
 * Quiet close-pass resolution cue connecting a dodged or handled obstacle to its story leaning.
 * @param {string} kind
 * @returns {{ lean: 'bane' | 'bone' | 'boon', notes: StoryNote[] } | null}
 */
export function obstacleStoryPlan(kind) {
  if (!kind) return null;
  if (STORY_BANE_KINDS.has(kind)) {
    return {
      lean: 'bane',
      notes: [
        { voice: 'vibes', deg: 4, octave: 12, at: 0, dur: 0.14, vol: 0.018 },
        { voice: 'vibes', deg: 3, octave: 12, at: 0.07, dur: 0.22, vol: 0.016 }
      ]
    };
  }
  if (STORY_BONE_KINDS.has(kind)) {
    return {
      lean: 'bone',
      notes: [
        { voice: 'kalimba', deg: 3, octave: 0, at: 0, dur: 0.14, vol: 0.02 },
        { voice: 'marimba', bass: 12, at: 0.06, dur: 0.22, vol: 0.018 }
      ]
    };
  }
  return {
    lean: 'boon',
    notes: [
      { voice: 'celesta', deg: 2, octave: 12, at: 0, dur: 0.14, vol: 0.018 },
      { voice: 'celesta', deg: 5, octave: 12, at: 0.07, dur: 0.24, vol: 0.016 }
    ]
  };
}

/** @type {Readonly<Record<string, Readonly<WonderSyntaxMeta>>>} */
const WONDER_SYNTAX_META = Object.freeze({
  creature: Object.freeze({ sigil: '@', container: '{}', lean: 'creature', shape: [0, 1, 3, 2], voice: 'musicBox' }),
  antique: Object.freeze({ sigil: '.', container: '{}', lean: 'antique', shape: [0, 0, 2, 1], voice: 'musicBox' }),
  artifact: Object.freeze({ sigil: '*', container: '[]', lean: 'artifact', shape: [2, 0, 3, 1], voice: 'musicBox' }),
  contrivance: Object.freeze({ sigil: '$', container: '()', lean: 'contrivance', shape: [0, 1, 2, 3], voice: 'musicBox' }),
  bracework: Object.freeze({ sigil: '&', container: '{}', lean: 'bracework', shape: [0, 2, 1, 3], voice: 'musicBox' }),
  saying: Object.freeze({ sigil: '#', container: '<>', lean: 'saying', shape: [3, 2, 1, 0], voice: 'musicBox' })
});

/** @type {Map<string, Readonly<WonderSyntaxMeta>>} */
const customWonderSyntax = new Map();

/**
 * Register a new collectible wonder kind's Spw syntax + arpeggio contour (PLAN.E ecology extension).
 * @param {string} kind
 * @param {WonderSyntaxMeta} meta
 */
export function registerWonderSyntax(kind, meta) {
  const key = String(kind || '').trim();
  if (!key || !Array.isArray(meta?.shape) || !meta.shape.length) return false;
  customWonderSyntax.set(key, Object.freeze({
    sigil: String(meta.sigil || '*'),
    container: String(meta.container || '{}'),
    lean: String(meta.lean || key),
    shape: Object.freeze(meta.shape.map(Number).filter(Number.isFinite)),
    voice: String(meta.voice || 'musicBox')
  }));
  return true;
}

/**
 * Collectible syntax wonder note plan: translates `?kind{ … }` unfound probes vs. answered
 * sigil + container + movement into a pure note sequence.
 * @param {string | { kind?: string, id?: string, spw?: string, found?: boolean, movement?: string } | null | undefined} kindOrWonder
 * @param {{ found?: boolean, movement?: string }} [opts]
 * @returns {{ kind: string, sigil: string, container: string, lean: string, spw: string, notes: StoryNote[] }}
 */
export function wonderSyntaxPlan(kindOrWonder, { found = true, movement = 'opening' } = {}) {
  const isObj = typeof kindOrWonder === 'object' && kindOrWonder !== null;
  const rawKind = isObj ? String(kindOrWonder.kind || 'creature') : String(kindOrWonder || 'creature');
  const isFound = isObj && kindOrWonder.found !== undefined ? Boolean(kindOrWonder.found) : Boolean(found);
  const mov = isObj && kindOrWonder.movement ? String(kindOrWonder.movement) : String(movement || 'opening');
  const id = isObj && kindOrWonder.id ? String(kindOrWonder.id).replace(/-/g, '_') : rawKind;
  const customSpw = isObj && kindOrWonder.spw ? String(kindOrWonder.spw) : '';
  const meta = customWonderSyntax.get(rawKind) || WONDER_SYNTAX_META[rawKind] || WONDER_SYNTAX_META.creature;
  if (!isFound) {
    return {
      kind: rawKind,
      sigil: '?',
      container: meta.container,
      lean: 'hint',
      spw: `?${rawKind}${meta.container[0]} … ${meta.container[1]}`,
      notes: [
        { voice: 'musicBox', deg: 0, octave: 12, at: 0, dur: 0.28, vol: 0.022, side: -0.1 },
        { voice: 'musicBox', deg: 3, octave: 12, at: 0.09, dur: 0.42, vol: 0.024, side: 0.1 }
      ]
    };
  }
  const movLift = mov === 'turnaround' ? 2 : mov === 'bridge' ? 1 : 0;
  const stepGap = 0.04;
  /** @type {StoryNote[]} */
  const notes = meta.shape.map((degIdx, k) => ({
    voice: meta.voice,
    deg: degIdx + 3 + (k === meta.shape.length - 1 ? movLift : 0),
    octave: 0,
    at: k * stepGap,
    dur: k === meta.shape.length - 1 ? 0.68 : 0.34,
    vol: 0.036,
    side: (k - 1.5) * 0.12
  }));
  if (meta.container === '{}') {
    notes.unshift({ voice: 'marimba', bass: 12, at: 0, dur: 0.3, vol: 0.024, side: 0 });
  }
  return {
    kind: rawKind,
    sigil: meta.sigil,
    container: meta.container,
    lean: meta.lean,
    spw: customSpw || `${meta.sigil}${id}${meta.container[0]} #${rawKind} ${meta.container[1]}`,
    notes
  };
}

/**
 * Pure musical plan for audio easter eggs: pi, golden spiral, sliver tin Shepard tone, egg warmth,
 * boof_perk, and genie_wish.
 * @param {string} [kind]
 * @param {{ combo?: number, inTime?: boolean, chapter?: number }} [_opts]
 * @returns {{ kind: string, role: string, lean: string, notes: StoryNote[] }}
 */
export function easterEggPlan(kind = 'pi', _opts = {}) {
  const PI_DIGITS = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3];
  switch (kind) {
    case 'pi': {
      const notes = PI_DIGITS.map((d, i) => {
        const deg = d % 5;
        const octave = d >= 5 ? 12 : 0;
        const swing = i % 2 === 1 ? 0.024 : 0;
        return {
          voice: i % 2 === 0 ? 'musicBox' : 'celesta',
          deg,
          octave: octave + 12,
          at: i * 0.09 + swing,
          dur: 0.14,
          vol: 0.022,
          side: Number((((i % 4) - 1.5) * 0.12).toFixed(2))
        };
      });
      return { kind: 'pi', role: 'easter_egg', lean: 'poised_69', notes };
    }
    case 'golden': {
      const phi = 0.61803398875;
      const notes = Array.from({ length: 8 }, (_, i) => {
        const pos = (i * phi) % 1;
        const deg = Math.floor(pos * 5);
        const pan = (pos - 0.5) * 1.5;
        return {
          voice: i % 3 === 0 ? 'celesta' : 'vibes',
          deg,
          octave: 12 + (pos > 0.5 ? 7 : 0),
          at: i * 0.085,
          dur: 0.22,
          vol: 0.024,
          side: Number(pan.toFixed(2))
        };
      });
      return { kind: 'golden', role: 'easter_egg', lean: 'lydian_court', notes };
    }
    case 'shepard': {
      const partials = [-12, 0, 12, 24, 36, 48];
      const bell = [0.15, 0.45, 0.9, 0.85, 0.4, 0.1];
      const notes = partials.map((semi, i) => ({
        voice: 'vibes',
        deg: 0,
        octave: 12,
        semi,
        at: i * 0.02,
        dur: 0.65,
        vol: Number((0.025 * bell[i]).toFixed(4)),
        side: (i % 2 === 0 ? -1 : 1) * 0.1
      }));
      return { kind: 'shepard', role: 'easter_egg', lean: 'open_quartal', notes };
    }
    case 'egg_warmth':
      return {
        kind: 'egg_warmth', role: 'easter_egg', lean: 'lydian_court',
        notes: [
          { voice: 'marimba', deg: 0, octave: 0, at: 0, dur: 0.45, vol: 0.032, side: -0.15 },
          { voice: 'vibes', deg: 2, octave: 12, at: 0.06, dur: 0.52, vol: 0.026, side: 0.15 },
          { voice: 'celesta', deg: 4, octave: 12, at: 0.12, dur: 0.58, vol: 0.024, side: 0 },
          { voice: 'musicBox', deg: 6, octave: 24, at: 0.18, dur: 0.62, vol: 0.02, side: 0.18 }
        ]
      };
    case 'boof_perk':
      return {
        kind: 'boof_perk', role: 'easter_egg', lean: 'poised_69',
        notes: [
          { voice: 'marimba', deg: 0, octave: 12, at: 0, dur: 0.18, vol: 0.03, side: -0.1 },
          { voice: 'marimba', deg: 3, octave: 12, at: 0.08, dur: 0.22, vol: 0.032, side: 0 },
          { voice: 'marimba', deg: 2, octave: 12, at: 0.16, dur: 0.26, vol: 0.03, side: 0.1 },
          { voice: 'celesta', deg: 4, octave: 24, at: 0.26, dur: 0.35, vol: 0.022, side: 0.2 }
        ]
      };
    case 'genie_wish':
      return {
        kind: 'genie_wish', role: 'easter_egg', lean: 'lydian_court',
        notes: [
          { voice: 'vibes', deg: 0, octave: 12, at: 0, dur: 0.38, vol: 0.026, side: -0.2 },
          { voice: 'vibes', deg: 4, octave: 12, at: 0.09, dur: 0.42, vol: 0.024, side: -0.05 },
          { voice: 'celesta', deg: 1, octave: 24, at: 0.18, dur: 0.48, vol: 0.022, side: 0.1 },
          { voice: 'celesta', deg: 5, octave: 24, at: 0.28, dur: 0.55, vol: 0.02, side: 0.25 }
        ]
      };
    default:
      return {
        kind: 'pi', role: 'easter_egg', lean: 'poised_69',
        notes: [{ voice: 'celesta', deg: 3, octave: 12, at: 0, dur: 0.2, vol: 0.025 }]
      };
  }
}

/** @type {Map<string, { lean: string, notes: StoryNote[] }>} */
const customFlourishes = new Map();

/**
 * Register a custom thematic flourish for a new character or Book Two guest.
 * @param {string} who
 * @param {{ lean?: string, notes: StoryNote[] }} spec
 */
export function registerThemeFlourish(who, spec) {
  const key = String(who || '').trim().toLowerCase();
  if (!key || !Array.isArray(spec?.notes) || !spec.notes.length) return false;
  customFlourishes.set(key, { lean: String(spec.lean || 'poised_69'), notes: spec.notes.map((n) => ({ ...n })) });
  return true;
}

/**
 * Thematic flourish for a character during gameplay (combos, high vaults, milestones).
 * @param {string} [who]
 * @param {string} [event]
 * @returns {{ who: string, event: string, lean: string, notes: StoryNote[] }}
 */
export function themeFlourishPlan(who = 'boof', event = 'trick') {
  const norm = String(who || 'figure').toLowerCase();
  const custom = customFlourishes.get(norm);
  if (custom) return { who: norm, event, lean: custom.lean, notes: custom.notes.map((n) => ({ ...n })) };
  switch (norm) {
    case 'boof':
      return {
        who: 'boof', event, lean: 'poised_69',
        notes: [
          { voice: 'marimba', deg: 0, octave: 12, at: 0, dur: 0.15, vol: 0.028, side: -0.1 },
          { voice: 'marimba', deg: 3, octave: 12, at: 0.07, dur: 0.18, vol: 0.03, side: 0 },
          { voice: 'kalimba', deg: 4, octave: 12, at: 0.14, dur: 0.24, vol: 0.024, side: 0.15 }
        ]
      };
    case 'boon':
    case 'boonwap':
      return {
        who: 'boon', event, lean: 'lydian_court',
        notes: [
          { voice: 'honk', deg: 0, octave: 12, at: 0, dur: 0.12, vol: 0.032, side: -0.1 },
          { voice: 'honk', deg: 2, octave: 12, at: 0.06, dur: 0.14, vol: 0.034, side: 0 },
          { voice: 'celesta', deg: 4, octave: 24, at: 0.12, dur: 0.28, vol: 0.025, side: 0.18 }
        ]
      };
    case 'bane':
    case 'banewap':
      return {
        who: 'bane', event, lean: 'bebop_bite',
        notes: [
          { voice: 'honk', deg: 4, octave: 12, at: 0, dur: 0.12, vol: 0.03, side: 0.1 },
          { voice: 'honk', deg: 2, octave: 12, at: 0.06, dur: 0.14, vol: 0.032, side: 0 },
          { voice: 'tock', bass: 1, at: 0.12, dur: 0.08, vol: 0.036, side: -0.15 }
        ]
      };
    case 'bonewap':
      return {
        who: 'bonewap', event, lean: 'open_quartal',
        notes: [
          { voice: 'marimba', deg: 3, octave: 0, at: 0, dur: 0.2, vol: 0.035, side: -0.12 },
          { voice: 'marimba', deg: 0, octave: 12, at: 0.08, dur: 0.24, vol: 0.035, side: 0.12 }
        ]
      };
    case 'genie':
      return {
        who: 'genie', event, lean: 'lydian_court',
        notes: [
          { voice: 'vibes', deg: 0, octave: 12, at: 0, dur: 0.32, vol: 0.025, side: -0.15 },
          { voice: 'celesta', deg: 4, octave: 24, at: 0.09, dur: 0.38, vol: 0.022, side: 0.15 }
        ]
      };
    case 'porter':
      return {
        who: 'porter', event, lean: 'backdoor_cadence',
        notes: [
          { voice: 'tock', at: 0, dur: 0.05, vol: 0.035 },
          { voice: 'marimba', deg: 2, octave: 12, at: 0.07, dur: 0.18, vol: 0.028 },
          { voice: 'tock', at: 0.15, dur: 0.05, vol: 0.035 }
        ]
      };
    case 'clerk':
      return {
        who: 'clerk', event, lean: 'bebop_bite',
        notes: [
          { voice: 'tock', at: 0, dur: 0.04, vol: 0.032 },
          { voice: 'tock', at: 0.06, dur: 0.04, vol: 0.034 },
          { voice: 'marimba', deg: 4, octave: 12, at: 0.13, dur: 0.22, vol: 0.03, side: 0.12 }
        ]
      };
    case 'ants':
      return {
        who: 'ants', event, lean: 'open_quartal',
        notes: [
          { voice: 'marimba', deg: 0, octave: 12, at: 0, dur: 0.14, vol: 0.025, side: -0.15 },
          { voice: 'marimba', deg: 2, octave: 12, at: 0.05, dur: 0.16, vol: 0.025, side: 0 },
          { voice: 'marimba', deg: 4, octave: 12, at: 0.1, dur: 0.2, vol: 0.025, side: 0.15 }
        ]
      };
    case 'washer':
      return {
        who: 'washer', event, lean: 'open_quartal',
        notes: [
          { voice: 'vibes', deg: 0, octave: 12, at: 0, dur: 0.2, vol: 0.026, side: -0.14 },
          { voice: 'celesta', deg: 2, octave: 12, at: 0.075, dur: 0.22, vol: 0.022, side: 0.04 },
          { voice: 'vibes', deg: 3, octave: 12, at: 0.15, dur: 0.3, vol: 0.026, side: 0.16 }
        ]
      };
    case 'crier':
      return {
        who: 'crier', event, lean: 'lydian_court',
        notes: [
          { voice: 'celesta', deg: 0, octave: 12, at: 0, dur: 0.18, vol: 0.026, side: -0.12 },
          { voice: 'celesta', deg: 4, octave: 12, at: 0.08, dur: 0.24, vol: 0.026, side: 0.12 },
          { voice: 'vibes', deg: 2, octave: 12, at: 0.16, dur: 0.26, vol: 0.022, side: 0 }
        ]
      };
    case 'glazier':
      return {
        who: 'glazier', event, lean: 'lydian_court',
        notes: [
          { voice: 'celesta', deg: 0, octave: 24, at: 0, dur: 0.26, vol: 0.022, side: -0.16 },
          { voice: 'celesta', deg: 3, octave: 24, at: 0.07, dur: 0.28, vol: 0.022, side: 0 },
          { voice: 'musicBox', deg: 4, octave: 24, at: 0.14, dur: 0.36, vol: 0.02, side: 0.16 }
        ]
      };
    case 'lockkeeper':
      return {
        who: 'lockkeeper', event, lean: 'backdoor_cadence',
        notes: [
          { voice: 'kalimba', deg: 0, octave: 12, at: 0, dur: 0.16, vol: 0.026, side: -0.15 },
          { voice: 'kalimba', deg: 2, octave: 12, at: 0.09, dur: 0.16, vol: 0.026, side: 0.15 },
          { voice: 'marimba', deg: 3, octave: 0, at: 0.18, dur: 0.28, vol: 0.028, side: 0 }
        ]
      };
    case 'clem':
      return {
        who: 'clem', event, lean: 'poised_69',
        notes: [
          { voice: 'vibes', deg: 0, octave: 12, at: 0, dur: 0.22, vol: 0.026, side: -0.12 },
          { voice: 'vibes', deg: 2, octave: 12, at: 0.08, dur: 0.22, vol: 0.024, side: 0.06 },
          { voice: 'vibes', deg: 4, octave: 12, at: 0.16, dur: 0.28, vol: 0.026, side: 0.14 },
          { voice: 'celesta', deg: 1, octave: 24, at: 0.25, dur: 0.24, vol: 0.018, side: 0.2 }
        ]
      };
    case 'baker':
      return {
        who: 'baker', event, lean: 'open_quartal',
        notes: [
          { voice: 'marimba', deg: 0, octave: 0, at: 0, dur: 0.24, vol: 0.032, side: -0.1 },
          { voice: 'marimba', deg: 1, octave: 12, at: 0.08, dur: 0.2, vol: 0.026, side: 0.05 },
          { voice: 'vibes', deg: 3, octave: 12, at: 0.16, dur: 0.3, vol: 0.026, side: 0.15 }
        ]
      };
    default:
      return {
        who: 'figure', event, lean: 'poised_69',
        notes: [
          { voice: 'kalimba', deg: 2, octave: 12, at: 0, dur: 0.18, vol: 0.024 },
          { voice: 'celesta', deg: 4, octave: 12, at: 0.08, dur: 0.22, vol: 0.022 }
        ]
      };
  }
}

/**
 * Character-arc harmonic development planner: evolves a character's thematic flourish
 * according to where the reader/player stands in the 26-chapter story.
 *   - Mr. BaneWAP re-sweetens after Chapter 12 (bitter inversion softens into warm orchard cadence in ch20/26)
 *   - Mr. BoonWAP gains grounded stoneware bass weight in Chapter 26 when he carries trays himself
 *   - The washer-up rises from cool scullery fourths (ch16) into warm Great Table honour (ch26)
 *   - Boof widens from curious Book One nose-steps into a steady Book Two horizon fifth (ch14+)
 *   - The figure shifts cleanly by one crisp interval after relighting the ant torch in Chapter 14
 *
 * @param {string} [who]
 * @param {number} [chapter]
 * @param {{ event?: string }} [opts]
 * @returns {{ who: string, chapter: number, phase: string, event: string, lean: string, notes: StoryNote[] }}
 */
export function characterArcPlan(who = 'boof', chapter = 1, { event = 'trick' } = {}) {
  const n = clamp(Math.round(Number(chapter) || 1), 1, 26);
  const base = themeFlourishPlan(who, event);
  const norm = base.who;
  let phase = n <= 13 ? 'book_one' : 'book_two';
  let lean = base.lean;
  let notes = base.notes.map((note) => ({ ...note }));

  if (norm === 'bane') {
    if (n >= 20) {
      phase = 'orchard_jam';
      lean = 'poised_69';
      notes = composePhraseVariation(notes, 'retrograde').map((note) => (
        note.voice === 'tock' ? { ...note, voice: 'vibes', deg: 4, octave: 12, dur: 0.3, vol: 0.024 } : note
      ));
    } else if (n >= 12) {
      phase = 'resweetened';
      lean = 'backdoor_cadence';
      notes = composePhraseVariation(notes, 'augment');
    } else {
      phase = 'scheming';
    }
  } else if (norm === 'boon') {
    if (n >= 26) {
      phase = 'carrying_plates';
      lean = 'open_quartal';
      notes = [{ voice: 'marimba', bass: 0, at: 0, dur: 0.34, vol: 0.03, side: 0 }, ...notes];
    } else if (n >= 16) {
      phase = 'second_place';
      notes = composePhraseVariation(notes, 'echo', { delay: 0.14, decay: 0.5 });
    }
  } else if (norm === 'washer') {
    if (n >= 26) {
      phase = 'place_of_honour';
      lean = 'lydian_court';
      notes = [...composePhraseVariation(notes, 'transpose', { steps: 2 }), { voice: 'celesta', deg: 5, octave: 24, at: 0.24, dur: 0.42, vol: 0.022, side: 0.18 }];
    } else {
      phase = 'behind_the_curtain';
    }
  } else if (norm === 'boof' && n >= 14) {
    phase = 'keeps_mornings';
    notes = [...notes, { voice: 'marimba', deg: 4, octave: 12, at: 0.22, dur: 0.26, vol: 0.022, side: 0.18 }];
  } else if (norm === 'figure' && n >= 14) {
    phase = 'torch_arm';
    notes = composePhraseVariation(notes, 'diminish');
  }

  return { who: norm, chapter: n, phase, event, lean, notes };
}

/**
 * Creative compositional combinator: derive a musical variation from any pure note array
 * (`prime | retrograde | invert | augment | diminish | transpose | echo`).
 * @param {readonly StoryNote[]} notes
 * @param {'prime' | 'retrograde' | 'invert' | 'augment' | 'diminish' | 'transpose' | 'echo'} form
 * @param {{ steps?: number, delay?: number, decay?: number }} [opts]
 * @returns {StoryNote[]}
 */
export function composePhraseVariation(notes, form = 'prime', { steps = 2, delay = 0.16, decay = 0.55 } = {}) {
  if (!Array.isArray(notes) || !notes.length) return [];
  const list = notes.map((n) => ({ ...n }));
  if (form === 'prime') return list;
  if (form === 'retrograde') {
    const times = list.map((n) => n.at);
    return [...list].reverse().map((n, i) => ({ ...n, at: times[i] }));
  }
  if (form === 'invert') {
    const axis = list.find((n) => n.deg != null)?.deg ?? 0;
    return list.map((n) => (n.deg == null ? n : { ...n, deg: 2 * axis - n.deg }));
  }
  if (form === 'augment') return list.map((n) => ({ ...n, at: Number((n.at * 1.5).toFixed(4)), dur: Number((n.dur * 1.35).toFixed(4)) }));
  if (form === 'diminish') return list.map((n) => ({ ...n, at: Number((n.at * 0.68).toFixed(4)), dur: Number(Math.max(0.05, n.dur * 0.72).toFixed(4)) }));
  if (form === 'transpose') return list.map((n) => (n.deg == null ? n : { ...n, deg: n.deg + steps }));
  if (form === 'echo') {
    const tail = list.map((n) => ({
      ...n,
      at: Number((n.at + delay).toFixed(4)),
      vol: Number((n.vol * clamp(decay, 0.15, 0.85)).toFixed(4)),
      side: Number((-(n.side || 0.12)).toFixed(2))
    }));
    return [...list, ...tail].sort((a, b) => a.at - b.at);
  }
  return list;
}

/** @type {Readonly<Record<string, Readonly<{ timbre: string, detuneCents: number, style: string, reverbBias: number }>>>} */
const BINDING_THEMES = Object.freeze({
  rag: Object.freeze({ timbre: 'marimba', detuneCents: 0, style: 'poised_69', reverbBias: 0 }),
  paper: Object.freeze({ timbre: 'marimba', detuneCents: 0, style: 'poised_69', reverbBias: 0 }),
  glass: Object.freeze({ timbre: 'celesta', detuneCents: 4, style: 'lydian_court', reverbBias: 0.14 }),
  salt: Object.freeze({ timbre: 'kalimba', detuneCents: -2, style: 'open_quartal', reverbBias: -0.1 }),
  ember: Object.freeze({ timbre: 'marimba', detuneCents: -5, style: 'backdoor_cadence', reverbBias: 0.06 }),
  slate: Object.freeze({ timbre: 'vibes', detuneCents: 0, style: 'open_quartal', reverbBias: -0.04 }),
  starfield: Object.freeze({ timbre: 'vibes', detuneCents: -3, style: 'gravy_hallway', reverbBias: 0.16 }),
  night: Object.freeze({ timbre: 'vibes', detuneCents: -3, style: 'gravy_hallway', reverbBias: 0.16 })
});

/**
 * Temporal & theming music plan: combines time-of-day (`dawn | day | dusk | night`) and active book
 * binding (`rag | glass | salt | ember | slate | starfield`) into bounded acoustic & swing parameters.
 * @param {{ hour?: number, theme?: string, elapsed?: number }} [opts]
 * @returns {{ period: 'dawn' | 'day' | 'dusk' | 'night', theme: string, brightness: number, swingBoost: number, tempoScale: number, reverbScale: number, detuneCents: number, style: string, timbre: string }}
 */
export function temporalThemePlan({ hour = 12, theme = 'rag', elapsed = 0 } = {}) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  /** @type {'dawn' | 'day' | 'dusk' | 'night'} */
  const period = h >= 5 && h < 9 ? 'dawn' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'dusk' : 'night';
  const temporal = {
    dawn: { brightness: 0.16, swingBoost: 0.0, tempoScale: 0.96, reverbScale: 1.15 },
    day: { brightness: 0.0, swingBoost: 0.0, tempoScale: 1.0, reverbScale: 0.95 },
    dusk: { brightness: -0.08, swingBoost: 0.04, tempoScale: 0.98, reverbScale: 1.12 },
    night: { brightness: -0.18, swingBoost: 0.07, tempoScale: 0.94, reverbScale: 1.25 }
  }[period];
  const key = String(theme || 'rag').toLowerCase();
  const skin = BINDING_THEMES[key] || BINDING_THEMES.rag;
  // Longer carries gently loosen the swing pocket by up to +0.03 without speeding out of bounds.
  const carryLoosen = clamp((Number(elapsed) || 0) / 240, 0, 1) * 0.03;
  return {
    period,
    theme: key in BINDING_THEMES ? key : 'rag',
    brightness: Number(clamp(temporal.brightness, -0.3, 0.3).toFixed(3)),
    swingBoost: Number(clamp(temporal.swingBoost + carryLoosen, 0, 0.1).toFixed(3)),
    tempoScale: Number(clamp(temporal.tempoScale, 0.9, 1.08).toFixed(3)),
    reverbScale: Number(clamp(temporal.reverbScale + skin.reverbBias, 0.75, 1.45).toFixed(3)),
    detuneCents: skin.detuneCents,
    style: period === 'night' && (key === 'starfield' || key === 'night') ? 'gravy_hallway' : skin.style,
    timbre: skin.timbre
  };
}

/** @type {Readonly<Record<string, Readonly<{ moral: string, base: readonly number[], style: string }>>>} */
const INTRO_TROPE_MORALS = Object.freeze({
  wap: Object.freeze({ moral: 'Sharing a pie does not shrink it, though someone still dries the plates.', base: [0, 2, 4], style: 'upper_structure' }),
  'never-smaller': Object.freeze({ moral: 'Zero-cost bounty still leaves honest work behind the curtain.', base: [0, 4, 2, 5], style: 'lydian_court' }),
  'silent-protest': Object.freeze({ moral: 'Courtesy protects rest until an invisible wall blocks supper.', base: [3, 2, 0], style: 'altered_dominant' }),
  'off-switch': Object.freeze({ moral: 'Every loud scheme carries the quiet clause that undoes it.', base: [4, 1, 0], style: 'bebop_bite' }),
  'beyond-the-frame': Object.freeze({ moral: 'Count the stoneware stack as well as the applause.', base: [0, 3, 5], style: 'open_quartal' }),
  'forgiving-glass': Object.freeze({ moral: 'Light passes cleanest where nobody chalked a price.', base: [2, 4, 6], style: 'lydian_court' }),
  'slow-gift': Object.freeze({ moral: 'Alternating turns carries more water than hurrying both gates.', base: [0, 2, 3, 2], style: 'poised_69' }),
  'plain-lines': Object.freeze({ moral: 'A simple mark at ninety degrees exposes what speeches hide.', base: [0, 5, 0], style: 'open_quartal' }),
  'warm-question': Object.freeze({ moral: 'Leave one furrow open for what arrives without a receipt.', base: [0, 2, 4, 7], style: 'gravy_hallway' })
});

/**
 * Musicality & rhythmic challenge plan across introductory tropes/morals and their 5 reveal stages.
 * Early stages (`seed`/`hint`) offer open intervals and generous beat windows; deeper stages
 * (`turned`/`paid`) tighten the rhythmic pocket and introduce swung syncopation & phrase variations.
 * @param {string} tropeId
 * @param {'seed' | 'hint' | 'named' | 'turned' | 'paid'} [stage]
 * @returns {{ trope: string, stage: string, moral: string, style: string, beatWindowMs: number, syncopation: number, paceScale: number, notes: StoryNote[] }}
 */
export function tropeChallengePlan(tropeId, stage = 'seed') {
  const id = String(tropeId || 'wap').trim().toLowerCase();
  const spec = INTRO_TROPE_MORALS[id] || INTRO_TROPE_MORALS.wap;
  const stages = ['seed', 'hint', 'named', 'turned', 'paid'];
  const idx = Math.max(0, stages.indexOf(stage));
  const st = stages[idx];
  /** @type {StoryNote[]} */
  const seedNotes = spec.base.map((deg, i) => ({
    voice: idx >= 3 ? 'vibes' : 'kalimba',
    deg,
    octave: 12,
    at: Number((i * 0.11).toFixed(3)),
    dur: 0.24,
    vol: Number((0.02 + idx * 0.002).toFixed(4)),
    side: Number((((i % 2 === 0 ? -1 : 1) * 0.16)).toFixed(2))
  }));
  const notes = st === 'seed' ? seedNotes
    : st === 'hint' ? composePhraseVariation(seedNotes, 'augment')
      : st === 'named' ? composePhraseVariation(seedNotes, 'echo', { delay: 0.14, decay: 0.5 })
        : st === 'turned' ? composePhraseVariation(seedNotes, 'invert')
          : composePhraseVariation(seedNotes, 'transpose', { steps: 2 });
  return {
    trope: id,
    stage: st,
    moral: spec.moral,
    style: st === 'paid' ? 'gravy_hallway' : spec.style,
    beatWindowMs: Math.max(55, 115 - idx * 14),
    syncopation: Number(clamp(idx * 0.18, 0, 0.72).toFixed(2)),
    paceScale: Number(clamp(0.92 + idx * 0.05, 0.92, 1.12).toFixed(2)),
    notes
  };
}

const PI_DIGITS = Object.freeze([3, 1, 4, 1, 5, 9]);
const PI_STRINGS = Object.freeze(['3', '3.1', '3.14', '3.141', '3.1415', '3.14159']);

/**
 * Digit-by-digit 1pi approximation plan (3 ~> 3.1 ~> 3.14 ~> 3.1415...):
 * because pi never closes evenly, each digit adds a note and widens the Gravy Davis hallway swing.
 * @param {number} [step] 0..5
 * @returns {{ approx: string, digits: number, remainder: number, swingBoost: number, style: string, notes: StoryNote[] }}
 */
export function piApproximationPlan(step = 2) {
  const idx = clamp(Math.floor(Number(step) || 0), 0, PI_STRINGS.length - 1);
  const approx = PI_STRINGS[idx];
  const remainder = Number(Math.abs(Math.PI - Number(approx)).toFixed(6));
  const notes = PI_DIGITS.slice(0, idx + 1).map((d, i) => ({
    voice: i === idx ? 'celesta' : 'vibes',
    deg: d % 7,
    octave: d >= 7 ? 24 : 12,
    at: Number((i * 0.1).toFixed(3)),
    dur: i === idx ? 0.36 : 0.2,
    vol: 0.022,
    side: Number((((i % 2 === 0 ? -1 : 1) * 0.18)).toFixed(2))
  }));
  return {
    approx,
    digits: idx + 1,
    remainder,
    swingBoost: Number(clamp(0.015 * (idx + 1), 0, 0.09).toFixed(3)),
    style: 'gravy_hallway',
    notes
  };
}

/**
 * Character-chapter counterpoint plan: answers a character's entrance with a soft,
 * chapter-coloured harmonic reply (folk fourths/fifths in Book One, 6/9 warmth in Book Two).
 * Note offsets are in sixteenth notes; durations are in seconds.
 * @param {string} who
 * @param {number} [chapter]
 * @param {{ motif?: readonly number[] | null, settled?: boolean }} [opts]
 * @returns {{ who: string, chapter: number, book: 1 | 2, notes: StoryNote[] }}
 */
export function characterCounterpointPlan(who, chapter = 1, { motif = [0, 4, 7], settled = false } = {}) {
  const ch = clamp(Math.round(Number(chapter) || 1), 1, 26);
  const book = ch > 13 ? 2 : 1;
  const anchor = Array.isArray(motif) && Number.isFinite(motif[0]) ? clamp(motif[0], -24, 24) : 0;
  const replyVoice = book === 2 ? 'vibes' : (who === 'boof' || who === 'baker' ? 'marimba' : 'celesta');
  const intervals = book === 2 ? (settled ? [7, 9, 14] : [5, 9, 12]) : (settled ? [7, 12] : [5, 7]);
  /** @type {StoryNote[]} */
  const notes = intervals.map((semi, i) => ({
    voice: replyVoice,
    semi: anchor + semi,
    at: 1 + i,
    dur: i === intervals.length - 1 ? 0.42 : 0.24,
    vol: Number((0.018 - i * 0.002).toFixed(4)),
    side: Number((((i % 2 === 0 ? -1 : 1) * 0.16)).toFixed(2))
  }));
  return { who: String(who || 'boof'), chapter: ch, book, notes };
}

/**
 * Two-voice chamber incipit plan for chapter openings: pairs the chapter's motif
 * (voiced in its LEVEL_CELLS leadVoice) with a grounded bass pedal and a final harmonic bloom note.
 * Note offsets are in sixteenth notes; durations are in seconds.
 * @param {number} [chapter]
 * @param {readonly number[]} [motif]
 * @param {{ jazz?: boolean, minor?: boolean, open?: boolean }} [opts]
 * @returns {{ chapter: number, bassSemi: number, bloomSemi: number, leadVoice: string, cell: string, notes: StoryNote[] }}
 */
export function chapterIncipitPlan(chapter = 1, motif = [0, 4, 7], { jazz = false, minor = false, open = false } = {}) {
  const ch = clamp(Math.round(Number(chapter) || 1), 1, 26);
  const cell = LEVEL_CELLS[ch] || null;
  const leadVoice = cell?.leadVoice || 'musicBox';
  const melodyVoice = leadVoice === 'honk' ? 'vibes' : leadVoice;
  const clean = Array.isArray(motif) ? motif.filter(Number.isFinite).slice(0, 16).map((semi) => clamp(semi, -24, 24)) : [];
  const src = clean.length ? clean : [0, 4, 7];
  const bassSemi = -12;
  const bloomSemi = jazz ? 14 : minor ? 15 : open ? 17 : 19;
  const octaveLift = melodyVoice === 'marimba' ? 0 : 12;
  /** @type {StoryNote[]} */
  const notes = [
    { voice: 'marimba', semi: bassSemi, at: 0, dur: 0.72, vol: 0.032, side: 0 },
    ...src.map((semi, i, all) => ({
      voice: melodyVoice,
      semi: Number(semi) + octaveLift,
      at: i * 2,
      dur: i === all.length - 1 ? 0.85 : 0.38,
      vol: 0.026,
      side: Number(((i - (all.length - 1) / 2) * 0.08).toFixed(2))
    })),
    {
      voice: jazz || ch > 13 ? 'vibes' : 'celesta',
      semi: bloomSemi,
      at: src.length * 2,
      dur: 0.9,
      vol: 0.02,
      side: 0.14
    }
  ];
  return { chapter: ch, bassSemi, bloomSemi, leadVoice: melodyVoice, cell: cell?.id || '', notes };
}

/**
 * Musical punctuation for joke/callback progression in the lanes (`setup` -> `turn` -> `payoff`).
 * Speaker-free and bounded so setup beats lift inquisitively, middle turns lean wryly, and
 * payoffs land with a warm boon chime or classic comedic bane button in the chapter's key.
 * @param {{ stage?: 'setup' | 'turn' | 'payoff' | string, step?: number, count?: number, sign?: 'boon' | 'bane' | string }} [opts]
 * @returns {{ stage: 'setup' | 'turn' | 'payoff', sign: 'boon' | 'bane', lean: string, notes: StoryNote[] }}
 */
export function callbackCuePlan({ stage = 'setup', step = 1, count = 3, sign = 'bane' } = {}) {
  const cleanSign = sign === 'boon' ? 'boon' : 'bane';
  const cleanStage = stage === 'payoff' || step >= count
    ? 'payoff'
    : stage === 'turn' || (step > 1 && step < count)
      ? 'turn'
      : 'setup';
  if (cleanStage === 'setup') {
    return {
      stage: 'setup',
      sign: cleanSign,
      lean: 'hint',
      notes: [
        { voice: 'kalimba', deg: 0, octave: 12, at: 0, dur: 0.16, vol: 0.022, side: -0.1 },
        { voice: 'kalimba', deg: 3, octave: 12, at: 0.075, dur: 0.24, vol: 0.024, side: 0.1 }
      ]
    };
  }
  if (cleanStage === 'turn') {
    return {
      stage: 'turn',
      sign: cleanSign,
      lean: 'enclosure',
      notes: [
        { voice: 'vibes', deg: 2, octave: 12, at: 0, dur: 0.14, vol: 0.022, side: -0.12 },
        { voice: 'kalimba', deg: 3, octave: 12, semi: 1, at: 0.065, dur: 0.12, vol: 0.02, side: 0 },
        { voice: 'vibes', deg: 4, octave: 12, at: 0.13, dur: 0.26, vol: 0.024, side: 0.12 }
      ]
    };
  }
  if (cleanSign === 'boon') {
    return {
      stage: 'payoff',
      sign: 'boon',
      lean: 'lydian_court',
      notes: [
        { voice: 'marimba', bass: 0, at: 0, dur: 0.28, vol: 0.03 },
        { voice: 'vibes', deg: 2, octave: 12, at: 0.04, dur: 0.24, vol: 0.024, side: -0.14 },
        { voice: 'celesta', deg: 4, octave: 12, at: 0.1, dur: 0.3, vol: 0.026, side: 0.06 },
        { voice: 'celesta', deg: 5, octave: 24, at: 0.17, dur: 0.44, vol: 0.024, side: 0.16 }
      ]
    };
  }
  return {
    stage: 'payoff',
    sign: 'bane',
    lean: 'bebop_bite',
    notes: [
      { voice: 'tock', at: 0, dur: 0.045, vol: 0.03 },
      { voice: 'tock', at: 0.07, dur: 0.045, vol: 0.032 },
      { voice: 'vibes', deg: 3, octave: 12, at: 0.14, dur: 0.16, vol: 0.024, side: -0.12 },
      { voice: 'marimba', deg: 0, octave: 0, at: 0.22, dur: 0.32, vol: 0.03, side: 0.12 }
    ]
  };
}

/**
 * Musical grammar for gameplay responses (distinct intervals in the chapter's key so a
 * listener can tell what happened without looking):
 *   catch      -> rises a whole step (+2)
 *   knock      -> falls a tritone (-6)
 *   satisfied  -> resolves to root (0)
 *   just_right -> climbs major triad and lands an octave up (0, 4, 7, 12)
 *   way_hit    -> steps up a fifth (0, 7)
 *   way_miss   -> soft muted step back (2, 0)
 * @param {'catch' | 'knock' | 'satisfied' | 'just_right' | 'way_hit' | 'way_miss' | string} eventKind
 * @returns {{ event: string, intervals: number[], notes: StoryNote[] }}
 */
export function responseGrammarPlan(eventKind) {
  switch (eventKind) {
    case 'catch':
      return {
        event: 'catch',
        intervals: [0, 2],
        notes: [
          { voice: 'kalimba', semi: 12, at: 0, dur: 0.14, vol: 0.024 },
          { voice: 'kalimba', semi: 14, at: 0.06, dur: 0.2, vol: 0.026 }
        ]
      };
    case 'knock':
      return {
        event: 'knock',
        intervals: [0, -6],
        notes: [
          { voice: 'marimba', semi: 0, at: 0, dur: 0.14, vol: 0.03 },
          { voice: 'marimba', semi: -6, at: 0.055, dur: 0.24, vol: 0.028 }
        ]
      };
    case 'satisfied':
      return {
        event: 'satisfied',
        intervals: [7, 0],
        notes: [
          { voice: 'vibes', semi: 19, at: 0, dur: 0.18, vol: 0.024 },
          { voice: 'vibes', semi: 12, at: 0.08, dur: 0.32, vol: 0.028 }
        ]
      };
    case 'just_right':
      return {
        event: 'just_right',
        intervals: [0, 4, 7, 12],
        notes: [
          { voice: 'celesta', semi: 12, at: 0, dur: 0.16, vol: 0.022, side: -0.14 },
          { voice: 'celesta', semi: 16, at: 0.055, dur: 0.18, vol: 0.024, side: -0.05 },
          { voice: 'vibes', semi: 19, at: 0.11, dur: 0.22, vol: 0.026, side: 0.05 },
          { voice: 'celesta', semi: 24, at: 0.165, dur: 0.38, vol: 0.028, side: 0.14 }
        ]
      };
    case 'way_hit':
      return {
        event: 'way_hit',
        intervals: [0, 7],
        notes: [
          { voice: 'kalimba', semi: 12, at: 0, dur: 0.14, vol: 0.022 },
          { voice: 'celesta', semi: 19, at: 0.06, dur: 0.26, vol: 0.024 }
        ]
      };
    default:
      return {
        event: String(eventKind || 'way_miss'),
        intervals: [2, 0],
        notes: [
          { voice: 'kalimba', semi: 14, at: 0, dur: 0.12, vol: 0.016 },
          { voice: 'kalimba', semi: 12, at: 0.06, dur: 0.16, vol: 0.014 }
        ]
      };
  }
}

/**
 * Companion & lane-ecology acoustic consequences (pure plan):
 *   fool         -> echoes a missed catch one beat late in the chapter's key
 *   genie        -> coin-chime whose pitch scales with the price
 *   bonewap      -> steady wooden beam knock on the downbeat
 *   washer       -> silent steadying; thins the pad for a bar (notes: [])
 *   boof         -> soft off-beat sniff cue toward a wonder
 *   cricket_hush -> dynamic drop when a dare is abandoned
 *   bees_swing   -> lifts swing feel when the carrier is in the pocket
 *   honk_cross   -> propagates across lanes, panned opposite the carrier
 * @param {string} who
 * @param {{ price?: number, pan?: number }} [opts]
 */
export function companionAcousticPlan(who, { price = 1, pan = 0 } = {}) {
  const cleanPan = clamp(Number(pan) || 0, -0.9, 0.9);
  const p = clamp(Math.round(Number(price) || 1), 1, 8);
  switch (who) {
    case 'fool':
      return {
        who: 'fool',
        delayBeats: 1,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: Number((-cleanPan * 0.6).toFixed(2)),
        notes: [
          { voice: 'celesta', semi: 14, at: 0, dur: 0.18, vol: 0.02 },
          { voice: 'celesta', semi: 12, at: 0.09, dur: 0.26, vol: 0.018 }
        ]
      };
    case 'genie':
      return {
        who: 'genie',
        delayBeats: 0,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: cleanPan,
        notes: [
          { voice: 'celesta', semi: 12 + p * 2, at: 0, dur: 0.14, vol: 0.022 },
          { voice: 'vibes', semi: 19 + Math.min(7, p), at: 0.06, dur: 0.28, vol: 0.02 }
        ]
      };
    case 'bonewap':
      return {
        who: 'bonewap',
        delayBeats: 0,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: 0,
        notes: [
          { voice: 'marimba', semi: -12, at: 0, dur: 0.16, vol: 0.026 },
          { voice: 'kalimba', semi: 0, at: 0.02, dur: 0.14, vol: 0.02 }
        ]
      };
    case 'washer':
      return {
        who: 'washer',
        delayBeats: 0,
        padThin: true,
        dynamicsMul: 0.72,
        swingBoost: 0,
        pan: 0,
        notes: /** @type {StoryNote[]} */ ([])
      };
    case 'boof':
      return {
        who: 'boof',
        delayBeats: 0.5,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: cleanPan,
        notes: [
          { voice: 'marimba', semi: 0, at: 0, dur: 0.12, vol: 0.022 },
          { voice: 'marimba', semi: 7, at: 0.07, dur: 0.18, vol: 0.02 }
        ]
      };
    case 'cricket_hush':
      return {
        who: 'cricket_hush',
        delayBeats: 0,
        padThin: true,
        dynamicsMul: 0.45,
        swingBoost: 0,
        pan: 0,
        notes: /** @type {StoryNote[]} */ ([])
      };
    case 'bees_swing':
      return {
        who: 'bees_swing',
        delayBeats: 0,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0.06,
        pan: Number((cleanPan * 0.5).toFixed(2)),
        notes: [
          { voice: 'vibes', semi: 16, at: 0, dur: 0.12, vol: 0.016 },
          { voice: 'vibes', semi: 19, at: 0.08, dur: 0.16, vol: 0.016 }
        ]
      };
    case 'honk_cross':
      return {
        who: 'honk_cross',
        delayBeats: 0,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: Number((-cleanPan).toFixed(2)),
        notes: [
          { voice: 'kalimba', semi: 14, at: 0, dur: 0.14, vol: 0.024, side: Number((-cleanPan).toFixed(2)) },
          { voice: 'vibes', semi: 12, at: 0.07, dur: 0.22, vol: 0.022, side: Number((-cleanPan).toFixed(2)) }
        ]
      };
    default:
      return {
        who: String(who || 'boof'),
        delayBeats: 0,
        padThin: false,
        dynamicsMul: 1,
        swingBoost: 0,
        pan: cleanPan,
        notes: /** @type {StoryNote[]} */ ([])
      };
  }
}

/**
 * Each carrier keeps time differently (pure rhythmic signature descriptor).
 * The figure in plain lines stays unvoiced and treats held rests as notes.
 * @param {string} carrierId
 */
export function carrierRhythmSignature(carrierId) {
  switch (carrierId) {
    case 'porter':
      return Object.freeze({ carrier: 'porter', idiom: 'downbeats', accentedSteps: Object.freeze([0, 8]), toleranceMul: 1.15, voiced: true, restsCount: false });
    case 'clerk':
      return Object.freeze({ carrier: 'clerk', idiom: 'sixteenths', accentedSteps: Object.freeze([0, 2, 4, 6, 8, 10, 12, 14]), toleranceMul: 0.85, voiced: true, restsCount: false });
    case 'genie':
      return Object.freeze({ carrier: 'genie', idiom: 'rubato', accentedSteps: Object.freeze([0, 6, 12]), toleranceMul: 1.35, voiced: true, restsCount: false });
    case 'clown':
      return Object.freeze({ carrier: 'clown', idiom: 'offbeat', accentedSteps: Object.freeze([2, 6, 10, 14]), toleranceMul: 1.1, voiced: true, restsCount: false });
    case 'washer':
      return Object.freeze({ carrier: 'washer', idiom: 'answer', accentedSteps: Object.freeze([4, 12]), toleranceMul: 1.1, voiced: true, restsCount: false });
    case 'figure':
    default:
      return Object.freeze({ carrier: 'figure', idiom: 'rests', accentedSteps: Object.freeze([0, 4, 8, 12]), toleranceMul: 1, voiced: false, restsCount: true });
  }
}

/**
 * The clerk taps up, the neighbour answers down. On delivery the other
 * instrument returns and the carrier finds a place for a third voice.
 * @param {string} who @param {string} stage @param {string} carrier
 * @param {number} step seconds per sixteenth
 * @returns {{notes: StoryNote[]}}
 */
export function rainCheckPlan(who, stage, carrier, step) {
  const clerk = who === 'clerk';
  const voice = clerk ? 'kalimba' : 'marimba';
  const unit = Number.isFinite(step) ? Math.max(0.075, Math.min(0.25, step)) : 0.15;
  const side = clerk ? -0.18 : 0.18;
  const notes = [
    { voice, deg: clerk ? 0 : 4, at: 0, dur: 0.22, vol: 0.043, side },
    { voice, deg: 2, at: unit * (stage === 'again' ? 2 : 1), dur: 0.25, vol: 0.033, side }
  ];
  if (stage === 'answer') {
    const rhythm = carrierRhythmSignature(carrier);
    const accent = rhythm.accentedSteps.find(n => n >= 2) ?? 4;
    if (rhythm.voiced) notes.push({ voice: 'vibes', deg: 4, at: accent * unit / 2, dur: 0.24, vol: 0.02, side: 0 });
    notes.push({ voice: clerk ? 'marimba' : 'kalimba', deg: 0, at: 5 * unit, dur: 0.42, vol: 0.04, side: -side });
  }
  return { notes };
}
