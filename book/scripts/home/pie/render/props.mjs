// @ts-check
/**
 * pie/render/props.mjs — things on the road built from their materials (materials.mjs), and the frames wonders stand in.
 *
 * These are the shapes that had come out as boxes: a rented throne that was a gold tablet with a word on it, a long
 * table that was a row of white panels, a flour bag that was a rounded rectangle, a switch that was a dark one, and an
 * antique in a pale window with a dial in it. Each has the outline of what it is now: a throne has a tall back and
 * arms, a table is one cloth with places laid along it, a sack is tied at the neck, a switch is a lever, and an antique
 * stands under a glass bell.
 */
import { materialOf, shine, solid } from './materials.mjs';

/** @typedef {CanvasRenderingContext2D} Ctx */

/* ─── The frames a wonder stands in, by its kind ─── */

/** The outline of a kind's frame. The seal, the sigil and the name are drawn over it. @param {Ctx} ctx @param {string} kind @param {number} x @param {number} y */
export function medallionPath(ctx, kind, x, y) {
  ctx.beginPath();
  switch (kind) {
    case 'antique':
      // A glass bell on a plinth: something old, kept from the dust.
      ctx.moveTo(x - 12, y + 9); ctx.lineTo(x - 12, y - 4);
      ctx.arc(x, y - 4, 12, Math.PI, 0);
      ctx.lineTo(x + 12, y + 9); ctx.lineTo(x + 16, y + 9); ctx.lineTo(x + 16, y + 14); ctx.lineTo(x - 16, y + 14); ctx.lineTo(x - 16, y + 9);
      ctx.closePath();
      break;
    case 'artifact': ctx.moveTo(x - 14, y - 10); ctx.lineTo(x + 8, y - 10); ctx.lineTo(x + 16, y); ctx.lineTo(x + 8, y + 10); ctx.lineTo(x - 14, y + 10); ctx.closePath(); break;
    case 'contrivance':
      for (let i = 0; i < 20; i += 1) {
        const a = (i / 20) * Math.PI * 2;
        const r = i % 2 ? 11.5 : 15;
        if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.closePath();
      break;
    case 'bracework':
      // A brace on either side, each with its point outward.
      ctx.moveTo(x - 4, y - 14);
      ctx.quadraticCurveTo(x - 11, y - 14, x - 11, y - 8); ctx.quadraticCurveTo(x - 11, y - 1, x - 17, y);
      ctx.quadraticCurveTo(x - 11, y + 1, x - 11, y + 8); ctx.quadraticCurveTo(x - 11, y + 14, x - 4, y + 14);
      ctx.lineTo(x + 4, y + 14);
      ctx.quadraticCurveTo(x + 11, y + 14, x + 11, y + 8); ctx.quadraticCurveTo(x + 11, y + 1, x + 17, y);
      ctx.quadraticCurveTo(x + 11, y - 1, x + 11, y - 8); ctx.quadraticCurveTo(x + 11, y - 14, x + 4, y - 14);
      ctx.closePath();
      break;
    case 'saying': ctx.moveTo(x - 17, y - 8); ctx.lineTo(x + 17, y - 8); ctx.lineTo(x + 13, y); ctx.lineTo(x + 17, y + 8); ctx.lineTo(x - 17, y + 8); ctx.lineTo(x - 13, y); ctx.closePath(); break;
    default: ctx.arc(x, y, 13, 0, Math.PI * 2);
  }
}

/** What is on the frame besides its outline. @param {Ctx} ctx @param {string} kind @param {number} x @param {number} y @param {{ gold: string }} colors */
export function dressMedallion(ctx, kind, x, y, colors) {
  ctx.save();
  ctx.lineCap = 'round';
  if (kind === 'antique') {
    ctx.fillStyle = colors.gold;
    ctx.fillRect(x - 15, y + 10, 30, 3.4);
    ctx.beginPath(); ctx.arc(x, y - 18.4, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x, y - 4, 9, Math.PI * 1.06, Math.PI * 1.4); ctx.stroke();
  } else if (kind === 'artifact') {
    ctx.strokeStyle = colors.gold;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x + 11.4, y); ctx.quadraticCurveTo(x + 18, y - 4, x + 19, y - 11); ctx.stroke();
    ctx.fillStyle = colors.gold;
    ctx.beginPath(); ctx.arc(x + 10.6, y, 1.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Where a kind's seal and its name sit in its frame. @param {string} kind */
export const seatOf = (kind) => (kind === 'antique' ? { seal: -1.5, label: -29 } : kind === 'artifact' ? { seal: 0, label: -23, dx: -3 } : { seal: 0, label: -23 });

/* ─── The props ─── */

/** @type {Readonly<Record<string, (ctx: Ctx, thing: any, helpers: any) => void>>} */
export const PROPS = Object.freeze({
  throne(ctx, { x, y }) {
    const back = (/** @type {number} */ k) => (/** @type {Ctx} */ c) => {
      c.moveTo(x - 11 * k, y + 3); c.lineTo(x - 12 * k, y - 13);
      c.quadraticCurveTo(x - 9 * k, y - 14 - 11 * k, x, y - 15 - 12 * k);
      c.quadraticCurveTo(x + 9 * k, y - 14 - 11 * k, x + 12 * k, y - 13); c.lineTo(x + 11 * k, y + 3);
      c.closePath();
    };
    // Pine legs, then gilt over them, then what it is upholstered in.
    solid(ctx, 'wood', [x - 13, y + 7, 26, 10], (c) => { c.rect(x - 13, y + 7, 4, 9); c.rect(x + 9, y + 7, 4, 9); }, { line: 1 });
    solid(ctx, 'gilt', [x - 12, y - 27, 24, 30], back(1), { stands: 'tall' });
    ctx.fillStyle = '#8a3a3a';
    ctx.beginPath(); back(0.68)(ctx); ctx.fill();
    ctx.fillStyle = 'rgba(247, 221, 146, 0.75)';
    [[-3.6, -13], [3.6, -13], [0, -6]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, 0.9, 0, Math.PI * 2); ctx.fill(); });
    solid(ctx, 'gilt', [x - 16, y - 4, 32, 12], (c) => {
      c.roundRect(x - 17, y - 5, 6, 11, 2); c.roundRect(x + 11, y - 5, 6, 11, 2); c.roundRect(x - 15, y + 2, 30, 6, 2);
    }, { line: 1.3 });
    [-11, 0, 11].forEach((dx, i) => { const top = i === 1 ? -29 : -17; solid(ctx, 'gilt', [x + dx - 2.4, y + top - 2.4, 5, 5], (c) => { c.arc(x + dx, y + top, 2.4, 0, Math.PI * 2); }, { line: 0.9 }); });
    // A scratch, and the pine under it; and the hire ticket, on a string.
    ctx.strokeStyle = materialOf('wood').body;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 9.6, y - 11); ctx.lineTo(x - 8.6, y - 4); ctx.stroke();
    ctx.strokeStyle = '#3a2a14';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x + 15, y + 1); ctx.lineTo(x + 19, y + 7); ctx.stroke();
    ctx.save();
    ctx.translate(x + 20, y + 11);
    ctx.rotate(0.28);
    solid(ctx, 'paper', [-4.5, -5, 9, 10], (c) => { c.moveTo(-3, -5); c.lineTo(3, -5); c.lineTo(4.4, -2.6); c.lineTo(4.4, 5); c.lineTo(-4.4, 5); c.lineTo(-4.4, -2.6); c.closePath(); }, { line: 0.8 });
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-2.6, -0.8, 5.2, 1.1);
    ctx.fillRect(-2.6, 1.8, 3.4, 1.1);
    ctx.restore();
  },

  sack(ctx, thing) {
    const { x, y } = thing;
    if (thing.floured) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(255, 252, 243, 0.7)';
    ctx.beginPath(); ctx.ellipse(x, y + 15, 25, 4, 0, 0, Math.PI * 2); ctx.fill();
    solid(ctx, 'cloth', [x - 22, y - 14, 44, 32], (c) => {
      c.moveTo(x - 17, y + 16);
      c.bezierCurveTo(x - 27, y + 12, x - 23, y - 5, x - 6, y - 11);
      c.lineTo(x + 6, y - 11);
      c.bezierCurveTo(x + 23, y - 5, x + 27, y + 12, x + 17, y + 16);
      c.quadraticCurveTo(x, y + 19, x - 17, y + 16);
      c.closePath();
    });
    // The neck above its cord, open like a ruffle.
    solid(ctx, 'cloth', [x - 10, y - 21, 20, 10], (c) => {
      c.moveTo(x - 5, y - 11); c.lineTo(x - 10, y - 19); c.quadraticCurveTo(x - 6, y - 17.4, x - 4, y - 21);
      c.quadraticCurveTo(x, y - 17.6, x + 4, y - 21); c.quadraticCurveTo(x + 6, y - 17.4, x + 10, y - 19); c.lineTo(x + 5, y - 11);
      c.closePath();
    });
    ctx.strokeStyle = '#7a4a1c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 11.4); ctx.lineTo(x + 6, y - 11.4); ctx.stroke();
    // Folds, and an ear of wheat in place of a word.
    ctx.strokeStyle = 'rgba(143, 127, 88, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 9); ctx.quadraticCurveTo(x - 13, y - 3, x - 15, y + 5);
    ctx.moveTo(x + 4, y - 9); ctx.quadraticCurveTo(x + 13, y - 3, x + 15, y + 5);
    ctx.stroke();
    ctx.strokeStyle = '#9a6a24';
    ctx.fillStyle = '#c4922e';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(x, y + 13); ctx.lineTo(x, y - 3); ctx.stroke();
    [[-3, 6, -0.7], [3, 6, 0.7], [-3, 1.5, -0.7], [3, 1.5, 0.7], [0, -4, 0]].forEach(([dx, dy, a]) => { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 1.7, 3.1, a, 0, Math.PI * 2); ctx.fill(); });
  },

  switch(ctx, thing) {
    const { x, y } = thing;
    if (thing.wapped) ctx.globalAlpha = Math.max(0, 1 - thing.wapT * 1.5);
    const over = thing.wapped ? -1 : 1;
    // A lever in a cast foot, thrown over to the side it is on.
    solid(ctx, 'iron', [x - 15, y + 1, 30, 12], (c) => { c.moveTo(x - 9, y + 1); c.lineTo(x + 9, y + 1); c.lineTo(x + 15, y + 12); c.lineTo(x - 15, y + 12); c.closePath(); });
    ctx.strokeStyle = materialOf('iron').edge;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + over * 9, y - 15); ctx.stroke();
    ctx.strokeStyle = materialOf('iron').light;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = materialOf('iron').shade;
    ctx.beginPath(); ctx.arc(x, y + 2, 5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = thing.wapped ? '#6d675e' : '#d6473e';
    ctx.strokeStyle = '#5a1512';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x + over * 9.6, y - 16.4, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath(); ctx.arc(x + over * 9.6 - 1.6, y - 18, 1.4, 0, Math.PI * 2); ctx.fill();
  },

  grate(ctx, thing, { run, reduced }) {
    const { x, y } = thing;
    const glow = thing.warmed ? 0.25 : reduced?.matches ? 0.8 : 0.72 + Math.sin((run?.t || 0) * 5 + x) * 0.16;
    // Round and flat, set in the road, with the heat under it.
    const heat = ctx.createRadialGradient(x, y, 2, x, y, 34);
    heat.addColorStop(0, `rgba(255, 176, 84, ${0.42 * glow})`);
    heat.addColorStop(1, 'rgba(255, 176, 84, 0)');
    ctx.fillStyle = heat;
    ctx.beginPath(); ctx.ellipse(x, y, 34, 17, 0, 0, Math.PI * 2); ctx.fill();
    solid(ctx, 'iron', [x - 25, y - 10, 50, 20], (c) => { c.ellipse(x, y, 25, 10.5, 0, 0, Math.PI * 2); }, { line: 1.2 });
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, 21, 7.8, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = `rgba(255, ${Math.round(140 + 60 * glow)}, 70, ${0.35 + 0.6 * glow})`;
    ctx.fillRect(x - 22, y - 9, 44, 18);
    ctx.strokeStyle = materialOf('iron').body;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = -3; i <= 3; i += 1) { ctx.moveTo(x + i * 6, y - 9); ctx.quadraticCurveTo(x + i * 7, y, x + i * 6, y + 9); }
    ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y);
    ctx.stroke();
    // Where somebody set a pie tin down, half on the bars and half on the rim (Chapter 21).
    ctx.restore();
    ctx.strokeStyle = 'rgba(214, 238, 244, 0.8)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(x + 10, y + 2.6, 11.5, 5, 0, 0, Math.PI * 2); ctx.stroke();
    if (!thing.warmed && !reduced?.matches) {
      ctx.strokeStyle = 'rgba(255, 226, 170, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      [-9, 0, 9].forEach((dx, i) => { const w = Math.sin((run?.t || 0) * 4 + i * 2) * 2.4; ctx.moveTo(x + dx, y - 9); ctx.quadraticCurveTo(x + dx + w, y - 15, x + dx - w, y - 21); });
      ctx.stroke();
    }
  },
  /* A season's place, set by the road for the one who is coming (pie-seasons.mjs). After its season it is fainter, and
   * the cup has gone cold. */
  place(ctx, thing, { run, reduced, colors }) {
    const { x, y } = thing;
    if (thing.met) {
      ctx.fillStyle = 'rgba(196, 146, 46, 0.34)';
      ctx.beginPath(); ctx.ellipse(x, y + 3, 31, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (thing.faint) ctx.globalAlpha *= 0.62;
    setPlace(ctx, x, y, { band: colors?.berry, warm: !thing.faint, t: reduced?.matches ? null : run?.t || 0 });
  },
  /* The crown that came loose from the blackthorn (Chapter 11): grey paper, ribbed and turreted and very fine, hollow,
   * and still occupied. The tenants trickle out of it toward whatever is sweet. */
  wasps(ctx, thing, { run, reduced }) {
    const { x, y } = thing;
    const t = reduced?.matches ? 0 : run?.t || 0;
    const comb = materialOf('swarm');
    // The far side of it, and the dark inside: it is hollow.
    ctx.fillStyle = comb.shade;
    ctx.strokeStyle = comb.edge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 1); ctx.lineTo(x - 10.5, y - 8.5); ctx.lineTo(x - 5, y - 3); ctx.lineTo(x - 3.6, y - 10.5); ctx.lineTo(x, y - 3.4);
    ctx.lineTo(x + 3.6, y - 10.5); ctx.lineTo(x + 5, y - 3); ctx.lineTo(x + 10.5, y - 8.5); ctx.lineTo(x + 13, y - 1); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2f2a20';
    ctx.beginPath(); ctx.ellipse(x, y - 0.4, 13, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    // The near side: a band with five turrets, one sheet of paper laid over another.
    const front = (/** @type {CanvasRenderingContext2D} */ c) => {
      c.moveTo(x - 12.4, y + 8);
      c.quadraticCurveTo(x, y + 12.4, x + 12.4, y + 8);
      c.lineTo(x + 14.6, y - 5.6);
      c.quadraticCurveTo(x + 11.6, y + 1.4, x + 9.4, y + 1.8);
      c.lineTo(x + 7, y - 5.4);
      c.quadraticCurveTo(x + 4.6, y + 2.6, x + 3, y + 2.8);
      c.lineTo(x, y - 6);
      c.lineTo(x - 3, y + 2.8);
      c.quadraticCurveTo(x - 4.6, y + 2.6, x - 7, y - 5.4);
      c.lineTo(x - 9.4, y + 1.8);
      c.quadraticCurveTo(x - 11.6, y + 1.4, x - 14.6, y - 5.6);
      c.closePath();
    };
    solid(ctx, 'swarm', [x - 15, y - 6, 30, 18], front, { stands: 'air' });
    ctx.save();
    ctx.beginPath(); front(ctx); ctx.clip();
    ctx.lineWidth = 0.9;
    [-4, -1.4, 1.2, 3.8, 6.4, 9].forEach((dy, i) => {
      ctx.strokeStyle = i % 2 ? 'rgba(255, 253, 244, 0.75)' : 'rgba(76, 70, 56, 0.5)';
      ctx.beginPath(); ctx.moveTo(x - 15, y + dy - 1.4); ctx.quadraticCurveTo(x, y + dy + 3.4, x + 15, y + dy - 1.4); ctx.stroke();
    });
    ctx.restore();
    // A turret ends in a bud of paper, and there are doors in the band.
    ctx.fillStyle = comb.body;
    ctx.strokeStyle = comb.edge;
    ctx.lineWidth = 0.8;
    [[-14.6, -6.6], [-7, -6.6], [0, -7.4], [7, -6.6], [14.6, -6.6]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#2f2a20';
    [[-6.4, 6.4], [0, 7.4], [6.4, 6.4]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 1.7, 1.3, 0, 0, Math.PI * 2); ctx.fill(); });
    // The tenants, one just leaving.
    [[-11, -15, 0], [1.5, -18, 1], [12, -14, 2]].forEach(([dx, dy, i]) => wasp(ctx, x + dx + Math.sin(t * 9 + i) * 2.6, y + dy + Math.cos(t * 7 + i) * 2.4, i === 1 ? 0.2 : i ? 0.5 : -0.5));
  }
});

/**
 * A place set for somebody: "a cloth, and a cup, and a plate, for the one who was coming" (Chapter 15). The cloth lies
 * corner to the road and the cup stands up off it with its handle out. It was all in one rounded box once, a round
 * window on the left and a panel on the right, and read as a microwave.
 * @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y
 * @param {{ band?: string, warm?: boolean, t?: number | null }} [how] warm: the cup steams. t: the clock, null to hold still
 */
export function setPlace(ctx, x, y, { band = '#3d8a8a', warm = false, t = null } = {}) {
  const corners = (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ k) => {
    c.moveTo(x - 26 * k, y + 3);
    c.quadraticCurveTo(x - 13 * k, y + 3 - 7.4 * k, x, y + 3 - 12.5 * k);
    c.quadraticCurveTo(x + 13 * k, y + 3 - 7.4 * k, x + 26 * k, y + 3);
    c.quadraticCurveTo(x + 13 * k, y + 3 + 7.4 * k, x, y + 3 + 12.5 * k);
    c.quadraticCurveTo(x - 13 * k, y + 3 + 7.4 * k, x - 26 * k, y + 3);
    c.closePath();
  };
  // The cloth, with a woven band inside its edge.
  ctx.lineCap = 'round';
  solid(ctx, 'cloth', [x - 26, y - 10, 52, 26], (c) => corners(c, 1), { line: 1 });
  ctx.strokeStyle = band;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); corners(ctx, 0.83); ctx.stroke();
  // The plate, round, with its rim and its well.
  const china = materialOf('paper');
  ctx.fillStyle = 'rgba(70, 52, 34, 0.24)';
  ctx.beginPath(); ctx.ellipse(x - 5, y + 5, 11.4, 6.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = china.edge;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x - 5.6, y + 3.4, 11, 6.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = band;
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(x - 5.6, y + 3.3, 9, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = china.body;
  ctx.beginPath(); ctx.ellipse(x - 5.6, y + 3.6, 6.4, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  // The cup, standing up, with its handle out.
  const gilt = materialOf('gilt');
  [[3.6, gilt.edge], [1.6, gilt.body]].forEach(([wide, tone]) => {
    ctx.strokeStyle = String(tone);
    ctx.lineWidth = Number(wide);
    ctx.beginPath(); ctx.arc(x + 18.4, y - 3.6, 3.7, -1.6, 1.7); ctx.stroke();
  });
  solid(ctx, 'gilt', [x + 7, y - 9.4, 11.6, 13], (c) => {
    c.moveTo(x + 7, y - 9);
    c.lineTo(x + 18.6, y - 9);
    c.quadraticCurveTo(x + 18.8, y - 0.6, x + 15.6, y + 3);
    c.quadraticCurveTo(x + 12.8, y + 4.6, x + 10, y + 3);
    c.quadraticCurveTo(x + 6.8, y - 0.6, x + 7, y - 9);
    c.closePath();
  }, { line: 1.1 });
  shine(ctx, 'gilt', x + 9.6, y - 3.8, 0.9, 3, 0.1);
  ctx.fillStyle = '#5a2f16';
  ctx.strokeStyle = gilt.light;
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(x + 12.8, y - 9, 5.7, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!warm) return;
  ctx.strokeStyle = 'rgba(255, 253, 246, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  [10.6, 15].forEach((dx, i) => { const w = t === null ? 1.6 : Math.sin(t * 2.2 + x + i * 2) * 2.2; ctx.moveTo(x + dx, y - 12.4); ctx.quadraticCurveTo(x + dx + w, y - 17, x + dx - w, y - 22.6); });
  ctx.stroke();
}

/** One crown-wasp, going the way it is turned. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} turn */
function wasp(ctx, x, y, turn) {
  const m = { body: '#d6bf4a', edge: '#2a261c' };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.strokeStyle = 'rgba(76, 70, 56, 0.5)';
  ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.ellipse(-3.4, -0.8, 3.4, 1.4, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(3.4, -0.8, 3.4, 1.4, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = m.edge;
  ctx.beginPath(); ctx.arc(0, -3.4, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = m.body;
  ctx.beginPath(); ctx.moveTo(-1.9, -2); ctx.quadraticCurveTo(-2.4, 1.6, 0, 5); ctx.quadraticCurveTo(2.4, 1.6, 1.9, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = m.edge;
  ctx.fillRect(-2, -0.9, 4, 1.1);
  ctx.fillRect(-1.6, 1.5, 3.2, 1.1);
  ctx.restore();
}

/**
 * The long table: one cloth along the lanes with places laid on it, and a gap where a chair is drawn out. It was a row
 * of white panels, one a lane.
 * @param {Ctx} ctx @param {any} thing @param {{ colors: any, LANES: number, LANE_W: number, laneX: (lane: number) => number }} at
 */
export function drawTable(ctx, thing, { colors, LANES, LANE_W, laneX }) {
  const top = thing.y - thing.h / 2;
  const drop = Math.min(12, thing.h * 0.34);
  const cloth = thing.h - drop;
  const runs = [[0, thing.gap], [thing.gap + 1, LANES]].filter(([a, b]) => b > a);
  runs.forEach(([a, b]) => {
    const x0 = a * LANE_W + (a === 0 ? -4 : 6);
    const x1 = b * LANE_W + (b === LANES ? 4 : -6);
    const w = x1 - x0;
    solid(ctx, 'wood', [x0, top, w, thing.h + 8], (c) => {
      [x0 + 8, x1 - 14].forEach((lx) => { if (lx > 0 && lx < LANES * LANE_W - 6) c.rect(lx, top + thing.h - 3, 6, 10); });
    }, { line: 1 });
    // The cloth's drop at the front, scalloped, then its top.
    solid(ctx, 'cloth', [x0, top + cloth - 4, w, drop + 6], (c) => {
      c.moveTo(x0, top + cloth - 4); c.lineTo(x1, top + cloth - 4); c.lineTo(x1, top + thing.h - 3);
      const n = Math.max(2, Math.round(w / 22));
      for (let i = n; i > 0; i -= 1) { const cx = x0 + ((i - 0.5) / n) * w; c.quadraticCurveTo(cx, top + thing.h + 4, x0 + ((i - 1) / n) * w, top + thing.h - 3); }
      c.closePath();
    }, { line: 1 });
    ctx.fillStyle = materialOf('cloth').light;
    ctx.strokeStyle = materialOf('cloth').edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x0, top, w, cloth, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = colors.berry;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0 + 3, top + cloth - 3.4); ctx.lineTo(x1 - 3, top + cloth - 3.4); ctx.stroke();
    ctx.globalAlpha /= 0.55;
    for (let lane = a; lane < b; lane += 1) {
      const cx = laneX(lane);
      const cy = top + cloth * 0.5;
      place(ctx, cx - (lane % 2 ? 14 : -14), cy);
      if (lane % 2) candle(ctx, cx + 22, cy);
      else jug(ctx, cx - 24, cy);
    }
  });
  // The second place, set for whoever is coming through (Chapter 15): drawn as the one by the road is, and faint, since
  // the way is open there.
  ctx.save();
  ctx.globalAlpha *= 0.5;
  setPlace(ctx, laneX(thing.gap), top + thing.h * 0.5 - 2, { band: colors.berry });
  ctx.restore();
}

/** A place laid: a plate seen a little from the front, a fork by it. @param {Ctx} ctx @param {number} x @param {number} y */
function place(ctx, x, y) {
  solid(ctx, 'paper', [x - 10, y - 5, 20, 10], (c) => { c.ellipse(x, y, 10.5, 5, 0, 0, Math.PI * 2); }, { line: 0.9 });
  ctx.fillStyle = 'rgba(212, 198, 164, 0.55)';
  ctx.beginPath(); ctx.ellipse(x, y + 0.3, 6.4, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8f98a6';
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(x - 14, y - 3.4); ctx.lineTo(x - 14, y + 3.6); ctx.moveTo(x + 14, y - 3.4); ctx.lineTo(x + 14, y + 3.6); ctx.stroke();
}
/** @param {Ctx} ctx @param {number} x @param {number} y */
function candle(ctx, x, y) {
  ctx.fillStyle = 'rgba(255, 214, 120, 0.35)';
  ctx.beginPath(); ctx.arc(x, y - 11, 7, 0, Math.PI * 2); ctx.fill();
  solid(ctx, 'brass', [x - 5, y, 10, 4], (c) => { c.ellipse(x, y + 2, 5, 1.9, 0, 0, Math.PI * 2); }, { line: 0.8 });
  ctx.fillStyle = '#fbf6ea';
  ctx.fillRect(x - 1.6, y - 8, 3.2, 10);
  ctx.fillStyle = '#f0a03c';
  ctx.beginPath(); ctx.ellipse(x, y - 11, 1.6, 3, 0, 0, Math.PI * 2); ctx.fill();
}
/** @param {Ctx} ctx @param {number} x @param {number} y */
function jug(ctx, x, y) {
  ctx.strokeStyle = materialOf('glass').edge;
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(x + 5, y - 3, 3, -1.2, 1.4); ctx.stroke();
  solid(ctx, 'glass', [x - 5, y - 9, 10, 13], (c) => { c.moveTo(x - 3, y - 9); c.lineTo(x + 4, y - 9); c.quadraticCurveTo(x + 6, y - 2, x + 4, y + 3); c.lineTo(x - 4, y + 3); c.quadraticCurveTo(x - 6, y - 2, x - 3, y - 9); c.closePath(); }, { line: 0.9 });
  shine(ctx, 'glass', x - 2.4, y - 4, 0.9, 2.6, 0.1);
}
