// @ts-check
/**
 * pie/render/bubbles.mjs — speech, thought and action bubbles over the lanes' characters and animals.
 *
 * Bubbles are how the game's insides show on the road without numbers: a clown *thinks* of the kind of slice it
 * wants, a bee thinks of the sapling it is flying to, the carrier thinks of the bowl a recipe is being caught into, a
 * neighbour thinks of her loaf. A thought bubble is a want or a memory; an action bubble is a deed done (a burst,
 * for a honk or a mimed pane); a speech bubble is said aloud, and only with words the book already chose (no line
 * is made up here, and a mime never has one).
 *
 * Each bubble stands on the page's paper (raised(), so it reads on any board) and holds either a few words or a
 * small drawn glyph.
 */
import { raised } from '../sim/record.mjs';

/** @typedef {'thought' | 'speech' | 'action'} BubbleKind */
/** @typedef {'loaf' | 'heart' | 'note' | 'pane' | 'hourglass' | 'crumb'} Glyph */

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, kind: BubbleKind, text?: string, glyph?: Glyph, width?: number,
 *   colors: Record<string, string>, alpha?: number, draw?: (cx: number, cy: number) => void }} b
 *   x, y: the point the bubble belongs to (a head); the bubble floats above it. draw: paint the inside oneself.
 * @returns {{ left: number, top: number, w: number, h: number }} where the bubble's body is, for laying out around it
 */
export function drawBubble(ctx, { x, y, kind, text = '', glyph, width, colors, alpha = 1, draw }) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = kind === 'action' ? '800 10px "JetBrainsMono", ui-monospace, monospace' : '700 11px Georgia, serif';
  const inner = width ?? (text ? Math.ceil(ctx.measureText(text).width) : 14);
  const w = inner + 12;
  const h = 18;
  const left = x - w / 2;
  const top = y - h - (kind === 'thought' ? 12 : 8);
  const ground = raised(colors, 0.15);
  const line = colors.ink || '#2a2026';
  ctx.fillStyle = ground;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.1;
  if (kind === 'action') {
    // A burst: points all round, for a thing done rather than said.
    const cx = x; const cy = top + h / 2; const rx = w / 2 + 3; const ry = h / 2 + 3; const n = 14;
    ctx.beginPath();
    for (let i = 0; i <= n * 2; i += 1) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const k = i % 2 ? 0.78 : 1;
      const px = cx + Math.cos(a) * rx * k; const py = cy + Math.sin(a) * ry * k;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.roundRect(left, top, w, h, kind === 'thought' ? 9 : 5); ctx.fill(); ctx.stroke();
    if (kind === 'speech') {
      // A tail to the one speaking.
      ctx.beginPath(); ctx.moveTo(x - 4, top + h - 0.5); ctx.lineTo(x, y - 2); ctx.lineTo(x + 3, top + h - 0.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, top + h); ctx.lineTo(x, y - 2); ctx.lineTo(x + 3, top + h); ctx.stroke();
    } else {
      // Thought: two small rounds rising from the head.
      [[x - 2, y - 3, 1.8], [x - 4, top + h + 5, 2.8]].forEach(([bx, by, r]) => { ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    }
  }
  const cx = x; const cy = top + h / 2;
  if (draw) draw(cx, cy);
  else if (glyph) drawGlyph(ctx, glyph, cx, cy, colors);
  else if (text) {
    ctx.fillStyle = line;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
  }
  ctx.restore();
  return { left, top, w, h };
}

/**
 * Small drawn glyphs for what a bubble holds, so none depends on a font having the right character.
 * @param {CanvasRenderingContext2D} ctx @param {Glyph} glyph @param {number} x @param {number} y
 * @param {Record<string, string>} colors
 */
export function drawGlyph(ctx, glyph, x, y, colors) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#2a2026';
  if (glyph === 'loaf') {
    ctx.fillStyle = '#c98a3e';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 6.5, 4, 0, Math.PI, 0); ctx.lineTo(x + 6.5, y + 3); ctx.lineTo(x - 6.5, y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f3d9a8';
    [-3, 0, 3].forEach((d) => { ctx.beginPath(); ctx.moveTo(x + d - 1, y - 1); ctx.lineTo(x + d + 1, y - 2.5); ctx.stroke(); });
  } else if (glyph === 'heart') {
    ctx.fillStyle = '#d6473e';
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.bezierCurveTo(x - 7, y - 1, x - 3, y - 6, x, y - 2.5); ctx.bezierCurveTo(x + 3, y - 6, x + 7, y - 1, x, y + 4); ctx.fill();
  } else if (glyph === 'note') {
    ctx.fillStyle = '#2a2026';
    ctx.beginPath(); ctx.ellipse(x - 2, y + 2.5, 2.4, 1.7, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 0.3, y + 2); ctx.lineTo(x + 0.3, y - 5); ctx.quadraticCurveTo(x + 3.5, y - 3.5, x + 4, y - 1); ctx.stroke();
  } else if (glyph === 'pane') {
    // A pane mimed in the air: four corners, nothing between them.
    ctx.strokeStyle = 'rgba(90, 120, 150, 0.95)';
    ctx.lineWidth = 1.3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(x + sx * 5, y + sy * 2); ctx.lineTo(x + sx * 5, y + sy * 5); ctx.lineTo(x + sx * 2, y + sy * 5); ctx.stroke();
    });
  } else if (glyph === 'hourglass') {
    ctx.fillStyle = mixGold(colors);
    ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.lineTo(x + 4, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 4, y + 5); ctx.lineTo(x - 4, y + 5); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (glyph === 'crumb') {
    ctx.fillStyle = '#e0a95a';
    ctx.beginPath(); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x + 1, y - 4); ctx.lineTo(x + 4, y + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

const mixGold = (/** @type {Record<string, string>} */ colors) => colors.gold || '#d9a441';

/**
 * Who has a bubble now, and what is in it: the things ahead of the carrier that have something inside to show,
 * nearest first, at most `limit`. Pure, so what each character shows can be tested without a canvas.
 *   a satisfied clown, briefly, says the word it was given (one the book already uses: WAP!, Again!, Ha!);
 *   a neighbour with bread thinks of her loaf, or, once she has shared with you (this carry or any before), of you;
 *   a mime, while its pane is still up beside it, mimes the pane (an action, never a word);
 *   a beaver thinks of the time it keeps, which it lends.
 * @param {Array<Record<string, any>>} things @param {{ y: number }} carrier
 * @param {{ limit?: number, neighbourKnown?: boolean }} [opts]
 * @returns {Array<{ thing: Record<string, any>, kind: BubbleKind, glyph?: Glyph, text?: string }>}
 */
export function bubblesOf(things, carrier, { limit = 4, neighbourKnown = false } = {}) {
  /** @type {Array<{ thing: Record<string, any>, kind: BubbleKind, glyph?: Glyph, text?: string }>} */
  const out = [];
  for (const thing of things) {
    const ahead = carrier.y - thing.y;
    if (thing.kind === 'clown' && thing.wapped && thing.said && (thing.wapT || 0) < 1) out.push({ thing, kind: 'speech', text: thing.said });
    if (ahead < 40 || ahead > 420 || thing.wapped) continue;
    if (thing.kind === 'bread_neighbor') out.push({ thing, kind: 'thought', glyph: thing.shared || neighbourKnown ? 'heart' : thing.loaf ? 'loaf' : 'crumb' });
    else if (thing.kind === 'mime' && things.some((w) => w.kind === 'mimewall' && !w.shattered && !w.wapped && Math.abs(w.y - thing.y) < 30)) out.push({ thing, kind: 'action', glyph: 'pane' });
    else if (thing.kind === 'beaver') out.push({ thing, kind: 'thought', glyph: 'hourglass' });
  }
  return out.sort((a, b) => (carrier.y - a.thing.y) - (carrier.y - b.thing.y)).slice(0, limit);
}
