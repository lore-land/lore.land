// @ts-check
/** Roadside trades use the pie's existing flour and filling meters. */
export const PANTRY_TRADES = Object.freeze([
  Object.freeze({ id: 'savoury', name: 'Hearth Boneberry Pie', crust: 0.2, filling: 0.1 }),
  Object.freeze({ id: 'blistered', name: 'Furrow-Caramel Tart', crust: 0.15, filling: 0.15 }),
  Object.freeze({ id: 'set_jam', name: 'Bane-Set Boon Jam', crust: 0.1, filling: 0.2 })
]);

/** @type {Readonly<Record<string, Readonly<{ stat: 'lit' | 'glimpse' | 'fed' | 'trueAim', seconds: number, says: string }>>>} */
export const ROOM_BERRY_MEALS = Object.freeze({
  '~': Object.freeze({ stat: 'lit', seconds: 4, says: 'The warm room lends light to the road.' }),
  '*': Object.freeze({ stat: 'glimpse', seconds: 4, says: 'The room of kept things shows the clear way.' }),
  '$': Object.freeze({ stat: 'fed', seconds: 4, says: 'The pantry meal steadies your steps.' }),
  '?': Object.freeze({ stat: 'trueAim', seconds: 4, says: 'The questioning room steadies your aim.' })
});

/** @param {string} id @param {number} crust @param {number} filling @param {number} minimum */
export function planPantryTrade(id, crust, filling, minimum) {
  const trade = PANTRY_TRADES.find((item) => item.id === id);
  if (!trade || ![crust, filling, minimum].every(Number.isFinite) || minimum < 0) return null;
  if (crust < trade.crust + minimum || filling < trade.filling + minimum) return null;
  return { id: trade.id, crust: crust - trade.crust, filling: filling - trade.filling };
}

/** @param {string | null | undefined} sigil @param {number} berries */
export function planBerryMeal(sigil, berries) {
  if (!Number.isFinite(berries) || berries < 1 || !sigil || !Object.hasOwn(ROOM_BERRY_MEALS, sigil)) return null;
  return ROOM_BERRY_MEALS[sigil];
}

/**
 * What each pantry choice needs that is missing now: '' when it can be had, else the reason in a few words. The
 * pantry shows the reason beside the choice, so a player sees why before tapping, not after.
 * @param {{ live: boolean, berries: number, pinches: number, crust: number, filling: number, sigil?: string | null,
 *   minimum: number, lockedUntil?: (id: string) => number }} now lockedUntil: the chapter a recipe opens in, or 0
 * @returns {{ eat: string, bane: string, trades: Record<string, string> }}
 */
export function pantryNeeds({ live, berries, pinches, crust, filling, sigil = null, minimum, lockedUntil = () => 0 }) {
  if (!live) {
    const why = 'Start a carry first.';
    return { eat: why, bane: why, trades: Object.fromEntries(PANTRY_TRADES.map((t) => [t.id, why])) };
  }
  const eat = berries < 1 ? 'No boonberry saved yet: catch one on the road.'
    : !planBerryMeal(sigil, 1) ? 'Only in a pantry room: ~, *, $ or ?.'
      : filling < 0.1 ? 'Needs 10% filling.' : '';
  const bane = pinches < 1 ? 'No pinch saved: squash a baneberry first.' : '';
  const trades = Object.fromEntries(PANTRY_TRADES.map((t) => {
    const opens = lockedUntil(t.id);
    if (opens) return [t.id, `Opens in Chapter ${opens}.`];
    if (!planPantryTrade(t.id, crust, filling, minimum)) {
      const short = [crust < t.crust + minimum && 'flour', filling < t.filling + minimum && 'filling'].filter(Boolean).join(' and ');
      return [t.id, `Not enough ${short} to keep a whole slice after.`];
    }
    return [t.id, ''];
  }));
  return { eat, bane, trades };
}
