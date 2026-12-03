// @ts-check
/**
 * pie/story/boof-beats.mjs — per-chapter Boof interactions along the lanes.
 *
 * Boof works for the land, trusts an honest scent before a name, and strongly
 * prefers savoury smoked boneberries over sweet boonberries. Each chapter hands
 * her brush-past a specific, canon-grounded action rather than one generic reset.
 */

/**
 * @typedef {object} BoofBeat
 * @property {number} chapter
 * @property {string} id
 * @property {string} tag
 * @property {string} says
 * @property {string} mood
 * @property {string} bark
 * @property {number} [aura]
 * @property {number} [filling]
 * @property {number} [steadied]
 * @property {number} [glimpse]
 * @property {number} [trueAim]
 * @property {boolean} [shield]
 * @property {boolean} [sliceReady]
 * @property {boolean} [clearSlide]
 * @property {string | null} [mutateRecipe]
 */

/** @type {Readonly<Record<number, Omit<BoofBeat, 'chapter'>>>} */
const CHAPTER_BOOF_BEATS = Object.freeze({
  1: { id: 'warm_furrow', tag: 'BOOF · WARM FURROW', says: 'Boof noses warmth up from the frozen furrow; the crust holds once.', mood: 'glad', bark: 'sniff.', aura: 0.14, shield: true, steadied: 1.8 },
  2: { id: 'late_grove', tag: 'BOOF · GROVE TRACK', says: 'Boof trots a beat ahead of the grove’s echo and lights the safe line.', mood: 'calm', bark: 'huff.', glimpse: 2.2, steadied: 1.6 },
  3: { id: 'small_want', tag: 'BOOF · SMALL WANT', says: 'Boof nudges the saucer rim — a fresh slice readies on the spot.', mood: 'glad', bark: 'arf.', sliceReady: true, steadied: 1.6 },
  4: { id: 'cellar_scent', tag: 'BOOF · BANE SCENT', says: 'Boof catches Mr. BaneWAP’s bitter scent early and steadies your aim.', mood: 'thinking', bark: 'grff.', trueAim: 2.4, steadied: 1.8 },
  5: { id: 'crack_gauge', tag: 'BOOF · UNPRICED', says: 'Boof trots past the price gauge without looking; your filling settles.', mood: 'calm', bark: 'sniff.', filling: 0.12, steadied: 1.7 },
  6: { id: 'court_circle', tag: 'BOOF · COURT WATCH', says: 'Boof circles the warm court cleanly, filling the tin as she goes.', mood: 'glad', bark: 'woof.', filling: 0.14, aura: 0.08, steadied: 1.8 },
  7: { id: 'filed_key', tag: 'BOOF · KEYHOLE', says: 'Boof slips through the narrow gate first and shows the clear lane.', mood: 'calm', bark: 'tap.', glimpse: 2.4, steadied: 1.7 },
  8: { id: 'midday_shade', tag: 'BOOF · SHADE', says: 'Boof brushes past in the midday glare; the frost melts off your boots.', mood: 'calm', bark: 'pant.', clearSlide: true, aura: 0.1, steadied: 1.8 },
  9: { id: 'ninth_ridge', tag: 'BOOF · RIDGE EAR', says: 'Boof cocks an ear toward the ninth honk and steadies your throw.', mood: 'thinking', bark: 'ruff.', trueAim: 2.6, sliceReady: true, steadied: 1.8 },
  10: { id: 'bone_timber', tag: 'BOOF · SAVOURY NOSE', says: 'Boof brings a smoked boneberry from the timber hall — honest crust.', mood: 'glad', bark: 'huff!', aura: 0.12, filling: 0.12, mutateRecipe: 'savoury', steadied: 2.0 },
  11: { id: 'bloom_nose', tag: 'BOOF · QUINCE AIR', says: 'Boof ignores the hurried buds and keeps the pie level through the garden.', mood: 'calm', bark: 'sniff.', filling: 0.12, steadied: 1.9 },
  12: { id: 'bridge_peace', tag: 'BOOF · BRIDGE', says: 'Boof sits neatly between both pies until the whole bridge calms.', mood: 'glad', bark: 'thump.', aura: 0.14, filling: 0.1, steadied: 2.1 },
  13: { id: 'open_archive', tag: 'BOOF · OPEN BRACE', says: 'Boof checks the open door of the Round Archive and leaves warmth behind.', mood: 'calm', bark: 'huff.', aura: 0.12, shield: true, steadied: 2.0 },
  14: { id: 'missing_thursday', tag: 'BOOF · THURSDAY SCENT', says: 'Boof tracks the missing Thursday across the frost and clears your footing.', mood: 'thinking', bark: 'sniff.', clearSlide: true, glimpse: 2.4, steadied: 2.2 },
  15: { id: 'parcel_lintel', tag: 'BOOF · PARCEL GATE', says: 'Boof shoulders the wind beside the porter’s gate; the crust holds firm.', mood: 'calm', bark: 'ruff.', aura: 0.14, steadied: 2.0 },
  16: { id: 'scullery_stones', tag: 'BOOF · DRY STONES', says: 'Boof skips the brass seat for the dry flagstones and steadies the stack.', mood: 'glad', bark: 'thump.', aura: 0.12, clearSlide: true, steadied: 2.1 },
  17: { id: 'four_directions', tag: 'BOOF · FOUR CORNERS', says: 'Boof refuses the yes-or-no ledger and points straight down the open road.', mood: 'thinking', bark: 'arf.', glimpse: 2.6, sliceReady: true, steadied: 1.9 },
  18: { id: 'belfry_flour', tag: 'BOOF · FLOUR SHAKE', says: 'Boof shakes belfry flour off her coat straight into your crust.', mood: 'glad', bark: 'achoo.', aura: 0.18, steadied: 1.8 },
  19: { id: 'silver_snail', tag: 'BOOF · CLEAR GLASS', says: 'Boof nudges a pane-snail along the sill; the lane clears ahead.', mood: 'calm', bark: 'sniff.', aura: 0.1, glimpse: 2.5, steadied: 2.0 },
  20: { id: 'canal_tide', tag: 'BOOF · THIRD CHIME', says: 'Boof answers the dry-bank square at the canal lock; brine and berry balance.', mood: 'glad', bark: 'woof.', filling: 0.14, mutateRecipe: 'tidal_brine', steadied: 2.0 },
  21: { id: 'fourteen_inches', tag: 'BOOF · COBBLE HEIGHT', says: 'Fourteen inches up, Boof reads every wet ring and lines up your throw.', mood: 'thinking', bark: 'sniff!', glimpse: 2.8, trueAim: 2.6, steadied: 2.1 },
  22: { id: 'unmarked_hatch', tag: 'BOOF · SMOKED BONEBERRY', says: 'Boof trades a smoked boneberry by the hatch — real reward, never pay.', mood: 'glad', bark: 'thump!', aura: 0.15, filling: 0.15, mutateRecipe: 'savoury', steadied: 2.2 },
  23: { id: 'night_chalk', tag: 'BOOF · 3.14 CURVE', says: 'Boof nudges night-school chalk into an honest open curve.', mood: 'thinking', bark: 'huff.', trueAim: 2.4, mutateRecipe: 'night_school_pi', steadied: 2.0 },
  24: { id: 'double_shutter', tag: 'BOOF · TWO SHUTTERS', says: 'Boof shoulders two masking shutters wide; a slice readies cleanly.', mood: 'glad', bark: 'ruff!', sliceReady: true, aura: 0.12, steadied: 2.0 },
  25: { id: 'bakehouse_damper', tag: 'BOOF · BRASS DAMPER', says: 'Boof nudges the brass vent lever before the crust can scorch.', mood: 'glad', bark: 'huff!', aura: 0.16, filling: 0.16, mutateRecipe: 'hearth_damper', steadied: 2.3 },
  26: { id: 'great_table', tag: 'BOOF · ROASTED BONEBERRY', says: 'Boof sits watch by the Great Table with roasted boneberries; the ring turns whole.', mood: 'glad', bark: 'thump.', aura: 0.16, filling: 0.16, shield: true, steadied: 2.5 }
});

/**
 * Look up Boof's chapter-specific interaction, amplified warmly when the carrier
 * has shared or gathered savoury boneberries.
 * @param {number} chapter
 * @param {{ hasBoneberry?: boolean }} [opts]
 * @returns {BoofBeat & { boneberryBonus: boolean }}
 */
export function boofInteractionFor(chapter, { hasBoneberry = false } = {}) {
  const ch = Math.max(1, Math.min(26, Math.round(Number(chapter) || 1)));
  const base = CHAPTER_BOOF_BEATS[ch] || CHAPTER_BOOF_BEATS[1];
  const bonus = Boolean(hasBoneberry);
  return {
    chapter: ch,
    ...base,
    says: bonus ? `${base.says} Boof catches the boneberry on your breath and stays a little longer.` : base.says,
    aura: (base.aura || 0) + (bonus ? 0.08 : 0),
    filling: (base.filling || 0) + (bonus ? 0.08 : 0),
    steadied: (base.steadied || 1.6) + (bonus ? 0.4 : 0),
    bark: bonus ? 'thump! ♪' : base.bark,
    boneberryBonus: bonus
  };
}
