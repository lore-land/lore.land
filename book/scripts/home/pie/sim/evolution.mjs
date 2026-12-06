// @ts-check
/**
 * pie/sim/evolution.mjs — flora & fauna emergence stages along a carry's points.
 *
 * Drafted creatures and plants pass through three stages without skipping:
 *   0: nucleation (boon)  — a speck at the road's edge where its phrase was passed
 *   1: lattice    (bone)  — a shape that holds and reacts to the carrier
 *   2: propagation (honk) — it travels, answers, and turns up in later legs
 *
 * Old kinds (ants, bees, crows, ravens, beavers) behave as the maker's own creatures:
 * they carry and play, and never evolve.
 */

export const EMERGENCE_STAGES = Object.freeze([
  Object.freeze({ index: 0, id: 'nucleation', lean: 'boon', minPoints: 1 }),
  Object.freeze({ index: 1, id: 'lattice', lean: 'bone', minPoints: 3 }),
  Object.freeze({ index: 2, id: 'propagation', lean: 'honk', minPoints: 7 })
]);

/** Old kinds that carry and play, and never evolve. */
export const OLD_KINDS = Object.freeze(new Set(['ants', 'bees', 'crows', 'ravens', 'beavers']));

/**
 * Determine the next emergence stage from carry points, advancing at most one stage per step
 * so no stage is ever skipped.
 * @param {number} points
 * @param {{ currentStage?: number, kind?: string }} [opts]
 */
export function stageForPoints(points, { currentStage = -1, kind = '' } = {}) {
  const cleanKind = String(kind || '').trim().toLowerCase();
  if (OLD_KINDS.has(cleanKind)) {
    return { evolves: false, index: -1, stage: 'old_kind', lean: 'bone', advanced: false };
  }
  const score = Math.max(0, Number(points) || 0);
  const cur = Math.max(-1, Math.min(EMERGENCE_STAGES.length - 1, Math.floor(Number(currentStage) ?? -1)));
  const nextIndex = cur + 1;
  if (nextIndex < EMERGENCE_STAGES.length && score >= EMERGENCE_STAGES[nextIndex].minPoints) {
    const target = EMERGENCE_STAGES[nextIndex];
    return { evolves: true, index: target.index, stage: target.id, lean: target.lean, advanced: true };
  }
  if (cur >= 0) {
    const held = EMERGENCE_STAGES[cur];
    return { evolves: true, index: held.index, stage: held.id, lean: held.lean, advanced: false };
  }
  return { evolves: true, index: -1, stage: 'dormant', lean: 'boon', advanced: false };
}

/**
 * Advance a keyed emergence ledger for a phrase or drafted flora/fauna resident.
 * Passing the same phrase three times (points = 1, 2, 3) reaches `lattice` without skipping `nucleation`.
 * @param {Record<string, { kind: string, points: number, stageIndex: number, stage: string, lean: string }>} ledger
 * @param {{ id: string, kind?: string, addPoints?: number }} entry
 */
export function advanceEmergence(ledger, { id, kind = 'sprout', addPoints = 1 }) {
  const key = String(id || '').trim();
  if (!key) return null;
  const prev = ledger[key] || { kind, points: 0, stageIndex: -1, stage: 'dormant', lean: 'boon' };
  const points = prev.points + Math.max(0, Number(addPoints) || 0);
  const step = stageForPoints(points, { currentStage: prev.stageIndex, kind: prev.kind });
  const updated = {
    kind: prev.kind,
    points,
    stageIndex: step.index,
    stage: step.stage,
    lean: step.lean
  };
  ledger[key] = updated;
  return { ...updated, evolves: step.evolves, advanced: step.advanced };
}
