/**
 * pie/render/parcels.mjs — a parcel in the lanes and under the arm, a mime's page behind its pane, and Santa.
 *
 * Drawn in the game's own plain shapes. The pictures these stand for (the renders inside the parcels, the maker's
 * folios) are only ever shown in the caption and on the shelves, never on the board.
 */

/** A tied parcel, centred at 0, 0. @param {CanvasRenderingContext2D} ctx */
export function drawParcel(ctx, [paper, string], { s = 1, label = true, knots = 2 } = {}) {
  const w = 13 * s;
  const h = 10 * s;
  ctx.lineJoin = 'round';
  ctx.fillStyle = paper;
  ctx.strokeStyle = '#241c1a';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath(); ctx.roundRect(-w, -h, w * 2, h * 2, 2.4 * s); ctx.fill(); ctx.stroke();
  // The paper's fold, and the string: one turn gone for each knot gone.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath(); ctx.moveTo(-w, -h); ctx.lineTo(w, -h); ctx.lineTo(w * 0.5, -h * 0.35); ctx.lineTo(-w * 0.5, -h * 0.35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = string;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -h); ctx.lineTo(-2 * s, h);
  if (knots > 1) { ctx.moveTo(-w, 0); ctx.lineTo(w, 0); }
  ctx.stroke();
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -h); ctx.quadraticCurveTo(-9 * s, -h - 7 * s, -7.5 * s, -h + 0.5 * s);
  ctx.moveTo(-2 * s, -h); ctx.quadraticCurveTo(5 * s, -h - 7 * s, 4 * s, -h + 0.5 * s);
  ctx.stroke();
  if (label) {
    ctx.save();
    ctx.translate(6 * s, 4 * s);
    ctx.rotate(0.16);
    ctx.fillStyle = '#fbf6e8';
    ctx.strokeStyle = '#241c1a';
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath(); ctx.rect(-5 * s, -3.4 * s, 11 * s, 7 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(36, 28, 26, 0.7)';
    ctx.fillRect(-3.4 * s, -1.6 * s, 7.6 * s, 1.1 * s);
    ctx.fillRect(-3.4 * s, 0.6 * s, 5 * s, 1.1 * s);
    ctx.restore();
  }
}

/** The page behind a mime's pane, in the folio's own three colours: more of it painted the nearer it comes. */
export function drawPressedPage(ctx, thing, { t, near, reduced }) {
  const [wash, second, third] = thing.folio.paint;
  const { x, y } = thing;
  const done = thing.set ? 1 : Math.max(0.12, Math.min(1, near));
  ctx.save();
  ctx.translate(x, y - 2);
  ctx.fillStyle = '#f8f3e6';
  ctx.strokeStyle = '#2a2430';
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.rect(-14, -17, 28, 34); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.rect(-13, -16, 26, 32); ctx.clip();
  ctx.lineCap = 'round';
  // Strokes laid one under the other, each brush-wide; the last one is still being made.
  const strokes = [[wash, -12], [wash, -5], [second, 2], [wash, 8], [third, 14]];
  strokes.forEach(([colour, dy], i) => {
    const k = Math.max(0, Math.min(1, done * strokes.length - i));
    if (k <= 0) return;
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(-15, dy + 1.5); ctx.quadraticCurveTo(0, dy - 3, -15 + 31 * k, dy); ctx.stroke();
  });
  ctx.globalAlpha = 1;
  if (thing.set === 'cloudy') { ctx.fillStyle = 'rgba(244, 246, 248, 0.68)'; ctx.fillRect(-13, -16, 26, 32); }
  ctx.restore();
  // The glass over it: corners, and a light that crosses once as it sets clear.
  ctx.strokeStyle = thing.set === 'clear' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(150, 175, 200, 0.95)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(-18, -21, 36, 42, 3); ctx.stroke();
  if (thing.set === 'clear') {
    const k = reduced ? 0.4 : Math.min(1, (t - thing.setAt) / 0.7);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(-18, -21, 36, 42, 3); ctx.clip();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.75 * (1 - k * 0.6)})`;
    ctx.beginPath(); ctx.moveTo(-40 + 70 * k, -22); ctx.lineTo(-30 + 70 * k, -22); ctx.lineTo(-42 + 70 * k, 22); ctx.lineTo(-52 + 70 * k, 22); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The brush in a painting mime's glove, on the pane's side. */
export function drawBrush(ctx, thing, { t, reduced }) {
  const side = thing.facing || 1;
  const sway = reduced || thing.nodT > 0 ? 0 : Math.sin(t * 5 + thing.born) * 5;
  ctx.save();
  ctx.translate(thing.x + side * 15, thing.y - 8 + sway);
  ctx.rotate(side * 0.9);
  ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -5); ctx.stroke();
  ctx.fillStyle = thing.paints[0]; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(0, -8.5, 2.6, 4.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fbfbfd'; ctx.strokeStyle = '#3c4555';
  ctx.beginPath(); ctx.arc(0, 4, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Santa, while he is about (modules/guests.mjs): registered with cast.mjs registerCarrierRenderer. */
export function drawSanta(ctx, { x, y, pose, legs, head, stride }) {
  const swing = pose?.hemSwing ?? 0;
  legs('#231f22');
  ctx.strokeStyle = '#231f22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5 - (pose?.strideLeft ?? stride), y + 11); ctx.lineTo(x - 6 - (pose?.strideLeft ?? stride), y + 15);
  ctx.moveTo(x + 5 + (pose?.strideRight ?? stride), y + 11); ctx.lineTo(x + 6 + (pose?.strideRight ?? stride), y + 15);
  ctx.stroke();
  // The sack, over the shoulder.
  ctx.fillStyle = '#8a6a44'; ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - 9, y - 34); ctx.quadraticCurveTo(x - 27 - swing * 0.4, y - 34, x - 24 - swing * 0.4, y - 14); ctx.quadraticCurveTo(x - 20, y - 5, x - 10, y - 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Coat, hem, belt.
  ctx.fillStyle = '#a8352c';
  ctx.beginPath(); ctx.moveTo(x - 9, y - 35); ctx.quadraticCurveTo(x - 16, y - 18, x - 15 + swing * 0.2, y - 3); ctx.lineTo(x + 15 + swing * 0.2, y - 3); ctx.quadraticCurveTo(x + 16, y - 18, x + 9, y - 35); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fbf8f0';
  ctx.beginPath(); ctx.roundRect(x - 16 + swing * 0.2, y - 6, 32, 5, 2.5); ctx.fill();
  ctx.fillRect(x - 1.8, y - 32, 3.6, 26);
  ctx.fillStyle = '#231f22'; ctx.fillRect(x - 14, y - 18, 28, 4);
  ctx.strokeStyle = '#c4922e'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 3, y - 18.6, 6, 5.2);
  head('#e6b48e');
  // Beard and cap. The other hat floats clear of it.
  ctx.fillStyle = '#fbf8f0';
  ctx.beginPath(); ctx.moveTo(x - 9, y - 43); ctx.quadraticCurveTo(x - 9, y - 28, x, y - 27); ctx.quadraticCurveTo(x + 9, y - 28, x + 9, y - 43); ctx.quadraticCurveTo(x + 4, y - 38, x, y - 39.6); ctx.quadraticCurveTo(x - 4, y - 38, x - 9, y - 43); ctx.fill();
  ctx.fillStyle = '#a8352c';
  ctx.beginPath(); ctx.moveTo(x - 9, y - 49); ctx.quadraticCurveTo(x - 6, y - 60, x + 5, y - 59); ctx.quadraticCurveTo(x + 14, y - 58, x + 14 + swing * 0.5, y - 50); ctx.quadraticCurveTo(x + 9, y - 54, x + 9, y - 49); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fbf8f0';
  ctx.beginPath(); ctx.roundRect(x - 10.5, y - 51, 21, 4, 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 14 + swing * 0.5, y - 48.5, 2.8, 0, Math.PI * 2); ctx.fill();
}
