// @ts-check
import { SHELF_ENTRY } from './harmony.mjs';

/** A steady centre means rest. A catch has a side in stereo and a
 * pitch direction in mono. The last chance leaves bone's fifth and
 * steps by the shelf it enters: boon's colour upward, bane's semitone down.
 * @param {number} wobble @param {number} dir @param {boolean} edge
 */
export function balanceCue(wobble, dir, edge) {
  const side = Math.sign(dir);
  const pressure = edge ? 1 : Math.max(0, Math.min(1, (wobble - 0.44) / 0.56));
  const from = SHELF_ENTRY.bone.semi;
  const step = side > 0 ? SHELF_ENTRY.boon.semi : SHELF_ENTRY.bane.semi;
  return {
    pressure,
    pan: side * (0.35 + 0.4 * pressure),
    gain: pressure ? 0.003 + 0.019 * pressure ** 1.5 : 0,
    beats: side ? 1.5 + 5.5 * pressure : 0,
    notes: edge && side ? [from, from + side * step] : []
  };
}
