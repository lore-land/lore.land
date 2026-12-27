// @ts-check
/**
 * pie/render/materials.mjs — what things are made of, and one light on all of them.
 *
 * Every shape on the road used to bring its own browns, its own outline and its own idea of where the sun was. Here a
 * material is five tones and how it shines, the light comes from the upper left for everything, and an outline is as
 * heavy as the thing is tall. A shape says what it is made of (sim/elements.mjs) and where its edges are; the rest is
 * the same for all of them, so gilt over pine looks like the brass of a post and not like the crust of a pie.
 *
 * The same word picks what flies off a thing when it is struck, and what the ear hears (audio/answers.mjs).
 */

/**
 * light, body, shade: the three tones across a form. edge: its outline. shine: how bright its highlight is, 0 for none.
 * chip: what comes off it (hud.mjs draws the bits).
 * @typedef {{ light: string, body: string, shade: string, edge: string, shine: number, chip: string }} Material
 */

/** @type {Readonly<Record<string, Readonly<Material>>>} */
export const MATERIALS = Object.freeze({
  stone: { light: '#a59e92', body: '#6d675e', shade: '#46413a', edge: '#2f2b26', shine: 0, chip: 'chips' },
  earth: { light: '#8d6a45', body: '#5f4329', shade: '#2e1f13', edge: '#2a1a0e', shine: 0, chip: 'chips' },
  glass: { light: '#d8f3f4', body: '#96cdd2', shade: '#5b98a2', edge: '#3a6c76', shine: 0.9, chip: 'glass' },
  wood: { light: '#b27a48', body: '#83512c', shade: '#54321a', edge: '#3c2210', shine: 0.12, chip: 'chips' },
  gilt: { light: '#f7dd92', body: '#cf9f38', shade: '#8a6018', edge: '#5d3f0e', shine: 0.6, chip: 'stars' },
  brass: { light: '#f8dc94', body: '#c98f34', shade: '#7a4d16', edge: '#52320c', shine: 0.7, chip: 'stars' },
  iron: { light: '#7d828b', body: '#474b54', shade: '#23252b', edge: '#15161a', shine: 0.3, chip: 'stars' },
  cloth: { light: '#fbf5e6', body: '#e8dcc0', shade: '#bfae86', edge: '#8f7f58', shine: 0, chip: 'flour' },
  paper: { light: '#fffdf6', body: '#f3ead6', shade: '#d4c6a4', edge: '#8a7a58', shine: 0, chip: 'paper' },
  water: { light: '#b9dbe9', body: '#5f97b6', shade: '#2f6688', edge: '#1f4a66', shine: 0.8, chip: 'juice' },
  ice: { light: '#f6fcff', body: '#dcebf4', shade: '#a3c3d6', edge: '#7aa3ba', shine: 0.8, chip: 'glass' },
  feather: { light: '#c3cad4', body: '#8f98a6', shade: '#5c6570', edge: '#3f4650', shine: 0, chip: 'feathers' },
  // The paper the wasps make, chewed from fence rails and old auction notices (Chapter 11). It hums because it is let.
  swarm: { light: '#ece8dc', body: '#bfb9a8', shade: '#857e6c', edge: '#4c4638', shine: 0, chip: 'paper' },
  hush: { light: '#ffffff', body: '#f0efe9', shade: '#c9c9cc', edge: '#3a3a42', shine: 0, chip: '' },
  fur: { light: '#b98052', body: '#8a5a34', shade: '#5a3a22', edge: '#33200f', shine: 0, chip: 'chips' },
  flour: { light: '#fffcf3', body: '#f2ead8', shade: '#d8cba9', edge: '#a4915f', shine: 0, chip: 'flour' },
  fruit: { light: '#f4b25c', body: '#4d9f97', shade: '#235f5b', edge: '#17423f', shine: 0.6, chip: 'juice' },
  leaf: { light: '#8fae5a', body: '#4f7038', shade: '#2f4a26', edge: '#1f2f18', shine: 0, chip: 'chips' },
  ember: { light: '#ffe7ab', body: '#f0a03c', shade: '#a8481c', edge: '#5e2410', shine: 0.3, chip: 'stars' }
});

/** @param {string} made @returns {Readonly<Material>} */
export const materialOf = (made) => (Object.hasOwn(MATERIALS, made) ? MATERIALS[made] : MATERIALS.stone);

/** How heavy an outline is for how a thing stands (sim/elements.mjs). @param {string} [stands] */
export const outline = (stands = 'low') => ({ flat: 1, low: 1.4, good: 1.2, air: 1.2, face: 1.2 }[stands] || 1.7);

/**
 * A fill lit from the upper left across a box.
 * @param {CanvasRenderingContext2D} ctx @param {string} made @param {number} x @param {number} y @param {number} w @param {number} h
 */
export function lit(ctx, made, x, y, w, h) {
  const m = materialOf(made);
  const g = ctx.createLinearGradient(x, y, x + w * 0.45, y + h);
  g.addColorStop(0, m.light);
  g.addColorStop(0.45, m.body);
  g.addColorStop(1, m.shade);
  return g;
}

/**
 * A solid of a material: the path is traced, filled with the light on it, and outlined.
 * @param {CanvasRenderingContext2D} ctx @param {string} made @param {[number, number, number, number]} box x, y, w, h: what the light falls across
 * @param {(ctx: CanvasRenderingContext2D) => void} trace @param {{ stands?: string, line?: number }} [how]
 */
export function solid(ctx, made, box, trace, { stands = 'low', line = outline(stands) } = {}) {
  ctx.beginPath();
  trace(ctx);
  ctx.fillStyle = lit(ctx, made, ...box);
  ctx.fill();
  if (line > 0) {
    ctx.strokeStyle = materialOf(made).edge;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** The bright spot on something that shines, on its upper left. @param {CanvasRenderingContext2D} ctx @param {string} made @param {number} x @param {number} y @param {number} rx @param {number} [ry] @param {number} [turn] */
export function shine(ctx, made, x, y, rx, ry = rx * 0.5, turn = -0.6) {
  const { shine: k } = materialOf(made);
  if (!k) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${k})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
