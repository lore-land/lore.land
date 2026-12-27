// @ts-check
/**
 * pie/render/dish.mjs — where a tilt shows: a dish under the pie with a berry in it, and where to put your feet.
 *
 * With Setup's "A tilt shows" set to "A berry in a dish", the readout beside the carrier gives way to a thing. A
 * shallow dish hangs under the pie; level, a boonberry sits in the bottom of it. Every tip sends it up the side the pie
 * leans to, as far as the pie has gone, so a tilt is seen as it happens and in the place it happens. The side turns gold
 * where a step that way catches it (heart.mjs catchPlan), and a pair of footprints lies in the lane to step into: gold
 * for a quick catch, worth twice as much. When there is nothing to catch the footprints are under the carrier: stand
 * still. What tipped it (sim/tilt.mjs) is said once, in a word, under the feet.
 */
import { rolledTo, CAUSES_OF_TILT } from '../sim/tilt.mjs';
import { WAYS } from '../sim/ways.mjs';

/** The dish: its middle above the feet, how wide it curves, and how far the berry can go. */
export const DISH = Object.freeze({ up: 26, r: 38, sweep: 0.98, berry: 5 });

/** Where on the dish the berry is, for how far it has rolled (-1 to 1). @param {number} rolled */
export const berryAt = (rolled) => {
  const a = Math.max(-1, Math.min(1, rolled)) * DISH.sweep;
  return { dx: Math.sin(a) * DISH.r, dy: Math.cos(a) * DISH.r - DISH.up, a };
};

/**
 * The berry follows the tilt a little late and overshoots, as a berry would. Kept on the run, stepped each frame.
 * @param {any} run @param {number} dt @param {boolean} still
 */
export function rollBerry(run, dt, still) {
  const to = rolledTo(run.wobble, run.tiltDir);
  if (still || run.berry == null) { run.berry = to; run.berryV = 0; return; }
  const v = (run.berryV || 0) + (to - run.berry) * 190 * dt;
  run.berryV = v * Math.exp(-dt * 15);
  run.berry = Math.max(-1.04, Math.min(1.04, run.berry + run.berryV * dt * 1.0));
}

/** One sole and heel, pointing up the road. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} turn */
function sole(ctx, x, y, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(0, -4, 3.7, 5.6, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 5.4, 2.7, 2.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Where to put your feet, on the road and under everything on it.
 * @param {CanvasRenderingContext2D} ctx @param {any} run
 * @param {{ plan: { dir: number, quick: boolean }, colors: any, mix: (a: string, b: string, t: number) => string, laneX: (lane: number) => number, still: boolean }} at
 */
export function drawSteps(ctx, run, { plan, colors, mix, laneX, still }) {
  if (!run || run.spill) return;
  const wait = !plan.dir && run.wobble >= 0.34;
  if (!plan.dir && !wait) return;
  const x = plan.dir ? laneX(run.lane + plan.dir) : run.x;
  const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(run.t * (run.teeter ? 20 : 9));
  ctx.save();
  ctx.globalAlpha = wait ? 0.55 : 0.72 + beat * 0.28;
  ctx.fillStyle = plan.quick || run.teeter ? colors.gold : wait ? mix(colors.muted, colors.paper, 0.35) : mix(colors.accent, colors.paper, 0.25);
  ctx.strokeStyle = mix(colors.ink, colors.paper, 0.15);
  ctx.lineWidth = 1.2;
  const lift = plan.dir && !still ? beat * 2.4 : 0;
  sole(ctx, x - 7, run.y + 12 - lift, -0.12);
  sole(ctx, x + 7, run.y + 8 + lift, 0.12);
  // A quick catch gives twice as much: twice the prints.
  if (plan.quick) { ctx.globalAlpha *= 0.45; sole(ctx, x - 7, run.y + 30 - lift, -0.12); sole(ctx, x + 7, run.y + 26 + lift, 0.12); }
  ctx.restore();
}

/**
 * The dish and its berry, over the carrier's middle, and what tipped it.
 * @param {CanvasRenderingContext2D} ctx @param {any} run
 * @param {{ plan: { dir: number, quick: boolean }, colors: any, mix: (a: string, b: string, t: number) => string, lift: number, W: number, word: boolean, rimmed?: boolean }} at
 * word: whether there is room under the feet for the cause; rimmed: a gold rim, for the whole grid (sim/ways.mjs)
 */
export function drawDish(ctx, run, { plan, colors, mix, lift, W, word, rimmed = false }) {
  if (!run || run.spill) return;
  const x = run.x;
  const y = run.y - lift;
  const cy = y - DISH.up;
  const { a, dx, dy } = berryAt(run.berry ?? 0);
  const far = Math.abs(run.berry ?? 0);
  const arc = (/** @type {number} */ from, /** @type {number} */ to) => { ctx.beginPath(); ctx.arc(x, cy, DISH.r + 2.6, Math.PI / 2 - to, Math.PI / 2 - from); };
  ctx.save();
  ctx.lineCap = 'round';
  // The dish: paper with an ink line under it, so it reads on any road.
  ctx.strokeStyle = mix(colors.ink, colors.paper, 0.1);
  ctx.lineWidth = 7.4;
  arc(-DISH.sweep - 0.13, DISH.sweep + 0.13); ctx.stroke();
  ctx.strokeStyle = rimmed ? mix(colors.gold, colors.paper, 0.35) : mix(colors.paper, 'rgb(255, 255, 255)', 0.35);
  ctx.lineWidth = 4.8;
  ctx.stroke();
  // The side a step would catch it on, from the middle out to the lip.
  if (plan.dir) {
    ctx.strokeStyle = plan.quick || run.teeter ? colors.gold : mix(colors.accent, colors.paper, 0.2);
    ctx.lineWidth = 4.8;
    if (plan.dir > 0) arc(0.3, DISH.sweep + 0.13); else arc(-DISH.sweep - 0.13, -0.3);
    ctx.stroke();
  }
  // Level: a notch in the bottom to come back to.
  ctx.strokeStyle = mix(colors.ink, colors.paper, 0.45);
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x, cy + DISH.r + 0.4); ctx.lineTo(x, cy + DISH.r + 4.6); ctx.stroke();
  // Where it was a moment ago, when something has just tipped it: a streak from there to here.
  const tipped = run.tipped;
  if (tipped && tipped.t < 0.4) {
    const was = Math.sign(run.berry || tipped.dir || 1) * tipped.from * DISH.sweep;
    ctx.globalAlpha = 1 - tipped.t / 0.4;
    ctx.strokeStyle = mix(colors.hearth, colors.gold, 0.35);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, cy, DISH.r - 3.4, Math.PI / 2 - Math.max(was, a), Math.PI / 2 - Math.min(was, a)); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // The berry: lit from within, warmer as it nears the lip.
  const bx = x + dx;
  const by = y + dy - 2.6;
  const g = ctx.createRadialGradient(bx - 1.4, by - 1.6, 0.6, bx, by, DISH.berry + 1);
  g.addColorStop(0, far > 0.75 ? '#ffe7ab' : '#f4b25c');
  g.addColorStop(0.42, far > 0.75 ? '#e8633a' : far > 0.42 ? '#c86d2c' : '#4d9f97');
  g.addColorStop(1, far > 0.75 ? '#7a1f14' : '#235f5b');
  ctx.fillStyle = g;
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(bx, by, DISH.berry, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-a * 3);
  ctx.fillStyle = '#487a42';
  ctx.beginPath(); ctx.ellipse(2.6, -4.6, 3, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 252, 238, 0.85)';
  ctx.beginPath(); ctx.arc(bx - 1.6, by - 1.8, 1.2, 0, Math.PI * 2); ctx.fill();
  // The cause, in a word, for about as long as it takes to read.
  const said = word && tipped && CAUSES_OF_TILT[tipped.cause]?.word;
  if (said) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (1.3 - tipped.t) * 3));
    ctx.font = '800 11px "JetBrainsMono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = colors.paper;
    const half = ctx.measureText(said).width / 2 + 4;
    const tx = Math.max(half, Math.min(W - half, x));
    ctx.strokeText(said, tx, run.y + 54);
    ctx.fillStyle = mix(colors.hearth, colors.ink, 0.35);
    ctx.fillText(said, tx, run.y + 54);
  }
  ctx.restore();
}

/**
 * What is in the hands (sim/ways.mjs): a mark at either side of the plate, with the time it has left round it.
 * @param {CanvasRenderingContext2D} ctx @param {any} run
 * @param {{ colors: any, mix: (a: string, b: string, t: number) => string, lift: number }} at
 */
export function drawHands(ctx, run, { colors, mix, lift }) {
  if (!run || run.spill) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'round';
  run.hands.forEach((/** @type {{ id: import('../sim/ways.mjs').Way, t: number, of: number }} */ hand, /** @type {number} */ i) => {
    const x = run.x + (i ? 1 : -1) * 32;
    const y = run.y - 44 - lift;
    ctx.globalAlpha = Math.min(1, hand.t * 2.5);
    ctx.fillStyle = mix(colors.paper, 'rgb(255, 255, 255)', 0.3);
    ctx.strokeStyle = mix(colors.ink, colors.paper, 0.25);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = colors.gold;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, hand.t / hand.of)); ctx.stroke();
    ctx.fillStyle = colors.ink;
    ctx.font = '800 14px "JetBrainsMono", ui-monospace, monospace';
    ctx.fillText(WAYS[hand.id].mark, x, y + (hand.id === 'toss' ? 3 : 0.5));
  });
  ctx.restore();
}
