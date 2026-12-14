/**
 * pie/sim/stepping.mjs — stepping: across the scene, a lane at a time.
 *
 * Moved out of pie-game.mjs (2026-12-04) without changing what it does. step() and climb() move the carrier a lane
 * or a rung; jump(), hopPhase(), inHang(), jumpLift() and airborne() are the hop and where it is; shove() is a push
 * from the side, and jostle() what it does to the pie. What it reads from the game comes in through deps: values by
 * value, and what changes or is made later (the state, the run, the colours, the tuning, practice) through getters.
 */

/** @param {Record<string, any>} deps */
export function initStepping(deps) {
  const {
    bakeRecipe, byMoments, catchPlan, challenge, CHARACTERS, clamp, domainTune, getColors, getPractice,
    getRun, getState, getTUNE, heardAct, HEART, HOP_HANG, hopCurve, impact,
    JUMP_DUR, LANES, laneX, lean, LOW, maneuver, meanwhile, noteSpark,
    panOf, patternStep, playBoardMotifCue, rand, recipeHandlingFor, recipeIdNow, reduced, resolveMotifTension,
    richness, ROWS, say, setBoardPosition, sfx, SLIPS, spawnRing, spill,
    start, stepAtEdge, whole, WIDE
  } = deps;

  /* ─── Stepping: across the scene, a lane at a time ─── */
  // One pending direction per axis. A new destination supersedes both.
  const readyAt = 0.45;
  function flushSteps() {
    const run = getRun();
    if (run.target) {
      run.queuedStep = run.queuedClimb = 0;
      return;
    }
    if (getState() !== 'running') return;
    if (run.queuedStep && run.moveT >= readyAt) step(run.queuedStep);
    if (run.queuedClimb && run.moveYT >= readyAt) climb(run.queuedClimb);
  }

  const step = (dir, following = false) => {
    if (getState() === 'title' || getState() === 'over') {
      start();
      return;
    }
    if (getState() !== 'running') return;
    if (!following) getRun().target = null;
    const waiting = !getRun().teeter && getRun().moveT < readyAt;
    getRun().queuedStep = waiting ? dir : 0;
    if (waiting) return;
    // Frost underfoot: the next step slides a lane further.
    const slid = getRun().slideT > 0 && clamp(getRun().lane + dir * 2, 0, LANES - 1) !== clamp(getRun().lane + dir, 0, LANES - 1);
    const next = clamp(getRun().lane + dir * (slid ? 2 : 1), 0, LANES - 1);
    if (next === getRun().lane) {
      getRun().wobble = Math.min(1, getRun().wobble + 0.08); // bumping the edge of the lane jostles it a little
      getRun().tiltDir = clamp(getRun().tiltDir + dir * 0.45, -1, 1);
      setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
      sfx('bump', dir);
      playBoardMotifCue({ action: 'maneuver', kind: 'bump', lane: getRun().lane, row: getRun().row, dir });
      return;
    }
    if (slid) {
      getRun().slideT = 0;
      getRun().tags.push({ x: laneX(next), y: getRun().y - 84, t: 0, text: 'SLID' });
    }
    const plan = catchPlan(getRun(), LANES);
    const swung = maneuver('step');
    const prevLane = getRun().lane;
    const towardSafe = Boolean(getRun().motifState?.tension && getRun().motifState.safeDir === Math.sign(dir));
    const diagonal = getRun().t - (getRun().lastClimb ?? -9) < 0.26;
    getRun().from = getRun().x;
    getRun().lane = next;
    getRun().moveT = 0;
    getRun().dir = dir;
    getRun().stillT = 0;
    if (towardSafe) resolveMotifTension('steered');
    // At the edge (heart.mjs): a step toward the lean catches the pie; any other step and it falls.
    if (getRun().teeter) {
      if (stepAtEdge(dir, getRun().tiltDir) === 'fell') { const c = getRun().teeter.cause; getRun().teeter = null; spill(c); return; }
      getRun().teeter = null;
      getRun().wobble = HEART.caughtAt;
      getRun().tiltDir *= 0.2;
      getRun().hurtT = Math.max(getRun().hurtT, HEART.caughtGrace);
      getRun().edgeCool = challenge().edge.cool;
      getRun().steadied = Math.max(getRun().steadied, 1);
      getRun().tags.push({ x: laneX(next), y: getRun().y - 84, t: 0, text: 'CAUGHT AT THE EDGE' });
      spawnRing(laneX(next), getRun().y - 18, 46, getColors().gold, 0.8);
      getRun().hitStop = 0.08;
      sfx('catch', 1);
      lean('edge_caught');
      meanwhile(CHARACTERS[getRun().carrier.id] ? getRun().carrier.id : 'boof', 'surprised', '!');
      setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
      return;
    }
    // Stepping under the tilt catches the balance instead of adding to the wobble.
    if (plan.dir === dir) {
      const steep = getRun().wobble;
      const jazzCatchBonus = swung.swung ? 0.05 : 0;
      getRun().wobble = Math.max(0, getRun().wobble - (plan.relief + jazzCatchBonus));
      getRun().tiltDir *= 0.25;
      getRun().steadied = Math.max(getRun().steadied, swung.swung ? 0.95 : 0.75);
      getRun().tags.push({ x: laneX(next), y: getRun().y - 84, t: 0, text: (plan.quick ? 'QUICK' : swung.swung ? 'SWUNG' : 'CATCH') + ' −' + Math.round((plan.relief + jazzCatchBonus) * 100) + '%' });
      spawnRing(laneX(next), getRun().y - 18, 28, getColors().gold);
      setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
      if (getRun().motifState?.tension) resolveMotifTension('caught');
      sfx('catch', steep);
      lean('caught');
      if (byMoments() && steep >= 0.34 && whole() && richness() >= 0.42) {
        bakeRecipe('tempered', 3, 'Steep catch tempered the glaze into fast, bouncing slices.');
      }
      if (!getRun().caughtSaid) {
        getRun().caughtSaid = true;
        say('Step toward the low side. Catch it early for double relief.');
      }
      return;
    }
    getRun().tiltDir = clamp(getRun().tiltDir * 0.55 + dir * 0.55, -1, 1);
    setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
    sfx(slid ? 'slide' : 'step', { dir, lane: getRun().lane, row: getRun().row });
    getRun().stepBeat = ((getRun().stepBeat || 0) + 1) % 16;
    getRun().cleanSteps = (getRun().cleanSteps || 0) + 1;
    if (getRun().cleanSteps === 18) noteSpark('quiet_stretch', { chapter: getRun().chapter });
    if (slid || diagonal || towardSafe || patternStep(String(domainTune('characters').pattern_mode || 'euclid'), getRun().stepBeat).active) {
      playBoardMotifCue({ action: 'maneuver', kind: slid ? 'slide' : 'step', pan: panOf(getRun().x), lane: getRun().lane, row: getRun().row, prevLane, prevRow: getRun().row, towardSafe, diagonal, dir });
    }
    heardAct('step', { dir });
    const stepFactor = diagonal ? 0.6 : 1;
    jostle((swung.swung ? 0.55 : 1) * stepFactor);
  };

  /* Ahead and back: up the lanes toward what is coming, or down toward the start line. */
  const climb = (dir, following = false) => {
    if (getState() === 'title' || getState() === 'over') {
      start();
      return;
    }
    if (getState() !== 'running') return;
    if (!following) getRun().target = null;
    const waiting = getRun().moveYT < readyAt;
    getRun().queuedClimb = waiting ? dir : 0;
    if (waiting) return;
    const next = clamp(getRun().row + dir, 0, ROWS - 1);
    if (next === getRun().row) {
      getRun().wobble = Math.min(1, getRun().wobble + 0.06);
      setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
      sfx('bump', dir);
      playBoardMotifCue({ action: 'maneuver', kind: 'bump', pan: panOf(getRun().x), lane: getRun().lane, row: getRun().row, dir });
      return;
    }
    const swung = maneuver('climb');
    const prevRow = getRun().row;
    const diagonalBool = getRun().t - getRun().lastStep < 0.26;
    const diagonal = diagonalBool ? 0.55 : 1;
    getRun().lastClimb = getRun().t;
    getRun().fromY = getRun().y;
    getRun().row = next;
    getRun().moveYT = 0;
    getRun().stillT = 0;
    setBoardPosition({ lane: getRun().lane, row: getRun().row, lanes: LANES, rows: ROWS });
    sfx('climb', { dir, lane: getRun().lane, row: getRun().row });
    getRun().stepBeat = ((getRun().stepBeat || 0) + 1) % 16;
    getRun().cleanSteps = (getRun().cleanSteps || 0) + 1;
    if (getRun().cleanSteps === 18) noteSpark('quiet_stretch', { chapter: getRun().chapter });
    playBoardMotifCue({ action: 'maneuver', kind: 'climb', pan: panOf(getRun().x), lane: getRun().lane, row: getRun().row, prevLane: getRun().lane, prevRow, diagonal: diagonalBool, dir });
    heardAct('climb', { dir });
    jostle(0.8 * diagonal * (swung.swung ? 0.55 : 1));
  };

  /* A hop: low things pass under it. It rises, hangs, and lands. Another hop pressed while
   * it is in the air is remembered, and leaves the ground again as soon as this one is down. */
  const hopPhase = () => (getRun()?.jumpT > 0 ? clamp(1 - getRun().jumpT / JUMP_DUR, 0, 1) : 0);
  const inHang = () => { const u = hopPhase(); return u >= HOP_HANG[0] && u <= HOP_HANG[1]; };
  const jumpLift = () => (getRun()?.jumpT > 0 ? hopCurve(hopPhase()) * getTUNE().hop_lift * (getRun().hopPower || 1) * recipeHandlingFor(recipeIdNow()).hopLift : 0);
  const airborne = () => jumpLift() > 9;
  function hopTiming(swung = false) {
    const run = getRun();
    const jazz = swung || run.jazzPocketT > 0 ? 1.24 : 1;
    const full = getTUNE().hop_window * (run.carrier.id === 'clerk' ? 1.4 : 1) * jazz * (getPractice()?.perks().chainWindow ?? 1);
    const left = run.jumpT <= 0 && run.lastHopGood ? Math.max(0, full - (run.t - (run.lastLand ?? -9))) : 0;
    return { full, left };
  }
  const jump = () => {
    if (getState() === 'title' || getState() === 'over') {
      start();
      return;
    }
    if (getState() !== 'running') return;
    if (getRun().jumpT > 0 || getRun().jumpCool > 0) {
      getRun().hopWant = true;
      return;
    }
    getRun().hopWant = false;
    getRun().inTimeAtHop = getRun().inTime || 0;
    heardAct('hop');
    const swung = maneuver('hop');
    if (getRun().motifState?.hopHint) resolveMotifTension('hopped');
    // A deft hop right as a low hazard reaches the carrier lands steadier and readies a slice.
    const grazing = getRun().things.some((th) => !th.wapped && !th.cleared && !th.knocked && LOW.has(th.kind) && (th.fatal || SLIPS.has(th.kind))
      && Math.abs(th.y - getRun().y) < 42
      && (WIDE.has(th.kind) ? th.gap !== getRun().lane : Math.abs(th.x - getRun().x) < (th.w + 24) / 2));
    getRun().deftHop = grazing;
    getRun().stillT = 0;

    // A chain: hop again soon after a good landing and the next hop goes higher; the third is a high
    // hop, which clears the lighter tall things too (=hop_window, =hop_chain).
    const quick = hopTiming(swung.swung).left > 0;
    getRun().jumpT = JUMP_DUR;
    getRun().hopChain = quick ? Math.min(3, (getRun().hopChain || 0) + 1) : 0;
    getRun().hopPower = 1 + getRun().hopChain * getTUNE().hop_chain;
    getRun().highHop = getRun().hopChain >= 2;
    if (getRun().hopChain) impact('hop', getRun().x, getRun().y - 74, { scale: 0.45 + getRun().hopChain * 0.25, word: getRun().highHop ? 'HIGH HOP!' : 'HOP HOP!' });
    if (!reduced?.matches) for (let i = 0; i < 6; i += 1) getRun().puffs.push({ x: getRun().x + rand(-10, 10), y: getRun().y + 14, vx: rand(-50, 50), vy: rand(-30, -5), t: 0.3 });
    getRun().wobble = Math.min(1.2, getRun().wobble + (grazing ? 0.01 : 0.025));
    sfx('hop', getRun().hopChain);
    spawnRing(getRun().x, getRun().y + 12, 22, getColors().ink, 0.45);
    if (!getRun().jumpSaid) {
      getRun().jumpSaid = true;
      say('A hop. Low things pass under it: stones, snails, spools, puddles, frost, flour, a fallen banner.');
    }
  };

  /* Every step tilts the pie; hurried steps more; a thin pie, and Mr. BaneWAP's tax, more again. */
  function jostle(k) {
    const hurried = getRun().t - getRun().lastStep < 0.28;
    getRun().lastStep = getRun().t;
    const taxed = (getRun().bane?.id === 'tax' ? 1.8 + getRun().dust * 0.6 : 1) * (whole() ? 1 : 1.35);
    getRun().wobble = Math.min(1.2, getRun().wobble + (hurried ? getRun().carrier.hurried * (getPractice()?.perks().rushFactor ?? 1) : getRun().carrier.wobble) * taxed * k * (getRun().fed > 0 ? 0.6 : 1) * challenge().jostle);
    if (getRun().bane?.id === 'tax') getRun().tags.push({ x: getRun().x, y: getRun().y - 76, t: 0, text: 'TAX' });
  }

  /* An involuntary step: Mr. BaneWAP's rented wind. */
  const shove = (dir) => {
    getRun().stillT = 0;
    getRun().tiltDir = clamp(getRun().tiltDir + dir * 0.65, -1, 1);
    const next = clamp(getRun().lane + dir, 0, LANES - 1);
    if (next === getRun().lane) {
      getRun().wobble = Math.min(1.2, getRun().wobble + 0.12);
      return;
    }
    getRun().from = getRun().x;
    getRun().lane = next;
    getRun().moveT = 0;
    getRun().dir = dir;
    getRun().wobble = Math.min(1.2, getRun().wobble + 0.1);
  };

  return { airborne, climb, flushSteps, hopTiming, hopPhase, inHang, jump, jumpLift, shove, step };
}
