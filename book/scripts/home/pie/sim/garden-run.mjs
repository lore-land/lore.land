/**
 * pie/sim/garden-run.mjs — the garden, in play (Setup › Company › Garden, or a garden drill).
 *
 * The decisions are garden.mjs's; this moves the ants, the bees and the sprouts through a carry, and says what
 * happened. The game hands in what it already has: the run, its settings, its lean, its sounds, its tags.
 */
import { GARDEN, POLLEN_ODDS, beeStep, dusting, growthOf, nextPlanting, pollinates, ripensInto } from './garden.mjs';
import { drawCreature } from '../render/fauna.mjs';

/** @param {object} deps */
export function initGardenRun({
  getRun, getState, gardenOn, drillOn, jazz, perks, W, LANES, LANE_W, laneX, rand, pick,
  airborne, allowed, lean, sfx, spawnRing, getColors, mix, say, met, meet, scene, reduced
}) {
  const g = () => {
    const run = getRun();
    if (!run.garden) run.garden = { plantIn: nextPlanting(Math.random(), { drill: drillOn(), scene: scene().id }) * 0.5, planters: [], bees: [], dusted: 0, dustCount: 0, puffs: [] };
    return run.garden;
  };

  /** Pollen in a row, now and then, in a free lane: more in the field, more in a garden drill. */
  function inRow({ free, calm, weight, makeThing, place = null }) {
    const run = getRun();
    if (!gardenOn() || calm || !free.length) return;
    // The game's supply (pie/sim/supply.mjs) says when and where: as often as the odds, never two in a flood.
    const chance = (POLLEN_ODDS[scene().id] ?? 0.05) * weight;
    const lane = place ? place(chance) : Math.random() < chance ? pick(free) : null;
    if (lane != null) {
      const pollen = makeThing('pollen', lane);
      pollen.y -= 24;
      run.things.push(pollen);
    }
  }

  /** The carrier walks into pollen. */
  function dusted(thing) {
    const run = getRun();
    if (thing.trodden || airborne()) return;
    thing.trodden = true;
    const p = perks();
    const d = dusting({ jazz: jazz() });
    const st = g();
    st.dusted = Math.max(st.dusted, d.seconds + p.dustSeconds);
    st.dustCount = 0;
    const bees = d.bees + p.extraBee;
    for (let i = 0; i < bees; i += 1) st.bees.push({ x: run.x + rand(-20, 20), y: run.y - 30 + rand(-10, 10), target: null, t: rand(0, 2) });
    if (!reduced?.matches) for (let i = 0; i < 14; i += 1) st.puffs.push({ x: run.x + rand(-14, 14), y: run.y - 6, vx: rand(-50, 50), vy: rand(-60, -10), t: 0.8 });
    sfx('brush', 0, thing.x, thing.y);
    run.tags.push({ x: run.x, y: run.y - 64, t: 0, text: jazz() ? 'DUSTED · BEES, SWINGING' : 'DUSTED · BEES COMING' });
    if (!met('garden-dusted')) {
      meet('garden-dusted');
      say('Pollen. While the dust lasts, pass close to the ants’ sprouts and they ripen into boonberries; the bees will fly to the ones you cannot reach.');
    }
  }

  function pollinate(sprout, by) {
    const run = getRun();
    const st = g();
    sprout.pollinated = true;
    st.dustCount += 1;
    lean('pollinated');
    run.tags.push({ x: sprout.x, y: sprout.y - 22, t: 0, text: by === 'bee' ? '✿ A BEE POLLINATES' : '✿ POLLINATED' });
    sfx('deft', 0, sprout.x, sprout.y);
    spawnRing(sprout.x, sprout.y, 20, getColors().gold, 0.5);
    if (st.dustCount === GARDEN.chorus) {
      lean('chorus');
      sfx('pantry', 'berry', sprout.x, sprout.y);
      run.tags.push({ x: W / 2, y: 150, t: 0, text: 'THE BEES TAKE A CHORUS' });
      say('Three sprouts in one dusting: the bees take a chorus.');
    }
  }

  function ripen(sprout) {
    const run = getRun();
    sprout.ripe = true;
    const into = ripensInto(sprout);
    if (into === 'baneberry' && !allowed('baneberry')) {
      // Before the book has baneberries, a sprout nobody tended only goes to seed.
      sprout.withered = true;
      run.tags.push({ x: sprout.x, y: sprout.y - 18, t: 0, text: 'GONE TO SEED' });
      return;
    }
    sprout.kind = into;
    sprout.ghost = false;
    sprout.w = into === 'berry' ? 24 : 22;
    sprout.h = into === 'berry' ? 22 : 20;
    sprout.fromGarden = true;
    if (into === 'berry') run.tags.push({ x: sprout.x, y: sprout.y - 22, t: 0, text: 'RIPE · A BOONBERRY' });
    else { lean('went_bane'); run.tags.push({ x: sprout.x, y: sprout.y - 22, t: 0, text: 'UNTENDED · A BANEBERRY' }); }
  }

  /** Each frame of a running carry. */
  function step(dt) {
    const run = getRun();
    if (!run || getState() !== 'running') return;
    const on = gardenOn();
    const st = g();
    st.dusted = Math.max(0, st.dusted - dt);
    // The ants: when it is time, a column comes up beside the carrier and runs ahead up a lane to plant.
    if (on) {
      st.plantIn -= dt;
      if (st.plantIn <= 0 && run.breath <= 0 && st.planters.length < 2) {
        st.plantIn = nextPlanting(Math.random(), { drill: drillOn(), scene: scene().id });
        const lanes = [...Array(LANES).keys()].filter((l) => l !== run.lane && Math.abs(l - run.lane) <= 2);
        const lane = pick(lanes.length ? lanes : [...Array(LANES).keys()]);
        st.planters.push({ lane, x: laneX(lane), y: run.y + 20, goal: run.y - GARDEN.plantAhead, planted: false, leave: lane < LANES / 2 ? -1 : 1, t: 0 });
        if (!met('garden-ants')) {
          meet('garden-ants');
          say('Torch-ants, running ahead to plant. Whatever they plant ripens by the time it reaches you: a boonberry if it was pollinated, a baneberry if nobody tended it.');
        }
      }
    }
    st.planters.forEach((p) => {
      p.t += dt;
      if (!p.planted) {
        p.y -= GARDEN.antSpeed * dt;
        if (p.y <= p.goal) {
          p.planted = true;
          const sprout = { kind: 'sprout', lane: p.lane, x: p.x, home: p.x, y: p.y, w: 20, h: 20, fatal: false, ghost: true, born: run.t, range: 0, growth: 0 };
          run.things.push(sprout);
        }
      } else {
        p.x += p.leave * 120 * dt;
        p.y += run.speed * dt;
      }
    });
    st.planters = st.planters.filter((p) => p.x > -40 && p.x < W + 40);
    // The sprouts, growing, pollinated by a dusted carrier passing close, ripening at the reach of the pie.
    const sprouts = run.things.filter((t) => t.kind === 'sprout' && !t.withered);
    sprouts.forEach((s) => {
      s.growth = growthOf(s.y, run.y);
      if (pollinates(s, { x: run.x, y: run.y, dusted: st.dusted, laneW: LANE_W })) pollinate(s, 'carrier');
      if (!s.ripe && s.y >= run.y - GARDEN.ripensAt) ripen(s);
    });
    run.things = run.things.filter((t) => !(t.kind === 'sprout' && t.withered && t.y > run.y + 40));
    // The bees: to the sprouts while the dust lasts, then off over the hedge.
    st.bees.forEach((bee) => {
      if (st.dusted > 0 || bee.target) {
        const got = beeStep(bee, dt, { sprouts, bees: st.bees, home: { x: run.x, y: run.y } });
        if (got) pollinate(got, 'bee');
      } else {
        bee.gone = true;
        bee.y -= 160 * dt;
        bee.x += Math.sin(bee.t * 5) * 40 * dt;
        bee.t += dt;
      }
    });
    st.bees = st.bees.filter((b) => !(b.gone && b.y < -30));
    st.puffs.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.t -= dt; });
    st.puffs = st.puffs.filter((p) => p.t > 0);
  }

  /** Over the road, after the carrier: the ant columns, the bees, the pollen on the carrier. */
  function draw(ctx) {
    const run = getRun();
    if (!run?.garden) return;
    const st = run.garden;
    const colors = getColors();
    const paint = (tone) => ({ fill: mix(tone, colors.paper, 0.3), line: mix(tone, colors.ink, 0.55), glow: mix(colors.gold, 'rgb(255, 244, 214)', 0.35), light: mix(colors.paper, 'rgb(255, 255, 255)', 0.5) });
    st.planters.forEach((p) => {
      for (let k = 0; k < 4; k += 1) drawCreature(ctx, 'ant', { x: p.x + Math.sin(k * 2.1) * 3, y: p.y + k * 10, s: 0.62, t: p.t * 6 + k, flip: p.planted ? p.leave > 0 : false, ...paint(colors.hearth) });
    });
    if (st.dusted > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, st.dusted / 1.5) * 0.7;
      ctx.fillStyle = '#f2c94c';
      for (let i = 0; i < 9; i += 1) {
        const a = (run.t * 2 + i * 0.7);
        ctx.beginPath(); ctx.arc(run.x + Math.cos(a) * (14 + (i % 3) * 5), run.y - 20 + Math.sin(a * 1.3) * 12, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    st.puffs.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.t) * 0.8;
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // Where each bee is taking its pollen: a faint dotted line to the sapling it has chosen.
    st.bees.forEach((bee) => {
      const to = bee.target;
      if (!to || to.pollinated || to.withered || to.ripe) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(bee.x, bee.y); ctx.lineTo(to.x, to.y - 6); ctx.stroke();
      ctx.restore();
    });
    st.bees.forEach((bee) => drawCreature(ctx, 'bee', { x: bee.x, y: bee.y, s: 0.75, t: bee.t * 3, flip: Boolean(bee.target && bee.target.x > bee.x), ...paint(colors.gold) }));
  }

  return { inRow, dusted, step, draw };
}

/* ─── The two things on the road the garden adds, drawn ─── */

/** A sprout: a stem that grows with the road, a bud that blooms gold once pollinated, or browns once gone to seed. */
export function drawSprout(ctx, thing, { colors, mix }) {
  const k = 0.35 + 0.65 * (thing.growth || 0);
  const { x, y } = thing;
  ctx.save();
  ctx.strokeStyle = thing.withered ? mix(colors.muted, colors.paper, 0.3) : mix(colors.accent, colors.ink, 0.25);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.fillStyle = mix(colors.ink, colors.paper, 0.75);
  ctx.beginPath(); ctx.ellipse(x, y + 8, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.quadraticCurveTo(x - 3, y + 8 - 10 * k, x, y + 8 - 18 * k); ctx.stroke();
  ctx.fillStyle = thing.withered ? mix(colors.muted, colors.paper, 0.4) : mix(colors.accent, colors.paper, 0.2);
  [-1, 1].forEach((side) => { ctx.beginPath(); ctx.ellipse(x + side * 5 * k, y + 8 - 9 * k, 4.5 * k, 2.2 * k, side * 0.6, 0, Math.PI * 2); ctx.fill(); });
  // Grown past two thirds, the sprout is a sapling: a second, higher pair of leaves, and a bark-dark lower stem.
  if ((thing.growth || 0) > 0.66 && !thing.withered) {
    ctx.strokeStyle = mix(colors.hearth, colors.ink, 0.35);
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x - 1, y + 8 - 8 * k); ctx.stroke();
    ctx.fillStyle = mix(colors.accent, colors.paper, 0.05);
    [-1, 1].forEach((side) => { ctx.beginPath(); ctx.ellipse(x + side * 4.2 * k, y + 8 - 14.5 * k, 3.8 * k, 1.9 * k, side * 0.9, 0, Math.PI * 2); ctx.fill(); });
  }
  const bud = 2.5 + 4 * k;
  ctx.fillStyle = thing.withered ? mix(colors.hearth, colors.muted, 0.6) : thing.pollinated ? '#f2c94c' : mix(colors.berry, colors.paper, 0.35);
  ctx.beginPath(); ctx.arc(x, y + 8 - 18 * k, bud, 0, Math.PI * 2); ctx.fill();
  if (thing.pollinated && !thing.withered) {
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y + 8 - 18 * k, bud + 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** A pile of pollen: three soft gold heaps, the middle one highest, a few grains in the air; trodden, a footprint. */
export function drawPollen(ctx, thing, { run, reduced }) {
  const { x, y } = thing;
  ctx.save();
  ctx.globalAlpha = thing.trodden ? 0.4 : 1;
  ctx.strokeStyle = 'rgba(140, 100, 14, 0.7)';
  ctx.lineWidth = 1.1;
  // Back heaps first, then the high one in front of them, each with a lit crown.
  [[-9, 5, 9, 6], [9, 5, 9, 5.5], [0, 4, 11, 9]].forEach(([dx, base, rx, ry]) => {
    ctx.fillStyle = '#e8b93a';
    ctx.beginPath(); ctx.ellipse(x + dx, y + base, rx, ry, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7da7a';
    ctx.beginPath(); ctx.ellipse(x + dx - rx * 0.2, y + base - ry * 0.55, rx * 0.45, ry * 0.3, -0.2, 0, Math.PI * 2); ctx.fill();
  });
  if (thing.trodden) {
    ctx.fillStyle = 'rgba(90, 64, 10, 0.55)';
    ctx.beginPath(); ctx.ellipse(x + 1, y + 2, 3.2, 5, 0.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(242, 201, 76, 0.85)';
  for (let i = 0; i < 6; i += 1) {
    const drift = reduced?.matches ? 0 : Math.sin((run?.t || 0) * 2 + i) * 3;
    ctx.beginPath(); ctx.arc(x - 13 + i * 5.2 + drift, y - 8 - (i % 3) * 4, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
