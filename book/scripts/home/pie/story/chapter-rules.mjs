// @ts-check
/**
 * pie/story/chapter-rules.mjs — chapter-born mechanical rules for Book Two legs.
 *
 * Implements the `dynamic_establishment` principle (.spw/surfaces/book-three.spw):
 * each Book Two chamber hands the lanes one plain physical conceit born from its
 * prose, serialized as a readable Spw rule and exported into the Ecosystem Seed.
 */

/**
 * @typedef {object} ChapterRule
 * @property {string} id
 * @property {number} chapter
 * @property {string} name
 * @property {string} spw
 * @property {string} says
 * @property {number} [settleMult]    multiplier on pie settling speed
 * @property {number} [wapCalm]       extra wobble cleared on each satisfied WAP
 * @property {number} [crustBonus]    bonus crust aura on satisfied WAP
 * @property {number} [fillingBonus]  bonus filling aura on satisfied WAP
 * @property {boolean} [paneGrace]    pane-snails soften Bonk glass knocks by half
 * @property {boolean} [flourHaze]    belfry flour mist feeds crust gently & lifts throws
 * @property {boolean} [thirdChime]   every 3rd WAP or hop alternates sweet/bitter steady burst
 * @property {boolean} [doubleShutter] hopping clears wobble extra cleanly like opening two shutters
 */

/** @type {Readonly<Record<number, ChapterRule>>} */
export const CHAPTER_RULES = Object.freeze({
  16: {
    id: 'scullery_pace',
    chapter: 16,
    name: 'Scullery Pace',
    spw: '.{long_table & cold_sink} !calm[wap]',
    says: 'Behind the baize curtain, every plate stacked clean steadies the next step.',
    settleMult: 1.12,
    wapCalm: 0.08
  },
  17: {
    id: 'four_corners',
    chapter: 17,
    name: 'Four Directions',
    spw: '?{four_corners} ~settle[open]',
    says: 'Nothing fits a yes-or-no tray here; leaving space open settles the pie faster.',
    settleMult: 1.15
  },
  18: {
    id: 'velvet_hush',
    chapter: 18,
    name: 'Velvet Hush',
    spw: '!{flour_cloud} %crust[+haze]',
    says: 'Pastry flour hangs in the belfry air: the bell lands soft and the crust drinks in the haze.',
    flourHaze: true,
    crustBonus: 0.06
  },
  19: {
    id: 'silver_trail',
    chapter: 19,
    name: 'Silver Trail',
    spw: '*{chalk_tariff & silver_trail} !grace[pane]',
    says: 'Pane-snails have grazed the tariffs off the glass: Bonk panes knock half as hard.',
    paneGrace: true,
    settleMult: 1.06
  },
  20: {
    id: 'third_chime',
    chapter: 20,
    name: 'Every Third Chime',
    spw: '&<third_chime>{ sweet | bitter }',
    says: 'Sweet brine and bitter runoff take turns on every third chime.',
    thirdChime: true,
    fillingBonus: 0.05
  },
  21: {
    id: 'fourteen_inches',
    chapter: 21,
    name: 'Fourteen Inches Up',
    spw: '@{cobble_level}@boof ~nose[steady]',
    says: 'At dog-nose height the cobbles tell the plain truth: the pie settles steadier near the kerbs.',
    settleMult: 1.14
  },
  22: {
    id: 'carried_by_hand',
    chapter: 22,
    name: 'Carried by Hand',
    spw: '~<copper_chute> !keep[tin]',
    says: 'The chute turns parcels into descriptions; a pie carried by hand keeps its crust.',
    crustBonus: 0.07
  },
  23: {
    id: 'honest_sliver',
    chapter: 23,
    name: 'The Honest Sliver',
    spw: '%(pie_tin & string_sliver) ~unison[fourth]',
    says: 'Unison fourths steady tired hands at the night-school bench.',
    settleMult: 1.16,
    wapCalm: 0.06
  },
  24: {
    id: 'double_shutter',
    chapter: 24,
    name: 'Two Shutters Wide',
    spw: '![double_shutter]@boof ~hop[open]',
    says: 'Throwing two masking shutters open together steadies every hop across the courtyard.',
    doubleShutter: true,
    settleMult: 1.08
  },
  25: {
    id: 'open_damper',
    chapter: 25,
    name: 'Open Damper',
    spw: '&{bakehouse_vault} %crust[warm] %filling[warm]',
    says: 'The brick vault hums like a kettle: warm steam feeds both crust and filling on every WAP.',
    crustBonus: 0.05,
    fillingBonus: 0.05
  },
  26: {
    id: 'open_ring',
    chapter: 26,
    name: 'The Open Ring',
    spw: '^{uneven_slice & open_ring} !turn[onward]',
    says: 'Bonk City’s Great Table gathers every voice: an uneven slice lets the ring turn cleanly on.',
    settleMult: 1.18,
    wapCalm: 0.1,
    crustBonus: 0.05,
    fillingBonus: 0.05
  }
});

/**
 * Look up the active chapter-born rule for a chapter number, or null.
 * @param {number} chapter
 * @returns {ChapterRule | null}
 */
export function chapterRuleFor(chapter) {
  return CHAPTER_RULES[Number(chapter)] || null;
}

/**
 * List all chapter-born rules in chapter order (for UI and Ecosystem Seed export).
 * @returns {ChapterRule[]}
 */
export function listChapterRules() {
  return Object.values(CHAPTER_RULES).sort((a, b) => a.chapter - b.chapter);
}

/**
 * Compute effective knock scale for a thing under a chapter rule (e.g. paneGrace in ch19).
 * @param {ChapterRule | null} rule
 * @param {string} thingKind
 * @returns {number}
 */
export function chapterKnockScale(rule, thingKind) {
  if (rule?.paneGrace && thingKind === 'pane') return 0.5;
  return 1;
}
