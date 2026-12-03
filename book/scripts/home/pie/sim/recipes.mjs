// @ts-check
/**
 * pie/sim/recipes.mjs — extensible declarative recipe registry for Exactly One Pie.
 *
 * Keeps culinary mechanics, ingredient rooms, and canvas crust/glaze visual traits
 * together in one place so new recipes can be registered dynamically via
 * `registerRecipe(id, spec)` without editing `pie-game.mjs` or `cast.mjs`.
 */

/**
 * @typedef {object} RecipeVisual
 * @property {string} plateFill
 * @property {string | null} [plateRim]
 * @property {string} crustTop
 * @property {string} crustBottom
 * @property {number} rx
 * @property {number} ry
 * @property {string} fluteFill
 * @property {number} fluteCount
 * @property {number} fluteRadius
 * @property {'slits' | 'lattice'} ventStyle
 * @property {string | null} [latticeDot]
 * @property {boolean} [sheen]
 * @property {boolean} [blisters]
 * @property {boolean} [herbs]
 */

/**
 * @typedef {object} RecipeHandling
 * @property {number} laneSnap    lateral maneuverability multiplier (0.85..1.3)
 * @property {number} wobbleDamp  tilt stability & knock resistance multiplier (0.8..1.4)
 * @property {number} hopLift     vertical jump clearance multiplier (0.9..1.2)
 * @property {number} sliceSpeed  thrown slice velocity multiplier (0.9..1.3)
 */

/**
 * @typedef {object} RecipeSpec
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {string} formula
 * @property {string} summary
 * @property {RecipeHandling} handling
 * @property {RecipeVisual} visual
 * @property {number} [chapter] First chapter where the recipe can be discovered.
 * @property {{ chapter: number, says: string, crust?: number, filling?: number, sliceReady?: number, wobble?: number }} [chapterEffect]
 */

/** @type {RecipeHandling} */
const DEFAULT_HANDLING = Object.freeze({
  laneSnap: 1,
  wobbleDamp: 1,
  hopLift: 1,
  sliceSpeed: 1
});

/** @type {RecipeVisual} */
const DEFAULT_VISUAL = Object.freeze({
  plateFill: '#e9e2d4',
  plateRim: null,
  crustTop: '#e0a95a',
  crustBottom: '#a8652a',
  rx: 17,
  ry: 6.5,
  fluteFill: '#ecc074',
  fluteCount: 5,
  fluteRadius: 1.5,
  ventStyle: 'slits',
  latticeDot: null,
  sheen: false,
  blisters: false,
  herbs: false
});

/** @type {Readonly<Record<string, RecipeSpec>>} */
export const BUILTIN_RECIPES = Object.freeze({
  warm: {
    id: 'warm',
    name: 'Warm Boonberry Pie',
    short: 'Warm pie',
    formula: 'crust + berries',
    summary: 'Balanced crust and sweet boonberry filling.',
    chapter: 1,
    handling: { ...DEFAULT_HANDLING },
    visual: { ...DEFAULT_VISUAL }
  },
  thin: {
    id: 'thin',
    name: 'Thin Crumble',
    short: 'Thin',
    formula: 'low crust or filling',
    summary: 'Nimble lateral snap (+12%), lighter slices, tips sooner.',
    chapter: 1,
    handling: { laneSnap: 1.12, wobbleDamp: 0.84, hopLift: 1.05, sliceSpeed: 0.96 },
    visual: {
      ...DEFAULT_VISUAL,
      crustTop: '#d8b784',
      crustBottom: '#987246',
      rx: 15.5,
      fluteCount: 3
    }
  },
  tempered: {
    id: 'tempered',
    name: 'Tempered Whipped Glaze',
    short: 'Tempered',
    formula: 'catch steep tilt (>=34%) while whole',
    summary: '+15% lane snap, +20% slice speed, +1 wall bounce reach, throws ease tilt.',
    chapter: 1,
    handling: { laneSnap: 1.15, wobbleDamp: 1.12, hopLift: 1.04, sliceSpeed: 1.2 },
    visual: {
      ...DEFAULT_VISUAL,
      sheen: true
    }
  },
  set_jam: {
    id: 'set_jam',
    name: 'Bane-Set Boon Jam',
    short: 'Set jam',
    formula: 'pinch of baneberry into rich filling (>=58%)',
    summary: '+0.75 satisfaction, pierces one obstacle, +18% tilt steadiness.',
    chapter: 4,
    handling: { laneSnap: 0.96, wobbleDamp: 1.18, hopLift: 1.0, sliceSpeed: 1.04 },
    visual: {
      ...DEFAULT_VISUAL,
      ventStyle: 'lattice',
      latticeDot: '#d86aa0'
    }
  },
  savoury: {
    id: 'savoury',
    name: 'Hearth Boneberry Pie',
    short: 'Savoury',
    formula: 'boneberry at steady poise (<28% tilt)',
    summary: '-25% knock tilt, +32% wobble poise, heavier crust knockback, refunds +8% crust.',
    chapter: 10,
    handling: { laneSnap: 0.94, wobbleDamp: 1.32, hopLift: 0.96, sliceSpeed: 1.0 },
    visual: {
      ...DEFAULT_VISUAL,
      crustTop: '#c88d4e',
      crustBottom: '#78441e',
      ry: 7.2,
      fluteFill: '#d49b5c',
      herbs: true
    }
  },
  blistered: {
    id: 'blistered',
    name: 'Furrow-Caramel Tart',
    short: 'Caramel',
    formula: 'warm furrow while tilting (>=26%)',
    summary: '+14% hop lift, turns steep tilt into crust & filling, +22% catch reach.',
    chapter: 1,
    handling: { laneSnap: 1.08, wobbleDamp: 1.08, hopLift: 1.14, sliceSpeed: 1.08 },
    visual: {
      ...DEFAULT_VISUAL,
      crustTop: '#f0ba5a',
      crustBottom: '#924118',
      blisters: true
    }
  },
  night_school_pi: {
    id: 'night_school_pi',
    name: '3.14 Uneven Sliver',
    short: '3.14 sliver',
    formula: 'three crisp near-miss recoveries without spilling',
    summary: '+22% cornering snap, +12% hop clearance, unclosed brass rim keeps momentum.',
    chapter: 15,
    chapterEffect: { chapter: 15, sliceReady: 0.16, says: 'The night-school sliver counts as luck: one slice is ready.' },
    handling: { laneSnap: 1.22, wobbleDamp: 1.15, hopLift: 1.12, sliceSpeed: 1.12 },
    visual: {
      ...DEFAULT_VISUAL,
      plateFill: '#f3ebd8',
      plateRim: 'rgba(196, 146, 46, 0.85)',
      crustTop: '#e8b454',
      crustBottom: '#8f5222',
      sheen: true
    }
  },
  tidal_brine: {
    id: 'tidal_brine',
    name: 'Third-Chime Brine Tart',
    short: 'Brine tart',
    formula: 'savoury boneberry folded into sweet jam or canal tide',
    summary: '+16% lane snap, +20% tilt poise, sweet-salt lattice holds under pressure.',
    chapter: 20,
    chapterEffect: { chapter: 20, filling: 0.06, says: 'The two waters take a small shared sweetness.' },
    handling: { laneSnap: 1.16, wobbleDamp: 1.2, hopLift: 1.06, sliceSpeed: 1.14 },
    visual: {
      ...DEFAULT_VISUAL,
      crustTop: '#d7a95a',
      crustBottom: '#5e6b68',
      ventStyle: 'lattice',
      latticeDot: '#6ec4bd',
      sheen: true
    }
  },
  hearth_damper: {
    id: 'hearth_damper',
    name: 'Vented Bakehouse Crust',
    short: 'Vented crust',
    formula: 'warm furrow or bakehouse damper over savoury or caramel crust',
    summary: '+16% hop lift, +24% poise, ember-warm crust stays buoyant across lanes.',
    chapter: 25,
    chapterEffect: { chapter: 25, crust: 0.08, says: 'The open damper keeps a little more warmth in the crust.' },
    handling: { laneSnap: 1.12, wobbleDamp: 1.24, hopLift: 1.16, sliceSpeed: 1.1 },
    visual: {
      ...DEFAULT_VISUAL,
      plateRim: 'rgba(224, 130, 56, 0.78)',
      crustTop: '#efab54',
      crustBottom: '#8c3b1a',
      blisters: true,
      herbs: true
    }
  },
  royal: {
    id: 'royal',
    name: 'Sovereign Quinary',
    short: 'Quinary',
    formula: 'combine crafted recipes while rich (>=78%)',
    summary: 'Full harmonic glaze: fast cornering, steady poise, piercing & lightly magnetic.',
    chapter: 26,
    chapterEffect: { chapter: 26, wobble: 0.08, says: 'The fifth note settles into the open ring.' },
    handling: { laneSnap: 1.18, wobbleDamp: 1.28, hopLift: 1.12, sliceSpeed: 1.22 },
    visual: {
      ...DEFAULT_VISUAL,
      plateFill: '#f7f0df',
      plateRim: 'rgba(226, 178, 74, 0.8)',
      fluteFill: '#f6d17a',
      fluteRadius: 1.75,
      ventStyle: 'lattice',
      latticeDot: '#ffe082',
      sheen: true
    }
  }
});

/**
 * Live mutable recipe catalog seeded from `BUILTIN_RECIPES`.
 * Callers can read `RECIPES[id]` directly or extend via `registerRecipe`.
 * @type {Record<string, RecipeSpec>}
 */
export const RECIPES = { ...BUILTIN_RECIPES };

/**
 * Register a custom recipe (e.g. from a creator pack, mod, or seasonal trial).
 * Merges visual and handling defaults cleanly so partial overrides always work safely.
 * @param {string} id
 * @param {Omit<Partial<RecipeSpec>, 'visual' | 'handling'> & { name: string, visual?: Partial<RecipeVisual>, handling?: Partial<RecipeHandling> }} spec
 * @returns {RecipeSpec}
 */
export function registerRecipe(id, spec) {
  const key = String(id || '').trim();
  if (!key) throw new Error('registerRecipe requires a non-empty id');
  /** @type {RecipeSpec} */
  const full = {
    id: key,
    name: spec.name,
    short: spec.short || spec.name,
    formula: spec.formula || 'custom craft',
    summary: spec.summary || spec.name,
    ...(Number.isInteger(spec.chapter) && Number(spec.chapter) > 0 ? { chapter: Number(spec.chapter) } : {}),
    ...(spec.chapterEffect ? { chapterEffect: { ...spec.chapterEffect } } : {}),
    handling: { ...DEFAULT_HANDLING, ...(spec.handling || {}) },
    visual: { ...DEFAULT_VISUAL, ...(spec.visual || {}) }
  };
  RECIPES[key] = full;
  return full;
}

/**
 * Remove a custom recipe (restores built-in if it shadowed one).
 * @param {string} id
 */
export function unregisterRecipe(id) {
  if (id in BUILTIN_RECIPES) RECIPES[id] = BUILTIN_RECIPES[id];
  else delete RECIPES[id];
}

/** @returns {string[]} */
export function listRecipes() {
  return Object.keys(RECIPES);
}

/**
 * Retrieve visual crust/glaze specification for a recipe id.
 * @param {string} id
 * @returns {RecipeVisual}
 */
export function recipeVisualFor(id) {
  return RECIPES[id]?.visual || BUILTIN_RECIPES.warm.visual;
}

/**
 * Retrieve maneuverability and poise handling profile for a recipe id.
 * @param {string} id
 * @returns {RecipeHandling}
 */
export function recipeHandlingFor(id) {
  return RECIPES[id]?.handling || DEFAULT_HANDLING;
}

/** Whether a registered recipe may be discovered in the current chapter. @param {string} id @param {number} chapter */
export function recipeAvailableInChapter(id, chapter) {
  const recipe = RECIPES[id];
  return Boolean(recipe && (!recipe.chapter || Number(chapter) >= recipe.chapter));
}

/** The small story consequence a recipe leaves in its own chapter, if any. @param {string} id @param {number} chapter */
export function recipeChapterEffectFor(id, chapter) {
  const effect = RECIPES[id]?.chapterEffect;
  return effect?.chapter === Number(chapter) ? effect : null;
}

/** Room sigils that act as ingredient pantries. */
export const INGREDIENT_ROOMS = new Set(['~', '*', '$', '?']);

/**
 * Determine which recipe id and charge count result from baking `id` on top
 * of the currently active recipe (`prevId`) at a given `richness` (`0..1`).
 * @param {{ id: string, prevId: string, richness: number, charges?: number, chapter?: number }} input
 * @returns {{ id: string, charges: number, royal: boolean } | null}
 */
export function resolveRecipeBake({ id, prevId, richness, charges = 3, chapter = 26 }) {
  if (!recipeAvailableInChapter(id, chapter)) return null;
  const royal = prevId !== 'warm' && prevId !== 'thin' && prevId !== id && richness >= 0.78;
  return {
    id: royal && recipeAvailableInChapter('royal', chapter) ? 'royal' : id,
    charges: royal && recipeAvailableInChapter('royal', chapter) ? 5 : charges,
    royal: royal && recipeAvailableInChapter('royal', chapter)
  };
}

/**
 * Resolve dynamic ingredient-driven recipe mutations along the lanes.
 * Returns `{ id, charges, reason }` when an ingredient mutates the current crust, or `null`.
 * @param {{
 *   currentId: string,
 *   ingredient: 'berry' | 'boneberry' | 'furrow' | 'baneberry',
 *   chapter?: number,
 *   wobble?: number,
 *   richness?: number,
 *   boofPresent?: boolean
 * }} input
 * @returns {{ id: string, charges: number, reason: string } | null}
 */
export function mutateRecipeByIngredient({ currentId, ingredient, chapter = 1, wobble = 0, richness = 0.5, boofPresent = false }) {
  if (ingredient === 'boneberry') {
    if (currentId === 'set_jam' || (chapter === 20 && currentId === 'warm')) {
      return { id: 'tidal_brine', charges: 4, reason: 'Sweet jam met smoked boneberry — mutated into Third-Chime Brine Tart.' };
    }
    if (boofPresent || wobble < 0.28) {
      return { id: 'savoury', charges: 4, reason: 'Savoury boneberry folded crisp under steady poise.' };
    }
  }
  if (ingredient === 'furrow') {
    if (currentId === 'savoury' || currentId === 'blistered' || chapter === 25) {
      return { id: 'hearth_damper', charges: 4, reason: 'Hearth warmth vented the crust into buoyant Vented Bakehouse Crust.' };
    }
    if (wobble >= 0.26) {
      return { id: 'blistered', charges: 3, reason: 'The warm furrow caramelized your tilt into Furrow-Caramel Tart.' };
    }
  }
  if (ingredient === 'berry') {
    if (currentId === 'savoury' && richness >= 0.6) {
      return { id: 'tidal_brine', charges: 4, reason: 'Teal boonberries glazed the savoury crust into Third-Chime Brine Tart.' };
    }
  }
  return null;
}
