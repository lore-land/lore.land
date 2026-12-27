// @ts-check
/**
 * pie/render/wear.mjs — clothes as they are worn, and as they are carried (sim/clothes.mjs).
 *
 * Each garment is one shape anyone can wear, drawn over whatever they have on, in the colour it has on the person it
 * belongs to, so a clown in the clerk's waistcoat is plainly a clown in the clerk's waistcoat. The figure in plain
 * lines wears nothing, ever: what they are lent is folded over an arm, a small cloth of the garment's own colour. The
 * marks it has come back with are on it either way.
 */

/** @typedef {CanvasRenderingContext2D} Ctx */

/** The colour a garment is known by: its cloth, its line, and its trim. @type {Readonly<Record<string, readonly [string, string, string]>>} */
export const CUT = Object.freeze({
  strap: ['#b9773a', '#5a3412', '#f2c14e'],
  waistcoat: ['#24344f', '#111b2c', '#c0392b'],
  collar: ['#ffffff', '#3a5a86', '#c4922e'],
  ruff: ['#ffffff', '#4a3a44', '#d6473e'],
  apron: ['#e6ddcc', '#6d6350', '#c4922e'],
  ribbon: ['#c22c33', '#6a1016', '#f2c14e']
});

/** What each mark looks like, as a fleck. */
const FLECK = Object.freeze(/** @type {Record<string, string>} */ ({ flour: '#fffcf3', berry: '#2f8f88', bone: '#c98a7c', bane: '#6a3a8a', furrow: '#5a2a10', knock: '#6d675e' }));
/** Where the flecks go on a garment, in the wearer's own space. @type {Readonly<Record<string, ReadonlyArray<readonly [number, number]>>>} */
const SPOTS = Object.freeze({
  strap: [[-7, -28], [-3, -23], [1, -18], [5, -13], [8, -10]],
  waistcoat: [[-7, -26], [7, -22], [-6, -17], [7, -13], [-8, -11]],
  collar: [[-6, -33], [6, -33], [-3, -30], [3, -30], [0, -34]],
  ruff: [[-8, -34], [8, -34], [-3, -33], [4, -33], [0, -36]],
  apron: [[-6, -2], [6, -1], [-2, 1], [3, -3], [0, -25]],
  ribbon: [[-6, -34], [6, -34], [-3, -26], [4, -25], [0, -33]]
});

/** @param {Ctx} ctx @param {string} id @param {readonly string[]} marks */
function flecks(ctx, id, marks) {
  marks.forEach((mark, i) => {
    const [dx, dy] = SPOTS[id][i % SPOTS[id].length];
    if (!FLECK[mark]) return;
    ctx.fillStyle = FLECK[mark];
    ctx.strokeStyle = 'rgba(40, 30, 24, 0.45)';
    ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.arc(dx, dy, mark === 'flour' ? 1.7 : 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

/** @type {Readonly<Record<string, (ctx: Ctx, t: number) => void>>} */
const WORN = Object.freeze({
  strap(ctx) {
    ctx.lineCap = 'butt';
    ctx.strokeStyle = CUT.strap[1];
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(11, -8); ctx.stroke();
    ctx.strokeStyle = CUT.strap[0];
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = CUT.strap[2];
    ctx.strokeStyle = CUT.strap[1];
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.rect(-3.4, -24.6, 7, 6.4); ctx.fill(); ctx.stroke();
  },
  waistcoat(ctx) {
    ctx.fillStyle = CUT.waistcoat[0];
    ctx.strokeStyle = CUT.waistcoat[2];
    ctx.lineWidth = 1.3;
    [-1, 1].forEach((s) => {
      ctx.beginPath(); ctx.moveTo(s * 11, -33); ctx.lineTo(s * 5, -34); ctx.lineTo(s * 1.2, -20); ctx.lineTo(s * 2.4, -7); ctx.lineTo(s * 6, -4); ctx.lineTo(s * 12, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = '#f2c14e';
    [-18, -13].forEach((y) => { ctx.beginPath(); ctx.arc(3.4, y, 1.1, 0, Math.PI * 2); ctx.fill(); });
  },
  collar(ctx) {
    ctx.fillStyle = CUT.collar[0];
    ctx.strokeStyle = CUT.collar[1];
    ctx.lineWidth = 1.1;
    [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(0, -35.5); ctx.lineTo(s * 9, -36); ctx.lineTo(s * 10, -30); ctx.lineTo(s * 4.5, -26.5); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = CUT.collar[2];
    ctx.beginPath(); ctx.arc(0, -30.5, 1.9, 0, Math.PI * 2); ctx.fill();
  },
  ruff(ctx) {
    ctx.fillStyle = CUT.ruff[0];
    ctx.strokeStyle = CUT.ruff[1];
    ctx.lineWidth = 0.9;
    for (let i = -3; i <= 3; i += 1) { ctx.beginPath(); ctx.ellipse(i * 3.7, -34 + Math.abs(i) * 0.5, 2.9, 4.1, i * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  },
  apron(ctx) {
    ctx.strokeStyle = CUT.apron[1];
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-5, -27); ctx.lineTo(-3, -34.5); ctx.moveTo(5, -27); ctx.lineTo(3, -34.5); ctx.stroke();
    ctx.fillStyle = CUT.apron[0];
    ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(6, -28); ctx.lineTo(7, -20); ctx.lineTo(11, -19); ctx.quadraticCurveTo(13, -4, 11, 5); ctx.quadraticCurveTo(0, 8, -11, 5); ctx.quadraticCurveTo(-13, -4, -11, -19); ctx.lineTo(-7, -20); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CUT.apron[2];
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-11, -19); ctx.lineTo(11, -19); ctx.moveTo(-11.6, 1.4); ctx.quadraticCurveTo(0, 4.4, 11.6, 1.4); ctx.stroke();
  },
  ribbon(ctx, t) {
    const sway = Math.sin(t * 3) * 1.4;
    ctx.fillStyle = CUT.ribbon[0];
    ctx.strokeStyle = CUT.ribbon[1];
    ctx.lineWidth = 1;
    [-1, 1].forEach((s) => {
      ctx.beginPath(); ctx.moveTo(0, -32.5); ctx.quadraticCurveTo(s * 9, -41, s * 10, -34); ctx.quadraticCurveTo(s * 9, -28, 0, -32.5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(s * 7 + sway, -20); ctx.lineTo(s * 3.6 + sway, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = CUT.ribbon[2];
    ctx.beginPath(); ctx.arc(0, -32.4, 2, 0, Math.PI * 2); ctx.fill();
  }
});

/**
 * A garment on someone, in their own space: feet near (x, y + 16), head at y - 44.
 * @param {Ctx} ctx @param {string} id @param {number} x @param {number} y @param {{ marks?: readonly string[], t?: number }} [how]
 */
export function drawWorn(ctx, id, x, y, { marks = [], t = 0 } = {}) {
  const draw = WORN[id];
  if (!draw) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.setLineDash([]);
  draw(ctx, t);
  flecks(ctx, id, marks);
  ctx.restore();
}

/**
 * A garment folded over a forearm, for the figure in plain lines: a small cloth, and the one thing that says which.
 * @param {Ctx} ctx @param {string} id @param {number} x @param {number} y the middle of the forearm @param {{ marks?: readonly string[] }} [how]
 */
export function drawFolded(ctx, id, x, y, { marks = [] } = {}) {
  const cut = CUT[id];
  if (!cut) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.setLineDash([]);
  ctx.fillStyle = cut[0];
  ctx.strokeStyle = cut[1];
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-5.4, -2); ctx.quadraticCurveTo(0, -4.6, 5.4, -2); ctx.lineTo(5, 9.5); ctx.quadraticCurveTo(0, 7.6, -5, 9.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cut[2];
  if (id === 'strap') ctx.fillRect(-1.9, 2, 3.8, 3.6);
  else if (id === 'waistcoat') { [1, 4.4].forEach((dy) => { ctx.beginPath(); ctx.arc(1.6, dy, 0.95, 0, Math.PI * 2); ctx.fill(); }); }
  else if (id === 'ruff') { ctx.fillStyle = cut[0]; [-4, -1.3, 1.4, 4].forEach((dx) => { ctx.beginPath(); ctx.arc(dx, 9.4, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }); }
  else if (id === 'apron') ctx.fillRect(-5, 0.4, 10, 1.5);
  else { ctx.beginPath(); ctx.arc(0, 2.4, 1.7, 0, Math.PI * 2); ctx.fill(); }
  marks.slice(-3).forEach((mark, i) => { if (FLECK[mark]) { ctx.fillStyle = FLECK[mark]; ctx.beginPath(); ctx.arc(-3 + i * 3, 6.6 - (i % 2) * 2, 1, 0, Math.PI * 2); ctx.fill(); } });
  ctx.restore();
}
