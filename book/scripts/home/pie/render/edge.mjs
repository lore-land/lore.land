/**
 * pie/render/edge.mjs — the heart at the carrier's feet, and the edge of a spill.
 *
 * The heart (heart.mjs) is a thin gold arc round the carrier's feet, as long as they are content. When the pie
 * teeters, the lanes darken at their edges, a ring runs down round the pie as the moment does, and the lanes' own
 * CATCH mark shows which way to step. Under reduced motion nothing pulses; the ring stays.
 */

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {any} run
 * @param {{ colors: any, mix: (a: string, b: string, t: number) => string, W: number, H: number, board: any, reduced?: { matches: boolean } | null, maxTeeter: number, edgeCoolMax?: number, song?: boolean }} paint
 */
/* Every colour here comes from the board's own palette (record.mjs palette(), set by the cover and Setup › Board ›
 * Palette), so the edge reads on dawn paper and lantern night alike: the warning is the hearth, its words are the
 * hearth taken toward the ink, and their halo is the paper. */
const rgba = (/** @type {string} */ rgb, /** @type {number} */ a) => rgb.replace(/^rgb\(/, 'rgba(').replace(/\)$/, `, ${a})`);

export function drawEdge(ctx, run, { colors, mix, W, H, board, reduced, maxTeeter, edgeCoolMax = 9, song = false }) {
  if (!run) return;
  // A song carry's phrase (timing.mjs): eight places under the feet, gold on the beat, teal on the and, hollow if loose.
  if (song) {
    const moves = run.phrase || [];
    ctx.save();
    for (let i = 0; i < 8; i += 1) {
      const x = run.x - 31.5 + i * 9;
      const y = run.y + 50;
      const g = moves[i];
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      if (g === 'on') { ctx.fillStyle = colors.gold; ctx.fill(); }
      else if (g === 'and') { ctx.fillStyle = mix(colors.accent, colors.paper, 0.15); ctx.fill(); }
      else { ctx.strokeStyle = mix(colors.ink, colors.paper, g === 'loose' ? 0.25 : 0.6); ctx.lineWidth = 1; ctx.stroke(); }
    }
    ctx.restore();
  }
  const still = Boolean(reduced?.matches);
  const heart = Math.max(0, Math.min(1, run.heart ?? 0.5));
  ctx.save();
  // The heart: an arc round the feet, from the left, as far as they are content.
  ctx.strokeStyle = mix(colors.gold, colors.hearth, 1 - heart);
  ctx.globalAlpha = 0.35 + heart * 0.45;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(run.x, run.y + 34, 22, 7, 0, Math.PI, Math.PI + Math.PI * 2 * Math.max(0.04, heart));
  ctx.stroke();
  // Edge cooldown recovery arc: quiet dashed band showing when the spill-edge catch is ready again.
  if ((run.edgeCool || 0) > 0.05 && !run.teeter && edgeCoolMax > 0) {
    const ready = Math.max(0, Math.min(1, 1 - run.edgeCool / edgeCoolMax));
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = mix(colors.accent, colors.paper, 0.22);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(run.x, run.y + 34, 27, 9.5, 0, Math.PI, Math.PI + Math.PI * 2 * Math.max(0.05, ready));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  const edge = run.teeter;
  if (!edge) return;
  const left = Math.max(0, edge.t / Math.max(0.01, maxTeeter));
  const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(run.t * 26);
  const side = Math.sign(run.tiltDir || 0);
  ctx.save();
  // Quiet background track under the draining edge ring for legibility on busy roads.
  ctx.strokeStyle = rgba(colors.paper, 0.58);
  ctx.lineWidth = 5.6;
  ctx.beginPath(); ctx.arc(run.x, run.y - 18, 30, 0, Math.PI * 2); ctx.stroke();
  // The moment, running down, round the pie.
  ctx.strokeStyle = mix(colors.gold, colors.hearth, 1 - left);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(run.x, run.y - 18, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
  // Peripheral directional chevron on the leaning side so the catch direction reads instantly.
  if (side !== 0) {
    const shift = still ? 0 : pulse * 2.4;
    const ax = run.x + side * (38 + shift);
    const ay = run.y - 18;
    ctx.strokeStyle = colors.paper;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(ax - side * 5, ay - 6); ctx.lineTo(ax + side * 2, ay); ctx.lineTo(ax - side * 5, ay + 6);
    ctx.stroke();
    ctx.strokeStyle = mix(colors.gold, colors.hearth, 1 - left);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ax - side * 5, ay - 6); ctx.lineTo(ax + side * 2, ay); ctx.lineTo(ax - side * 5, ay + 6);
    ctx.stroke();
  }
  // The way to step is the lanes' own CATCH mark, already drawn on the side the pie leans.
  ctx.font = '800 11px "JetBrainsMono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.paper;
  const labelX = Math.max(68, Math.min(W - 68, run.x));
  const label = side > 0 ? 'STEP/TAP RIGHT →' : '← STEP/TAP LEFT';
  ctx.strokeText(label, labelX, run.y - 66);
  ctx.fillStyle = mix(colors.hearth, colors.ink, 0.35);
  ctx.fillText(label, labelX, run.y - 66);
  ctx.restore();
}

/**
 * The lanes darkening at their edges while the pie teeters: drawn under the road's words (drawRoadWords), so the
 * lane caption keeps its contrast on every palette.
 * @param {CanvasRenderingContext2D} ctx @param {any} run
 * @param {{ colors: any, W: number, H: number, board: any, reduced?: { matches: boolean } | null }} paint
 */
export function drawEdgeShade(ctx, run, { colors, W, H, board, reduced }) {
  if (!run?.teeter) return;
  const pulse = reduced?.matches ? 0.5 : 0.5 + 0.5 * Math.sin(run.t * 26);
  ctx.save();
  const g = ctx.createRadialGradient(run.x, run.y - 40, 60, run.x, run.y - 40, Math.max(W, H) * 0.75);
  g.addColorStop(0, rgba(colors.hearth, 0));
  g.addColorStop(1, rgba(colors.hearth, 0.24 + 0.12 * pulse));
  ctx.fillStyle = g;
  ctx.fillRect(board.x0, board.y0, board.w, board.h);
  ctx.restore();
}
