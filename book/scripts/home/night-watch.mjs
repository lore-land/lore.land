// @ts-check
// Immutable orders + elapsed time are enough to replay a watch. No save,
// timer count or caller-supplied balance can mint a second delivery.
export const CREW = {
  g: ['Green Gwobbles', 'Boon · Give', 'One drop warms one home. If a dog answers, Green folds the invoice into a little boat.'],
  r: ['Grey Gwobbles', 'Bone · Connect', 'Spend a drop fitting a return pipe. The families below get heat even if the leak closes. Grey knows the old pipe by its cough.'],
  m: ['Gremalda', 'Bone · Connect', 'Give her two turns in a row. The first drop waters a root. On the second turn it yields four drops and a kitchen sink with leaves.'],
  z: ['Gizmo', 'Bonk · Strike', 'Tap in a spring. The next successful house call returns one drop. The tap now applauds.'],
  o: ['Golden Gwobbles', 'Boon · Give', 'Two drops for two homes. The ceremony can’t begin with just one.'],
  b: ['Blue Gwobbles', 'Honk · Listen', 'Hear a weather change and catch one drop of condensation. Allow a turn between listens to recover.'],
  l: ['The Little Gwobbles', 'Bonk · Strike', 'Knock two drops loose on the first inspection. A second trip plugs the pipe until Night comes.'],
  n: ['Night Gwobbles', 'Bane · Relieve', 'Clear a blockage and seal the leak. Each dragon breath now gives the street a drop. Who was living on that leak?']
};
export const TURN_MS = 30000;
export const CHALLENGE = 'gnobogbg';
export const SAMPLE = 'glommbgo';
/** @typedef {keyof typeof CREW} Worker */
/** @param {string} plan */
export function validPlan(plan) {
  return plan.length === 8 && [...plan].every(key => Object.hasOwn(CREW, key));
}

/** A schedule read as a sentence. The force is the shelf; the verb is the move.
 * Order is the grammar: the same words in another order are a different shift.
 * @param {string} plan */
export function clause(plan) {
  if (!validPlan(plan)) return null;
  return [...plan].map(key => {
    const [name, role] = CREW[/** @type {Worker} */ (key)];
    const [force, verb] = role.split(' · ');
    return { key, name, force: force.toLowerCase(), verb: verb.toLowerCase() };
  });
}
/** @param {string | null} raw */
export function readWatch(raw) {
  const parts = raw?.split('.');
  if (!parts || parts.length !== 2 || !validPlan(parts[0]) || !/^\d{13}$/.test(parts[1])) return null;
  return { plan: parts[0], start: Number(parts[1]) };
}

/** @param {{plan:string, start:number}} watch @param {number} now */
export function watchAt({ plan, start }, now) {
  if (!validPlan(plan) || !Number.isSafeInteger(start) || !Number.isSafeInteger(now)) throw new RangeError('Invalid night watch');
  const due = Math.max(0, Math.min(8, Math.floor((now - start) / TURN_MS)));
  const state = { drops: 3, homes: 0, below: 0, sealed: false, bypass: false, spring: false, blocked: false, inspected: false, planted: false };
  const receipts = [];
  for (let i = 0; i < due; i++) {
    const key = /** @type {Worker} */ (plan[i]);
    const before = { ...state };
    const growing = state.planted;
    state.planted = false;
    let effect = 'No drops left.';
    if (state.blocked && key !== 'n') effect = 'The Little Gwobbles is stuck. Send Night.';
    else switch (key) {
      case 'g':
      case 'o': {
        const cost = key === 'g' ? 1 : 2;
        if (state.drops < cost) { effect = cost === 1 ? 'No drops left.' : 'The ceremony needs two drops.'; break; }
        state.homes += cost;
        state.drops -= cost;
        effect = key === 'g' ? 'A spaniel answers. No charge.' : 'Two chimneys start smoking.';
        if (state.spring) { state.drops++; state.spring = false; effect += ' Applause returns a drop.'; }
        break;
      }
      case 'r':
        if (state.bypass) effect = 'Grey stays to hear the old pipe breathe.';
        else if (state.drops) { state.drops--; state.bypass = true; effect = 'The return pipe reaches the cellar.'; }
        break;
      case 'm':
        if (growing) { state.drops += 4; effect = 'Four drops ripen under the sink.'; }
        else if (state.drops) { state.planted = true; state.drops--; effect = 'A root takes hold for one turn.'; }
        break;
      case 'z':
        effect = state.spring ? 'There’s already a spring.' : 'The next delivery gets a drop back.';
        state.spring = true;
        break;
      case 'b':
        if (plan[i - 1] === 'b') effect = 'Blue needs a quiet turn.';
        else { state.drops++; effect = 'A cold front leaves a drop.'; }
        break;
      case 'l':
        if (state.inspected) { state.blocked = true; effect = 'A polite squeak. The pipe is plugged.'; }
        else { state.inspected = true; state.drops += 2; effect = 'Two drops roll out ahead of a round nose.'; }
        break;
      case 'n':
        effect = state.blocked ? 'Night frees the inspector and seals the joint.' : state.sealed ? 'Night checks the seal.' : 'The leak goes quiet.';
        state.sealed = true;
        state.blocked = false;
        break;
    }
    if ((i + 1) % 2 === 0) {
      if (state.blocked) effect += ' The dragon sneezes against the plug.';
      else {
        if (state.sealed) { state.drops++; effect += ' Dragon steam condenses into a drop.'; }
        if (!state.sealed || state.bypass) { state.below++; effect += ' Warmth reaches the cellar.'; }
        else effect += ' The cellar goes cold.';
      }
    }
    receipts.push({ turn: i + 1, worker: CREW[key][0], effect, before, after: { ...state } });
  }
  const complete = due === 8;
  const sustained = complete && state.homes >= 5 && state.below === 4 && state.drops >= 1;
  return { plan, start, receipts, state, complete, sustained, next: complete ? null : start + (due + 1) * TURN_MS };
}

/** The trace reads only receipts already visible in this watch. A planner
 * can inspect a whole shift, a running watch cannot see into the future.
 * @param {ReturnType<typeof watchAt>} watch @param {number} index */
export function pipeReading(watch, index) {
  const receipt = watch.receipts[index];
  if (!receipt) return { path: 'This turn is still ahead.', fork: 'Choose an earlier turn to trace a breath already taken.' };
  const { before, after, worker, effect, turn } = receipt;
  const route = after.blocked ? 'Blocked at the bend'
    : !after.sealed ? 'Open joint → cellar towel'
    : after.bypass ? 'Sealed joint → saucer + return pipe → cellar towel'
    : 'Sealed joint → saucer only';
  const path = `${worker} · ${effect} Drops ${before.drops} → ${after.drops}. ${route}.`;
  const fork = after.blocked ? 'Green holds a saucer under a perfectly dry pipe. Grey counts the crew. One short.'
    : after.sealed && !after.bypass ? 'Upstairs the job looks finished. Green goes back for his wrench when he feels the cold towel.'
    : after.bypass ? 'Grey asks Green to listen below the grate. The second knock can travel home even after the joint is sealed.'
    : 'Green could seal this leak. The towel is the reason he waits for Grey.';
  return { path, fork: turn % 2 ? 'No breath yet. ' + fork : fork };
}
