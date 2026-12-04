/**
 * pie/render/specimen-card.mjs — the moment something is kept: a small card over the top of the lanes, the thing
 * drawn as the almanac draws it, its name, how many the almanac holds now, and how the chapter's set stands. A set
 * completed here turns the card gold. It slides in, holds, and goes; under reduced motion it only fades.
 */
import { drawSpecimen } from './fauna.mjs';
import { medallionPath } from './things.mjs';
import { raised } from '../sim/record.mjs';

export const SPECIMEN_HOLD = 2.6;

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ id: string, kind: string, name: string, sigil: string, isNew: boolean, total: number, of: number,
 *   set: { have: number, need: number, completed: boolean, counted: boolean }, chapterWords: string, t: number } | null} card
 * @param {{ colors: any, mix: (a: string, b: string, t: number) => string, W: number, reduced?: { matches: boolean } | null }} paint
 */
export function drawSpecimenCard(ctx, card, { colors, mix, W, reduced }) {
  if (!card || card.t > SPECIMEN_HOLD) return;
  const t = card.t;
  const inK = Math.min(1, t / 0.25);
  const outK = Math.min(1, (SPECIMEN_HOLD - t) / 0.35);
  const k = Math.min(inK, outK);
  const still = Boolean(reduced?.matches);
  const w = 228;
  const h = 72;
  const x = W / 2 - w / 2;
  // Below the lanes' caption (which rides at the top, three lines at most), above where the road is played.
  const y = 172 - (still ? 0 : (1 - k) * 18);
  const gold = card.set.completed;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.shadowColor = 'rgba(18, 16, 22, 0.22)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  // The board's own paper (lifted a touch toward its ink), so the card's ink reads on every palette, dark ones too.
  ctx.fillStyle = gold ? mix(colors.gold, colors.paper, 0.72) : raised(colors, 0.45);
  ctx.strokeStyle = gold ? colors.gold : mix(colors.ink, colors.paper, 0.45);
  ctx.lineWidth = gold ? 2.4 : 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Its picture: the creature as the almanac draws it, or its kind's medallion with its sigil.
  const px = x + 36;
  const py = y + h / 2 + 2;
  ctx.fillStyle = mix(colors.gold, colors.paper, 0.8);
  ctx.beginPath(); ctx.arc(px, py - 2, 27, 0, Math.PI * 2); ctx.fill();
  const drawn = card.kind === 'creature' && drawSpecimen(ctx, card.id, { x: px, y: py - 4, s: 1.15, t: still ? 1.3 : t * 3, kept: true, colors, mix });
  if (!drawn) {
    ctx.fillStyle = colors.paper;
    ctx.strokeStyle = colors.gold;
    ctx.lineWidth = 2.2;
    medallionPath(ctx, card.kind, px, py - 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.font = '800 14px "JetBrainsMono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.sigil, px, py - 1);
  }
  // Its words: what it is, how the almanac stands, how the chapter's set stands.
  const tx = x + 72;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colors.ink;
  ctx.font = '600 14px Georgia, serif';
  const name = card.name.length > 22 ? `${card.name.slice(0, 21)}…` : card.name;
  ctx.fillText(name, tx, y + 23);
  ctx.font = '700 9px "JetBrainsMono", ui-monospace, monospace';
  ctx.fillStyle = card.isNew ? mix(colors.gold, colors.ink, 0.35) : mix(colors.ink, colors.paper, 0.35);
  ctx.fillText(`${card.isNew ? 'NEW · ' : 'KEPT AGAIN · '}${card.total} OF ${card.of} IN THE ALMANAC`, tx, y + 39);
  // The set: one pip a wonder that lives in this chapter, filled for each kept here.
  const need = Math.min(card.set.need, 10);
  for (let i = 0; i < need; i += 1) {
    ctx.beginPath(); ctx.arc(tx + 4 + i * 11, y + 52, 3.6, 0, Math.PI * 2);
    if (i < card.set.have) { ctx.fillStyle = colors.gold; ctx.fill(); }
    else { ctx.strokeStyle = mix(colors.ink, colors.paper, 0.5); ctx.lineWidth = 1; ctx.stroke(); }
  }
  ctx.fillStyle = mix(colors.ink, colors.paper, 0.3);
  ctx.font = '700 8px "JetBrainsMono", ui-monospace, monospace';
  ctx.fillText(gold ? `${card.chapterWords.toUpperCase()} · SET COMPLETE` : `${card.chapterWords.toUpperCase()} · ${card.set.have} OF ${card.set.need} HERE`, tx, y + 66);
  ctx.restore();
}
