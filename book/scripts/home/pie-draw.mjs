/**
 * pie-draw.mjs — canvas scene ground, carrier face & mechanics overlays, gift art, and find moments.
 * Extracted from pie-game.mjs so rendering primitives stay readable and separate from physics and state.
 */
import { GIFT_ART } from './pie-live.mjs?v=2026_11_13.A';
import { HAGGLE_BEATS } from './pie-finds.mjs?v=2026_11_13.B';
import { moodOfHeart } from './pie/sim/heart.mjs';

/**
 * Initialize canvas drawing helpers for Exactly One Pie.
 * @param {object} deps
 */
export function initPieDraw({
  getCtx, W, LANES, LANE_W, getBoard, record, reduced, getColors, mix, clamp,
  getRun, getState, jumpLift, poiseNeed, poised, groundGrain = () => 1
}) {
  /* A place's light: the paper, tinted. Between places, one crosses into the next. */
  const skyFor = (s) => {
    const colors = getColors();
    const tint = {
      night: colors.night,
      bronze: colors.gold,
      ember: colors.hearth,
      gold: colors.gold,
      berry: colors.berry,
      frost: mix(colors.accent, 'rgb(236, 244, 248)', 0.55),
      steam: mix(colors.accent, colors.paper, 0.35),
      flour: mix(colors.paper, colors.muted, 0.2),
      brine: mix(colors.accent, colors.night, 0.35),
      hearth: mix(colors.hearth, colors.gold, 0.45)
    }[s.tint] || colors.gold;
    const topMix = s.tint === 'night' ? 0.32 : s.tint === 'hearth' || s.tint === 'brine' ? 0.22 : 0.16;
    const botMix = s.tint === 'night' ? 0.22 : s.tint === 'hearth' ? 0.14 : 0.08;
    return [mix(colors.paper, tint, topMix), mix(colors.deep, tint, botMix)];
  };

  /* The road's texture, row by row, from one row above the frame's top (above the world, in a filled screen's haze)
   * to its foot; with the world exactly in view this is the old -step + off. */
  const roadFrom = (step, off) => off - step * (1 + Math.ceil(Math.max(0, -getBoard().y0) / step));

  const drawGroundFor = (sceneId, scroll, alpha = 1) => {
    if (alpha <= 0.01) return;
    const ctx = getCtx();
    const board = getBoard();
    const colors = getColors();
    ctx.save();
    // Ground texture (the scenes domain's ground_grain dial): below 1 the paving fades toward bare paper, above it the
    // lines darken. 1 is the ground as drawn.
    const grain = clamp(Number(groundGrain()) || 1, 0.3, 1.6);
    ctx.globalAlpha = alpha * Math.min(1, 0.25 + grain * 0.75);
    const stroke = mix(colors.muted, colors.paper, clamp(0.84 - (grain - 1) * 0.4, 0.55, 0.95));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    if (sceneId === 'field') {
      // Turned earth ridges, furrow shadow glaze, frost crystals & field grass flecks.
      const off = scroll % 36;
      for (let y = roadFrom(36, off); y < board.y0 + board.h + 18; y += 36) {
        const rowIdx = Math.floor((y - off) / 36);
        ctx.strokeStyle = mix(colors.ink, colors.paper, 0.9);
        ctx.beginPath();
        ctx.moveTo(0, y + 3);
        for (let lx = 0; lx <= W; lx += 36) ctx.lineTo(lx, y + 3 + Math.sin(lx * 0.05 + rowIdx) * 2.5);
        ctx.stroke();
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let lx = 0; lx <= W; lx += 36) {
          const wave = Math.sin(lx * 0.05 + rowIdx) * 2.5;
          ctx.lineTo(lx, y + wave);
        }
        ctx.stroke();
        for (let lane = 0; lane < LANES; lane += 1) {
          const fx = lane * LANE_W + 22 + ((rowIdx + lane) % 3) * 10;
          ctx.fillStyle = mix(colors.accent, colors.paper, 0.8);
          ctx.beginPath(); ctx.arc(fx, y - 10, 1.4, 0, Math.PI * 2); ctx.fill();
          if ((rowIdx + lane) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fillRect(fx + 14, y - 18, 1.5, 1.5);
          }
        }
      }
    } else if (sceneId === 'gate') {
      // Squared parcel-gate flagstones, bevel highlights & bronze sconce pins.
      const off = scroll % 38;
      for (let y = roadFrom(38, off); y < board.y0 + board.h; y += 38) {
        const shift = (Math.floor((y - off) / 38) % 2) * (LANE_W * 0.5);
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        for (let x = shift; x < W; x += LANE_W) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 38);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 252, 244, 0.35)';
        ctx.beginPath();
        ctx.moveTo(0, y + 1.5); ctx.lineTo(W, y + 1.5);
        ctx.stroke();
        ctx.fillStyle = mix(colors.gold, colors.paper, 0.72);
        for (let x = shift + 6; x < W; x += LANE_W) {
          ctx.beginPath(); ctx.arc(x, y + 5, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (sceneId === 'plaza') {
      // Fan-paved festival courses, radial joints & inlaid rosettes.
      const off = scroll % 40;
      for (let y = roadFrom(40, off); y < board.y0 + board.h + 40; y += 40) {
        const rowIdx = Math.floor((y - off) / 40);
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.ellipse(W / 2, y + 60, W * 0.68, 38, 0, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        for (let lane = 0; lane < LANES; lane += 1) {
          const lx = lane * LANE_W + LANE_W / 2;
          ctx.beginPath();
          ctx.arc(lx, y, 10, 0, Math.PI);
          ctx.stroke();
          if ((rowIdx + lane) % 2 === 0) {
            ctx.fillStyle = mix(colors.gold, colors.paper, 0.8);
            ctx.beginPath(); ctx.arc(lx, y + 5, 1.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    } else if (sceneId === 'court') {
      // Chequered palace flagstones, fringed runner down the middle lane & sconce pools.
      const off = scroll % 36;
      const midX = 2 * LANE_W + LANE_W / 2;
      ctx.fillStyle = mix(colors.hearth, colors.paper, 0.89);
      ctx.fillRect(midX - LANE_W * 0.44, board.y0, LANE_W * 0.88, board.h);
      ctx.strokeStyle = mix(colors.gold, colors.paper, 0.7);
      ctx.beginPath();
      ctx.moveTo(midX - LANE_W * 0.4, board.y0); ctx.lineTo(midX - LANE_W * 0.4, board.y0 + board.h);
      ctx.moveTo(midX + LANE_W * 0.4, board.y0); ctx.lineTo(midX + LANE_W * 0.4, board.y0 + board.h);
      ctx.stroke();
      for (let y = roadFrom(36, off); y < board.y0 + board.h; y += 36) {
        const rowIdx = Math.floor((y - off) / 36);
        for (let lane = 0; lane < LANES; lane += 1) {
          if ((rowIdx + lane) % 2 === 0 && lane !== 2) {
            ctx.fillStyle = mix(colors.muted, colors.paper, 0.92);
            ctx.fillRect(lane * LANE_W + 3, y + 3, LANE_W - 6, 30);
          }
          ctx.strokeStyle = stroke;
          ctx.strokeRect(lane * LANE_W + 2, y + 2, LANE_W - 4, 32);
        }
      }
    } else if (sceneId === 'table') {
      // Wide banqueting-hall floorboards, woodgrain arcs & brass dowel pins.
      const off = scroll % 44;
      for (let lane = 0; lane < LANES; lane += 1) {
        const lx = lane * LANE_W;
        ctx.beginPath();
        ctx.moveTo(lx + LANE_W * 0.5, board.y0);
        ctx.lineTo(lx + LANE_W * 0.5, board.y0 + board.h);
        ctx.stroke();
      }
      for (let y = roadFrom(44, off); y < board.y0 + board.h; y += 44) {
        const rowIdx = Math.floor((y - off) / 44);
        for (let lane = 0; lane < LANES; lane += 1) {
          const jy = y + ((lane * 17 + rowIdx * 9) % 22);
          ctx.strokeStyle = stroke;
          ctx.beginPath();
          ctx.moveTo(lane * LANE_W + 2, jy);
          ctx.lineTo((lane + 1) * LANE_W - 2, jy);
          ctx.stroke();
          if ((rowIdx + lane) % 3 === 0) {
            ctx.beginPath();
            ctx.ellipse(lane * LANE_W + LANE_W * 0.3, jy - 8, 5, 2.2, 0.2, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = mix(colors.gold, colors.paper, 0.72);
          ctx.beginPath();
          ctx.arc(lane * LANE_W + 10, jy + 4, 1.2, 0, Math.PI * 2);
          ctx.arc((lane + 1) * LANE_W - 10, jy + 4, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (sceneId === 'scullery') {
      // Wet slate scullery tiles with cold spring-water shimmer seams & stacked plate rings.
      const off = scroll % 34;
      for (let y = roadFrom(34, off); y < board.y0 + board.h; y += 34) {
        const rowIdx = Math.floor((y - off) / 34);
        ctx.strokeStyle = stroke;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let lane = 0; lane < LANES; lane += 1) {
          const lx = lane * LANE_W;
          if ((rowIdx + lane) % 2 === 0) {
            ctx.fillStyle = mix(colors.accent, colors.paper, 0.91);
            ctx.fillRect(lx + 2, y + 2, LANE_W - 4, 30);
          }
          ctx.strokeStyle = stroke;
          ctx.beginPath(); ctx.moveTo(lx + ((rowIdx % 2) ? LANE_W * 0.5 : 0), y); ctx.lineTo(lx + ((rowIdx % 2) ? LANE_W * 0.5 : 0), y + 34); ctx.stroke();
          if ((rowIdx + lane) % 3 === 1) {
            ctx.strokeStyle = mix(colors.accent, colors.paper, 0.72);
            ctx.beginPath(); ctx.ellipse(lx + LANE_W * 0.5, y + 17, 9, 3.2, 0, 0, Math.PI * 2); ctx.stroke();
          }
        }
      }
    } else if (sceneId === 'belfry') {
      // Flour-dusted oak bell-loft planks, drifting wheat motes & shadowed rope line.
      const off = scroll % 42;
      ctx.fillStyle = mix(colors.paper, colors.muted, 0.1);
      ctx.fillRect(0, board.y0, W, board.h);
      for (let lane = 0; lane < LANES; lane += 1) {
        const lx = lane * LANE_W;
        ctx.strokeStyle = stroke;
        ctx.beginPath(); ctx.moveTo(lx + LANE_W * 0.33, board.y0); ctx.lineTo(lx + LANE_W * 0.33, board.y0 + board.h); ctx.stroke();
      }
      for (let y = roadFrom(42, off); y < board.y0 + board.h; y += 42) {
        const rowIdx = Math.floor((y - off) / 42);
        ctx.strokeStyle = stroke;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let lane = 0; lane < LANES; lane += 1) {
          const fx = lane * LANE_W + 16 + ((rowIdx * 13 + lane * 19) % Math.max(12, Math.floor(LANE_W - 24)));
          ctx.fillStyle = 'rgba(255, 253, 247, 0.65)';
          ctx.beginPath(); ctx.arc(fx, y + 14, 2.2, 0, Math.PI * 2); ctx.fill();
          if ((rowIdx + lane) % 2 === 0) {
            ctx.beginPath(); ctx.ellipse(fx + 10, y + 28, 7, 2.6, 0.2, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    } else if (sceneId === 'canal') {
      // Twin-current canal lock deck: divided sweet/bitter water ripples beneath timber cross-planks.
      const off = scroll % 38;
      ctx.fillStyle = mix(colors.accent, colors.paper, 0.89);
      ctx.fillRect(0, board.y0, W * 0.5, board.h);
      ctx.fillStyle = mix(colors.berry, colors.paper, 0.92);
      ctx.fillRect(W * 0.5, board.y0, W * 0.5, board.h);
      ctx.strokeStyle = mix(colors.gold, colors.paper, 0.68);
      ctx.beginPath(); ctx.moveTo(W * 0.5, board.y0); ctx.lineTo(W * 0.5, board.y0 + board.h); ctx.stroke();
      for (let y = roadFrom(38, off); y < board.y0 + board.h; y += 38) {
        const rowIdx = Math.floor((y - off) / 38);
        ctx.strokeStyle = stroke;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let lane = 0; lane < LANES; lane += 1) {
          const cx = lane * LANE_W + LANE_W * 0.5;
          const wave = Math.sin(rowIdx * 1.4 + lane) * 3;
          ctx.strokeStyle = mix(lane < 2 ? colors.accent : colors.berry, colors.paper, 0.72);
          ctx.beginPath();
          ctx.moveTo(cx - 14, y + 18 + wave);
          ctx.quadraticCurveTo(cx, y + 13 - wave, cx + 14, y + 18 + wave);
          ctx.stroke();
        }
      }
    } else if (sceneId === 'bakehouse') {
      // Warm brick bakehouse floor laid in running bond with subtle oak-ember joints.
      const off = scroll % 30;
      for (let y = roadFrom(30, off); y < board.y0 + board.h; y += 30) {
        const rowIdx = Math.floor((y - off) / 30);
        const shift = (rowIdx % 2) * (LANE_W * 0.5);
        ctx.strokeStyle = stroke;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let x = shift; x < W; x += LANE_W * 0.5) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke();
        }
        if (rowIdx % 3 === 0) {
          ctx.strokeStyle = mix(colors.hearth, colors.paper, 0.74);
          ctx.beginPath(); ctx.moveTo(4, y + 1.5); ctx.lineTo(W - 4, y + 1.5); ctx.stroke();
        }
      }
    } else {
      // Cobbles, scrolling with subtle highlight bevels.
      const off = scroll % 32;
      for (let y = roadFrom(32, off); y < board.y0 + board.h; y += 32) {
        const rowIdx = Math.floor((y - off) / 32);
        for (let lane = 0; lane < LANES; lane += 1) {
          const shift = (rowIdx % 2) * 12;
          const cx = lane * LANE_W + 18 + shift;
          ctx.strokeStyle = stroke;
          ctx.beginPath();
          ctx.ellipse(cx, y, 14, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          if ((rowIdx + lane) % 2 === 0) {
            ctx.strokeStyle = 'rgba(255, 252, 244, 0.42)';
            ctx.beginPath();
            ctx.arc(cx, y, 10, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
          }
        }
      }
    }
    ctx.restore();
  };

  /* ─── The roadside (⚙ Setup › The board › Roadside: dressed) ───
   * Each place dresses the two edges of its road, scrolling with the ground: grass and a fence at the field, a
   * riveted rail at the parcel gate, lamp posts in the lanes, bunting on the plaza, swags in the rented court,
   * a place set at the long table. On a screen with verges the dressing stands on them; otherwise it keeps to the
   * road's outer few pixels, drawn thin and pale, so nothing at the side reads as something in a lane.
   * `lamps` (0 to 1) is how lit the lights are: the hour's (pie/render/hour.mjs), so they come on at dusk. */
  const drawRoadside = (sceneId, scroll, alpha = 1, lamps = 0, lush = false) => {
    if (alpha <= 0.01) return;
    const ctx = getCtx();
    const board = getBoard();
    const colors = getColors();
    const onVerge = board.x0 < -18;
    const inset = onVerge ? -11 : 5;
    const foot = board.y0 + board.h + 40;
    const pale = (c, k = 0.5) => mix(c, colors.paper, lush ? Math.max(0.08, k * 0.78) : k);
    const glow = (x, y, r, a) => {
      if (a <= 0.01) return;
      const rad = lush ? r * 1.25 : r;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, mix(colors.gold, 'rgb(255, 236, 190)', 0.45).replace('rgb(', 'rgba(').replace(')', `, ${Math.min(0.65, a * (lush ? 1.22 : 1))})`));
      g.addColorStop(1, mix(colors.gold, 'rgb(255, 236, 190)', 0.45).replace('rgb(', 'rgba(').replace(')', ', 0)'));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    };
    ctx.save();
    ctx.globalAlpha = alpha * (lush ? (onVerge ? 0.98 : 0.84) : (onVerge ? 0.9 : 0.72));
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      const x = side < 0 ? inset : W - inset;
      const inward = -side;   // toward the road
      if (sceneId === 'field') {
        const step = 36;
        const off = scroll % step;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          const row = Math.floor((y - off) / step);
          ctx.strokeStyle = pale(colors.accent, 0.35);
          ctx.beginPath();
          for (let k = -1; k <= 1; k += 1) { ctx.moveTo(x, y); ctx.lineTo(x + k * 2.6 + inward * 1.2, y - 7 - ((row + k) % 2) * 2); }
          ctx.stroke();
          if (((row % 3) + 3) % 3 === 0) {
            // A fence post, and the wire to the next one.
            ctx.strokeStyle = pale(colors.muted, 0.25);
            ctx.beginPath(); ctx.moveTo(x - inward * 1.5, y + 8); ctx.lineTo(x - inward * 1.5, y - 6); ctx.stroke();
            ctx.strokeStyle = pale(colors.muted, 0.6);
            ctx.beginPath(); ctx.moveTo(x - inward * 1.5, y - 3); ctx.lineTo(x - inward * 1.5, y - 3 - step * 3); ctx.stroke();
          }
        }
      } else if (sceneId === 'gate') {
        const step = 38;
        const off = scroll % step;
        ctx.strokeStyle = pale(colors.muted, 0.35);
        ctx.beginPath(); ctx.moveTo(x, board.y0); ctx.lineTo(x, foot); ctx.stroke();
        for (let y = roadFrom(step, off); y < foot; y += step) {
          const row = Math.floor((y - off) / step);
          ctx.fillStyle = pale(colors.gold, 0.3);
          ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.arc(x, y + step / 2, 1.1, 0, Math.PI * 2); ctx.fill();
          if (((row % 4) + 4) % 4 === 0) {
            // A storm lantern on the rail.
            glow(x, y - 3, 13, 0.1 + lamps * 0.34);
            ctx.strokeStyle = pale(colors.ink, 0.35);
            ctx.strokeRect(x - 2.6, y - 6.5, 5.2, 7);
            ctx.fillStyle = pale(colors.gold, 0.15);
            ctx.fillRect(x - 1.4, y - 5, 2.8, 4);
          }
        }
      } else if (sceneId === 'plaza') {
        // Bunting: a slack line along the edge, pennants hanging toward the road.
        const step = 20;
        const off = scroll % (step * 4);
        const flags = [colors.hearth, colors.gold, colors.accent, colors.berry];
        ctx.strokeStyle = pale(colors.muted, 0.45);
        ctx.beginPath(); ctx.moveTo(x, board.y0); ctx.lineTo(x, foot); ctx.stroke();
        for (let y = roadFrom(step * 4, off), n = 0; y < foot; y += step, n += 1) {
          ctx.fillStyle = pale(flags[((n % 4) + 4) % 4], 0.3);
          ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + inward * 7.5, y); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
        }
      } else if (sceneId === 'court') {
        // Rented drapery: a swag from peg to peg, a tassel at each.
        const step = 54;
        const off = scroll % step;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          ctx.strokeStyle = pale(colors.berry, 0.3);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + inward * 9, y + step / 2, x, y + step); ctx.stroke();
          ctx.strokeStyle = pale(colors.gold, 0.25);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + inward * 1.5, y + 7); ctx.stroke();
          ctx.fillStyle = pale(colors.gold, 0.2);
          ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      } else if (sceneId === 'table') {
        // A place set, and now and then a candle.
        const step = 44;
        const off = scroll % step;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          const row = Math.floor((y - off) / step);
          ctx.strokeStyle = pale(colors.muted, 0.3);
          ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - 1, y + 7); ctx.lineTo(x - 1, y + 13); ctx.moveTo(x + 1, y + 7); ctx.lineTo(x + 1, y + 13); ctx.stroke();
          if (((row % 3) + 3) % 3 === 1) {
            glow(x, y + step / 2 - 4, 11, 0.12 + lamps * 0.3);
            ctx.strokeStyle = pale(colors.ink, 0.4);
            ctx.beginPath(); ctx.moveTo(x, y + step / 2 + 4); ctx.lineTo(x, y + step / 2 - 2); ctx.stroke();
            ctx.fillStyle = pale(colors.gold, 0.1);
            ctx.beginPath(); ctx.ellipse(x, y + step / 2 - 4.5, 1.3, 2.4, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (sceneId === 'scullery') {
        // Green baize curtain folds and neat stoneware plate stacks along the scullery wall.
        const step = 46;
        const off = scroll % step;
        ctx.strokeStyle = pale(colors.accent, 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, board.y0); ctx.lineTo(x, foot); ctx.stroke();
        ctx.lineWidth = 1.1;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          ctx.strokeStyle = pale(colors.accent, 0.4);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + inward * 6, y + step * 0.5, x, y + step); ctx.stroke();
          // Tiny stoneware stack silhouette
          ctx.strokeStyle = pale(colors.muted, 0.3);
          for (let p = 0; p < 3; p += 1) {
            ctx.beginPath(); ctx.ellipse(x + inward * 1.5, y + 16 - p * 3.2, 3.4, 1.3, 0, 0, Math.PI * 2); ctx.stroke();
          }
        }
      } else if (sceneId === 'belfry') {
        // Timber loft ribs, bell rope, and softly glowing flour motes.
        const step = 52;
        const off = scroll % step;
        ctx.strokeStyle = pale(colors.muted, 0.4);
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x, board.y0); ctx.lineTo(x, foot); ctx.stroke();
        ctx.setLineDash([]);
        for (let y = roadFrom(step, off); y < foot; y += step) {
          ctx.strokeStyle = pale(colors.ink, 0.45);
          ctx.beginPath(); ctx.moveTo(x - inward * 2, y); ctx.lineTo(x + inward * 6, y); ctx.stroke();
          ctx.fillStyle = pale(colors.gold, 0.25);
          ctx.beginPath(); ctx.arc(x + inward * 4, y + 18, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (sceneId === 'canal') {
        // Iron towpath bollards, rope loops, and lock-sill lanterns.
        const step = 48;
        const off = scroll % step;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          const row = Math.floor((y - off) / step);
          ctx.fillStyle = pale(colors.ink, 0.45);
          ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = pale(colors.accent, 0.45);
          ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.quadraticCurveTo(x + inward * 5, y + step * 0.5, x, y + step - 2); ctx.stroke();
          if (((row % 3) + 3) % 3 === 0) {
            glow(x + inward * 2, y - 6, 12, 0.1 + lamps * 0.34);
            ctx.fillStyle = pale(colors.gold, 0.15);
            ctx.beginPath(); ctx.arc(x + inward * 2, y - 6, 1.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (sceneId === 'bakehouse') {
        // Brick piers, copper damper rings, and warm oak-ember sconces.
        const step = 48;
        const off = scroll % step;
        for (let y = roadFrom(step, off); y < foot; y += step) {
          const row = Math.floor((y - off) / step);
          ctx.strokeStyle = pale(colors.hearth, 0.32);
          ctx.strokeRect(x - 3, y - 4, 6, 12);
          if (((row % 2) + 2) % 2 === 0) {
            glow(x + inward * 2, y + 2, 16, 0.16 + lamps * 0.32);
            ctx.fillStyle = pale(colors.hearth, 0.18);
            ctx.beginPath(); ctx.arc(x + inward * 2, y + 2, 2.1, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        // The lanes: a kerb, and a bronze lamp post every fourth course, each lit as the hour asks.
        const step = 32;
        const off = scroll % (step * 4);
        ctx.strokeStyle = pale(colors.muted, 0.55);
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(x, board.y0); ctx.lineTo(x, foot); ctx.stroke();
        ctx.setLineDash([]);
        for (let y = roadFrom(step * 4, off); y < foot; y += step * 4) {
          glow(x + inward * 2, y - 12, 15, 0.1 + lamps * 0.36);
          ctx.strokeStyle = pale(colors.gold, 0.2);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y - 9); ctx.lineTo(x + inward * 2.2, y - 12); ctx.stroke();
          ctx.lineWidth = 1.1;
          ctx.fillStyle = pale(colors.gold, 0.05 + (1 - lamps) * 0.3);
          ctx.beginPath(); ctx.arc(x + inward * 2.2, y - 12.5, 2.3, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    ctx.restore();
  };

  /* ─── The carrier's face: how the carry is going, in the one under the hat ───
   * calm (a small smile), focused (the needle just turned: brows level, mouth set), glad (a clown
   * satisfied, or a combo running), worried (the pie past two-thirds tilted; a bead of sweat near the
   * top), ouch (a knock, or the spill). Every carrier's head sits in the same place, so one face fits all. */
  function moodOf() {
    const run = getRun();
    if (!run || getState() === 'title') return 'calm';
    if (run.spill || run.hurtT > 0) return 'ouch';
    if (run.teeter) return 'worried';
    if (run.wobble > 0.62) return 'worried';
    if (run.gladT > 0 || (run.combo >= 2 && run.comboT > 0)) return 'glad';
    if (run.aimFocusT > 0) return 'focused';
    // Left to itself, the face is the heart's (heart.mjs): content, middling, or low.
    return moodOfHeart(run.heart ?? 0.5);
  }

  function drawFace(x, y, mood, who, alpha = 1) {
    const run = getRun();
    const ctx = getCtx();
    const colors = getColors();
    const hy = y - 44;
    const my = hy + (who === 'clown' ? 6 : 4.6);
    ctx.save();
    ctx.globalAlpha *= alpha;
    // Canon: the figure in plain lines has no mien — two dots stay two dots; only the sweat bead beside the head shows high tilt.
    if (who !== 'figure') {
      ctx.strokeStyle = who === 'clown' ? '#c0392b' : '#3a2a20';
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'glad') {
        ctx.arc(x, my - 2, 3.4, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.moveTo(x - 5, hy - 4.6); ctx.quadraticCurveTo(x - 3.2, hy - 6.4, x - 1.4, hy - 4.6);
        ctx.moveTo(x + 1.4, hy - 4.6); ctx.quadraticCurveTo(x + 3.2, hy - 6.4, x + 5, hy - 4.6);
      } else if (mood === 'worried') {
        ctx.moveTo(x - 3.2, my); ctx.quadraticCurveTo(x - 1.6, my - 1.6, x, my); ctx.quadraticCurveTo(x + 1.6, my + 1.6, x + 3.2, my);
        ctx.moveTo(x - 5.2, hy - 4.4); ctx.lineTo(x - 1.6, hy - 6.2);
        ctx.moveTo(x + 5.2, hy - 4.4); ctx.lineTo(x + 1.6, hy - 6.2);
      } else if (mood === 'ouch') {
        ctx.arc(x, my, 1.7, 0, Math.PI * 2);
        ctx.moveTo(x - 5.2, hy - 6.2); ctx.lineTo(x - 1.6, hy - 4.6);
        ctx.moveTo(x + 5.2, hy - 6.2); ctx.lineTo(x + 1.6, hy - 4.6);
      } else if (mood === 'focused') {
        ctx.moveTo(x - 2.2, my); ctx.lineTo(x + 2.2, my);
        ctx.moveTo(x - 5, hy - 4.4); ctx.lineTo(x - 1.6, hy - 4.4);
        ctx.moveTo(x + 1.6, hy - 4.4); ctx.lineTo(x + 5, hy - 4.4);
      } else {
        ctx.arc(x, my - 2.4, 2.6, 0.25 * Math.PI, 0.75 * Math.PI);
      }
      ctx.stroke();
    }
    if (mood === 'worried' && run?.wobble > 0.8) {
      ctx.fillStyle = '#7fb4c0';
      ctx.beginPath();
      ctx.moveTo(x + 9.5, hy - 6); ctx.quadraticCurveTo(x + 12, hy - 1.5, x + 9.5, hy - 0.8); ctx.quadraticCurveTo(x + 7, hy - 1.5, x + 9.5, hy - 6);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ─── The mechanics, drawn where they act ─── */
  const GIFT_BADGES = Object.freeze([
    ['lit', '☀', '#d9a23a', 'lit'], ['echoes', '◎', '#2c8b86', 'echoes'], ['lag', '≈', '#4f86a8', 'slow'], ['unkept', '◌', '#8a8a8a', 'unkept'],
    ['trueAim', '➶', '#3d7a3a', 'true aim'], ['aimLock', '↑', '#3d7a3a', 'arrow'], ['fed', '♨', '#8a6a4a', 'fed'], ['warm', '✹', '#d0892e', 'warm'], ['glimpse', '◐', '#7a4f8e', 'glimpse']
  ]);

  function drawPowerRing() {
    const run = getRun();
    if (!run || getState() !== 'running' || record.view.zen) return;
    const ctx = getCtx();
    const cx = run.x;
    const cy = run.y - 24 - (run.jumpT > 0 ? jumpLift() : 0);
    let r = 34;
    ctx.save();
    ctx.lineCap = 'round';
    const start = -Math.PI / 2;
    GIFT_BADGES.forEach(([key, , colour]) => {
      const most = { lit: 12, lag: 8, unkept: 6, trueAim: 10, fed: 10, warm: 10, glimpse: 8 }[key];
      const left = most ? run[key] || 0 : 0;
      if (left <= 0) return;
      const end = start + Math.min(1, left / most) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(20, 16, 10, 0.4)';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(cx, cy, r, start, end); ctx.stroke();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, start, end); ctx.stroke();
      r += 7;
    });
    if (run.shield) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, r + 1, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /* A gift from a live stream, drawn as itself (pie-live.mjs GIFT_ART): it pops up from the carrier, large and plain,
   * and fades as it rises. A boxing glove punches up the lanes; a paper crane flies up them. */
  function drawGiftArt() {
    const run = getRun();
    if (!run?.giftArt?.length) return;
    const ctx = getCtx();
    const LIFE = 2.6;
    run.giftArt = run.giftArt.filter((g) => run.t - g.t0 < LIFE);
    run.giftArt.forEach((g, i) => {
      const age = run.t - g.t0;
      const k = age / LIFE;
      const pop = reduced?.matches ? 1.2 : k < 0.12 ? 0.6 + (k / 0.12) * 0.8 : 1.4 - Math.min(0.2, (k - 0.12) * 0.6);
      let x = g.x + (i % 2 ? 14 : -14) * Math.min(1, i);
      let y = run.y - 70 - k * 70;
      if (g.art === 'glove') y = run.y - 70 - k * 320;
      if (g.art === 'crane') { y = run.y - 80 - k * 260; x = g.x + Math.sin(k * 6) * 28; }
      ctx.save();
      ctx.globalAlpha = k > 0.72 ? Math.max(0, 1 - (k - 0.72) / 0.28) : 1;
      ctx.translate(clamp(x, 24, W - 24), y);
      ctx.scale(pop, pop);
      (GIFT_ART[g.art] || GIFT_ART.box)(ctx, age);
      ctx.restore();
    });
  }

  /* A find's moment (pie-finds.mjs), a classic beat drawn where it happens, not said. */
  function drawMoments() {
    const run = getRun();
    if (!run?.moments?.length) return;
    const ctx = getCtx();
    // The haggle is told in three rounds (the rule of three), so it stays up longer than the other beats.
    const lifeOf = (m) => (m.kind === 'haggle' ? 4 : 2.8);
    run.moments = run.moments.filter((m) => run.t - m.t0 < lifeOf(m));
    run.moments.forEach((m) => {
      const age = run.t - m.t0;
      const LIFE = lifeOf(m);
      ctx.save();
      ctx.globalAlpha = age > LIFE - 0.5 ? Math.max(0, (LIFE - age) / 0.5) : 1;
      if (m.kind === 'haggle') {
        // Nobody is selling, and the Genie prices them anyway. A 3. Nobody argues (a pause, an empty bubble), so it is
        // struck and a 2 goes up; nobody argues, so a 1; nobody argues, so he strikes that too and hands a coin back.
        // He has lost a haggle to silence. Drawn, never said: each strike kicks the tag on its string.
        const x = run.x;
        const y = run.y - 92;
        const STRIKES = HAGGLE_BEATS.strikes;
        const kicked = [0, ...STRIKES].filter((t) => t <= age).pop() || 0;
        const since = age - kicked;
        const swing = reduced?.matches ? 0 : Math.sin(since * 6) * 0.26 * Math.max(0, 1 - since);
        ctx.strokeStyle = '#5a4a3a';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x, y - 14); ctx.stroke();
        ctx.translate(x, y - 14);
        ctx.rotate(swing);
        ctx.fillStyle = '#fff3d6';
        ctx.strokeStyle = '#3a2a1a';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-31, 0, 62, 28, 5); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 5, 2.2, 0, Math.PI * 2); ctx.stroke();
        ctx.font = '800 16px "JetBrainsMono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ['3', '2', '1'].forEach((digit, i) => {
          const shown = i === 0 ? 0 : STRIKES[i - 1] + 0.2;
          if (age < shown) return;
          const dx = -19 + i * 19;
          ctx.fillStyle = i === 0 ? '#3a2a1a' : '#c0392b';
          ctx.fillText(digit, dx, 17);
          const strike = Math.min(1, Math.max(0, (age - STRIKES[i]) / 0.18));
          if (strike > 0) {
            ctx.strokeStyle = '#c0392b';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(dx - 7, 24); ctx.lineTo(dx - 7 + 14 * strike, 24 - 13 * strike); ctx.stroke();
          }
        });
        ctx.rotate(-swing);
        // The other side of the haggle: nobody, saying nothing, before each strike.
        STRIKES.forEach((t) => {
          const k = (age - (t - 0.42)) / 0.4;
          if (k < 0 || k > 1) return;
          ctx.save();
          ctx.globalAlpha *= Math.sin(k * Math.PI);
          if (x + 68 > W) ctx.scale(-1, 1);   // no room on the right in the last lane: nobody stands on the left
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.strokeStyle = 'rgba(58, 42, 26, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(38, -6, 26, 16, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(42, 9); ctx.lineTo(37, 15); ctx.lineTo(47, 10); ctx.fill();
          ctx.fillStyle = 'rgba(58, 42, 26, 0.8)';
          [45, 51, 57].forEach((dotX) => { ctx.beginPath(); ctx.arc(dotX, 2, 1.4, 0, Math.PI * 2); ctx.fill(); });
          ctx.restore();
        });
        // Past one there is nowhere to go but paying: a coin, handed back down to whoever is carrying.
        if (age > HAGGLE_BEATS.coin) {
          const k = Math.min(1, (age - HAGGLE_BEATS.coin) / 0.55);
          const cx = 18 - 18 * k;
          const cy = 30 + 70 * k - 34 * Math.sin(k * Math.PI);
          ctx.fillStyle = '#e8b931';
          ctx.strokeStyle = '#8a6410';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (m.kind === 'sniff') {
        const rise = Math.min(1, age / 0.7);
        ctx.translate(m.x, m.y - 10 - rise * 16);
        ctx.scale(1.3, 1.3);
        GIFT_ART.rose(ctx, age);
        ctx.strokeStyle = 'rgba(126, 87, 194, 0.85)';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 3; i += 1) {
          const show = Math.min(1, Math.max(0, (age - 0.4 - i * 0.18) / 0.25));
          if (!show) continue;
          ctx.beginPath(); ctx.arc(14 + i * 5, -10 - i * 3, 4 + i * 1.5, Math.PI * 0.9, Math.PI * (0.9 + 0.8 * show)); ctx.stroke();
        }
        if (age > 1.1) {
          const pop = Math.min(1, (age - 1.1) / 0.2);
          ctx.translate(-14, -22 - (age - 1.1) * 12);
          ctx.scale(pop, pop);
          GIFT_ART.heart(ctx, age);
        }
      } else if (m.kind === 'unwritten') {
        const rise = Math.min(1, age / 0.6);
        const x = run.x;
        const y = run.y - 78 - rise * 14;
        ctx.strokeStyle = '#ffd666';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(x, y, 16, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(29, 29, 34, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y - 16, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffd666';
        [[-18, -8], [18, -12]].forEach(([dx, dy], i) => {
          const drift = age * (14 + i * 4);
          ctx.beginPath(); ctx.arc(x + dx, y + dy - drift, 2, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.restore();
    });
  }

  function drawMechanics() {
    const run = getRun();
    if (!run || getState() !== 'running' || record.view.zen) return;
    const ctx = getCtx();
    const colors = getColors();
    const calm = reduced?.matches;
    const x = run.x;
    const y = run.y - (run.jumpT > 0 ? jumpLift() : 0);
    ctx.save();
    ctx.font = '700 9px "JetBrainsMono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Gifts over the hat.
    run.giftMax = run.giftMax || {};
    const live = GIFT_BADGES.filter(([key]) => run[key] > 0);
    GIFT_BADGES.forEach(([key]) => { if (!(run[key] > 0)) delete run.giftMax[key]; });
    live.forEach(([key, glyph, ink], i) => {
      const v = run[key];
      const max = (run.giftMax[key] = Math.max(run.giftMax[key] || 0, v));
      const a = -Math.PI / 2 + (i - (live.length - 1) / 2) * 0.42;
      const bx = x + Math.cos(a) * 34;
      const by = y - 70 + Math.sin(a) * 18;
      ctx.fillStyle = 'rgba(255, 252, 244, 0.92)';
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = mix(colors.ink, colors.paper, 0.75);
      ctx.lineWidth = 1;
      ctx.stroke();
      if (key !== 'echoes') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bx, by, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(v / max, 0, 1)); ctx.stroke();
      }
      ctx.fillStyle = ink;
      ctx.fillText(key === 'echoes' ? String(Math.ceil(v)) : glyph, bx, by + 0.5);
    });
    // Frame the carrier's footprint so a hop reads as separation from the road.
    ctx.fillStyle = 'rgba(26, 23, 36, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, run.y + 15, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // The catch: step toward the lean.
    if (run.wobble >= 0.24 && Math.abs(run.tiltDir || 0) >= 0.3 && !run.spill) {
      const side = Math.sign(run.tiltDir);
      const pulse = calm ? 1 : 0.9 + Math.sin(run.t * 9) * 0.1;
      const cx = clamp(x + side * 50, 24, W - 24);
      const cy = y - 18;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#123b39';
      ctx.beginPath();
      ctx.roundRect(cx - 22, cy - 10, 44, 31, 6);
      ctx.fill();
      ctx.strokeStyle = '#a9dfcb';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - side * 3, cy - 6); ctx.lineTo(cx + side * 3, cy); ctx.lineTo(cx - side * 3, cy + 6);
      ctx.moveTo(cx - side * 9, cy - 6); ctx.lineTo(cx - side * 3, cy); ctx.lineTo(cx - side * 9, cy + 6);
      ctx.stroke();
      ctx.font = '700 7px "JetBrainsMono", ui-monospace, monospace';
      ctx.fillStyle = '#effcf3';
      ctx.fillText('CATCH', cx - side * 3, cy + 13);
      ctx.globalAlpha = 1;
    }
    // A combo: its pips, and the time left to keep it going.
    if (run.combo >= 1 && run.comboT > 0) {
      const n = Math.min(run.combo, 6);
      const by = y - (live.length ? 98 : 80);   // over the hat (and its gifts): clear of the aura at the foot
      for (let i = 0; i < n; i += 1) {
        ctx.fillStyle = i >= 2 ? '#d6473e' : '#f2c14e';
        ctx.beginPath(); ctx.arc(x - (n - 1) * 4.5 + i * 9, by, 3, 0, Math.PI * 2); ctx.fill();
      }
      const w = 44 * clamp(run.comboT / 2.6, 0, 1);
      ctx.fillStyle = mix(colors.ink, colors.paper, 0.8);
      ctx.fillRect(x - 22, by + 6, 44, 2);
      ctx.fillStyle = '#d9a23a';
      ctx.fillRect(x - 22, by + 6, w, 2);
      if (run.combo >= 2) {
        ctx.font = '700 8px "JetBrainsMono", ui-monospace, monospace';
        ctx.fillStyle = colors.ink;
        ctx.fillText(`×${run.combo}`, x + (n - 1) * 4.5 + 14, by + 0.5);
      }
    }
    // Poise: stillness filling a ring under the feet.
    const need = poiseNeed();
    if (run.jumpT <= 0 && run.stillT > 0.08) {
      ctx.lineWidth = 1.6;
      if (poised()) {
        ctx.strokeStyle = 'rgba(242, 193, 78, 0.85)';
        ctx.beginPath(); ctx.ellipse(x, run.y + 17, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = mix(colors.ink, colors.paper, 0.55);
        ctx.beginPath(); ctx.ellipse(x, run.y + 17, 17, 5, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(run.stillT / need, 0, 1)); ctx.stroke();
      }
    }
    // Jazz pocket & intentional motif board-state compass underfoot: quiet and legible across settings.
    const m = run.motifState;
    if (run.jazzPocketT > 0) {
      ctx.strokeStyle = 'rgba(44, 139, 134, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.ellipse(x, run.y + 19, 22, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (m?.tension && m.safeDir) {
      const arrowX = x + m.safeDir * 28;
      const arrowY = run.y + 15;
      ctx.strokeStyle = m.tension === 'b9' ? colors.berry : colors.gold;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(arrowX - m.safeDir * 4, arrowY - 4);
      ctx.lineTo(arrowX + m.safeDir * 2, arrowY);
      ctx.lineTo(arrowX - m.safeDir * 4, arrowY + 4);
      ctx.stroke();
    }
    if (m?.hopHint) {
      ctx.strokeStyle = 'rgba(44, 139, 134, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, run.y - 54, 12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    skyFor,
    roadFrom,
    drawGroundFor,
    drawRoadside,
    moodOf,
    drawFace,
    GIFT_BADGES,
    drawPowerRing,
    drawGiftArt,
    drawMoments,
    drawMechanics
  };
}
