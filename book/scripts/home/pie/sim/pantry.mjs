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
