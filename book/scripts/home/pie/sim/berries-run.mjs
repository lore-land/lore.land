/**
 * pie/sim/berries-run.mjs — the three berries, each a kind of foretelling (berries.json), and the wonders kept.
 *
 * Moved out of pie-game.mjs (2026-12-04) without changing what it does. laneAt() is the lane under a point; boon
 * glimpses, bane foretelling (foretell, tickForetold, FORETOLD) and bone flavour are the berries' powers; applyPower()
 * lends one to the carry; tickEcology() keeps the land's slow changes; wonderSway(), reachable(), keep() and meetEgg()
 * are how a wonder drifts, can be reached, is kept, and how the Egg is met. What it reads from the game comes in
 * through deps: values by value, and the run, the record and the colours through getters.
 */

/** @param {Record<string, any>} deps */
export function initBerriesRun(deps) {
  const {
    airborne, allowed, CARDS, carrierSpeak, chapterWords, clamp, collectWonder, getColors,
    getRecord, getRun, honkClear, jazzOn, KIND_SIGIL, LANE_W, LANES, laneX,
    lean, loadAlmanacData, makeThing, markWonder, panOf, pick, playTone, powerFor,
    powerMoments, progress, quiet, react, reduced, say, setAfterKeep, setting,
    sfx, showToast, spawnRing, TUNE, turnCard, voiceOn, warmthMark, whosePower,
    writeRecord
  } = deps;

  /* ─── The three berries, each a kind of foretelling (berries.json) ─── */
  const laneAt = (x) => clamp(Math.floor(x / LANE_W), 0, LANES - 1);
  const BOON_GLIMPSES = Object.freeze([
    'A boonberry, and for a moment you knew which way was clear. Whether the berry told you, or you remembered it, the lane does not say.',
    'It tasted of a lane you had not walked yet. Or you had walked it, and this was the second time.',
    'A little borrowed summer, and with it the way through, a breath before you needed it.',
    'Boof says they remember things kindly, before they happen. Nobody has asked her whether she means the berries or herself.'
  ]);
  let berryCanon = null;
  fetch('/book/content/world/berries.json').then((res) => (res.ok ? res.json() : null)).then((data) => { berryCanon = data?.berries || null; }).catch(() => {});
  const boneFlavour = () => {
    const bone = berryCanon?.bone;
    const region = bone?.chapters?.[String(getRun().chapter)];
    return bone?.flavours?.[region] || 'roast chestnut and sage';
  };
  /* A baneberry's foretelling: chaotic, and it comes because it was said. Sweetened, it says something kind. */
  const FORETOLD = Object.freeze({
    wasps: 'WASPS, THIS LANE',
    spool: 'A SPOOL WILL TRIP YOU',
    pigeon: 'A PIGEON FOR YOUR CRUST',
    stone: 'A STONE IN THE WAY',
    puddle: 'THE PIE WILL SLIDE',
    flinch: 'YOU WILL FLINCH HERE',
    berry: 'BOONBERRIES, THIS LANE'
  });
  function foretell(lane, { kindly = false } = {}) {
    if (getRun().prophecies.length >= 3) return;
    let what = 'berry';
    if (!kindly) {
      const knocks = ['wasps', 'spool', 'pigeon', 'stone', 'puddle'].filter(allowed);
      what = Math.random() < TUNE.flinch_chance || !knocks.length ? 'flinch' : pick(knocks);
    }
    getRun().prophecies.push({ lane, what, kindly, t: TUNE.foretell_after, dur: TUNE.foretell_after });
    if (kindly) getRun().foretold.kind += 1;
    else getRun().foretold.said += 1;
    sfx(kindly ? 'sweet' : 'foretell', 0, laneX(lane));
    if (!kindly && getRun().foretold.said === 1) {
      showToast('A baneberry foretells', 'Let past the pie, it says what will happen in its lane, and saying it is what brings it. Squash the next one and it never says.', 3600, 'flour');
    }
    say(kindly ? 'Sweetened, it foretells something kind: boonberries, in its lane.' : `A baneberry, let past, foretells: ${FORETOLD[what].toLowerCase()}. Said, it is on its way.`);
  }
  function tickForetold(dt) {
    getRun().prophecies.forEach((p) => { p.t -= dt; });
    getRun().prophecies.filter((p) => p.t <= 0).forEach((p) => {
      const x = laneX(p.lane);
      if (p.what === 'flinch') {
        // Self-fulfilling: whoever waits for it in that lane flinches, because they were waiting.
        if (laneAt(getRun().x) === p.lane) {
          getRun().wobble = Math.min(1.2, getRun().wobble + TUNE.flinch_tilt);
          getRun().foretold.came += 1;
          lean('flinched');
          sfx('fulfil', 0, x);
          getRun().tags.push({ x: getRun().x, y: getRun().y - 100, t: 0, text: 'FORETOLD · YOU FLINCHED' });
        } else {
          getRun().tags.push({ x, y: 70, t: 0, text: 'NOT HERE, THIS TIME' });
        }
        return;
      }
      const thing = makeThing(p.what, p.lane);
      thing.foretold = true;
      getRun().things.push(thing);
      if (!p.kindly) { getRun().foretold.came += 1; lean('foretold'); }
      sfx(p.kindly ? 'berry' : 'fulfil', 0, x, 60);
      getRun().tags.push({ x, y: 60, t: 0, text: p.kindly ? 'AS FORETOLD, KINDLY' : 'AS FORETOLD' });
    });
    getRun().prophecies = getRun().prophecies.filter((p) => p.t > 0);
  }
  function tickEcology(dt) {
    getRun().ecology.forEach((e) => {
      e.t -= dt;
      e.next -= dt;
      if (e.next > 0 || e.t <= 0) return;
      e.next = 1.4;
      const open = [0, 1, 2, 3, 4].filter((lane) => !getRun().things.some((t) => !t.wapped && laneAt(t.x) === lane && t.y < 40));
      if (!open.length) return;
      const thing = makeThing(e.kind, pick(open));
      thing.ecology = true;
      getRun().things.push(thing);
    });
    getRun().ecology = getRun().ecology.filter((e) => e.t > 0);
  }

  /** A power, applied: what its spell says, held to the ranges pie-powers.mjs allows. */
  function applyPower(power, { boost = 1, charmLit = 0 } = {}) {
    if (!power) return;
    const t = power.timed;
    const n = power.amounts;
    const c = power.charges;
    if (t.lit) getRun().lit = t.lit * boost + charmLit;
    if (t.lag) getRun().lag = Math.max(getRun().lag, t.lag * boost);
    if (t.unkept) getRun().unkept = Math.max(getRun().unkept, t.unkept * boost);
    if (t.warm) getRun().warm = Math.max(getRun().warm, t.warm);
    if (t.fed) getRun().fed = Math.max(getRun().fed, t.fed);
    if (t.glimpse) getRun().glimpse = Math.max(getRun().glimpse, t.glimpse);
    if (t.true_aim) getRun().trueAim = Math.max(getRun().trueAim, t.true_aim);
    if (n.crust) getRun().aura = Math.min(1, getRun().aura + n.crust * boost);
    if (n.filling) getRun().filling = Math.min(1, getRun().filling + n.filling * boost);
    if (c.echoes) getRun().echoes = c.echoes;
    if (c.frill) getRun().frill = (getRun().frill || 0) + c.frill;
    if (c.tin) getRun().tin = (getRun().tin || 0) + c.tin;
    if (power.acts.includes('level')) { getRun().wobble = 0; getRun().tiltDir = 0; getRun().steadied = 1.2; }
    if (power.acts.includes('ready')) getRun().sliceReady = 1;
    if (power.acts.includes('forgive')) getRun().shield = true;
    if (power.acts.includes('honk')) honkClear();
    const lasts = Math.max(4, ...Object.values(t));
    power.with.forEach((kind) => getRun().ecology.push({ kind, t: lasts, next: 0.5 }));
    power.without.forEach(quiet);
    getRun().powersUsed[power.id] = whosePower(power.id);
    // References the spell dispatches: its card turns (the first time), wherever it was applied.
    if (power.refs?.card && CARDS[power.refs.card]) turnCard(power.refs.card);
    // Somebody answers what the power does longest (pie-reactions.mjs, the reactions trial).
    const taken = powerMoments(power)[0];
    if (taken) react(taken);
    if (getRecord().sound && setting('music') !== 'quiet' && (power.acts?.length || Object.keys(t).length || Object.keys(c).length)) {
      playTone('power_story', power, panOf(getRun().x), 0);
    }
  }
  /* How the land's own move while they wait (kinds.mjs MOTIONS): a roamer wanders across the lanes, a swimmer
   * keeps to the seam between two, a lagger comes to where the carrier was a beat ago, a contrivance hums, an
   * antique or an artifact keeps still; the rest sway a little. */
  function wonderSway(thing, dt) {
    const w = thing.wonder || {};
    if (reduced?.matches) return 0;
    const t = getRun().t + thing.born;
    switch (w.motion) {
      case 'roams': return Math.sin(t * 0.9) * LANE_W * 0.7;
      case 'swims': return LANE_W / 2 * (Math.sin(t * 1.6) > 0 ? 1 : -1) + Math.sin(t * 5) * 2;
      case 'flies': return Math.sin(t * 2.6) * 10;
      case 'burrows': return Math.sin(t * 1.2) * 3;
      case 'lags': {
        // It drifts toward where the carrier was a beat ago.
        thing.lagX = thing.lagX ?? thing.home;
        thing.lagX += ((getRun().lastX ?? getRun().x) - thing.lagX) * Math.min(1, dt * 0.9);
        getRun().lastX = (getRun().lastX ?? getRun().x) + (getRun().x - (getRun().lastX ?? getRun().x)) * Math.min(1, dt * 1.2);
        return clamp(thing.lagX - thing.home, -LANE_W * 1.5, LANE_W * 1.5);
      }
      case 'stays': return 0;
      default: break;
    }
    if (w.kind === 'contrivance') return Math.sin(t * 40) * 1.2;   // it hums
    if (w.kind === 'antique' || w.kind === 'artifact') return 0;
    return Math.sin(t * 2) * 6;
  }
  /* Whether it can be kept from where the carrier is: a flier only from a hop, a burrower only from the ground. */
  function reachable(thing) {
    const motion = thing.wonder?.motion;
    const up = airborne();
    if ((motion === 'flies' && !up) || (motion === 'burrows' && up)) {
      if (!thing.saidHow) {
        thing.saidHow = true;
        getRun().tags.push({ x: thing.x, y: thing.y - 34, t: 0, text: motion === 'flies' ? 'IT FLIES · HOP TO KEEP' : 'IT BURROWS · KEEP YOUR FEET' });
      }
      return false;
    }
    return true;
  }
  function keep(thing) {
    const w = thing.wonder;
    thing.wapped = true;
    thing.wapT = 0.5;
    thing.spin = 0;
    thing.kept = true;
    getRun().kept += 1;
    getRun().lastWonderKind = w.kind;
    getRun().wonderChain = Math.min(6, (getRun().wonderChain || 0) + 1);
    getRun().wonderChainT = 6.5;
    (getRun().keptIds ||= []).push(w.id);
    lean('kept');
    const prog = progress();
    const mov = prog < 0.25 ? 'opening' : prog < 0.55 ? 'rising' : prog < 0.82 ? 'bridge' : 'turnaround';
    sfx(powerFor(w.id)?.refs?.sound || 'wonder', { kind: w.kind, id: w.id, found: true, movement: mov });
    spawnRing(thing.x, thing.y, 34, getColors().gold, 0.55);
    let isNew = false;
    let kept = null;
    try { kept = collectWonder(w.id, getRun().chapter); isNew = Boolean(kept?.isNew); } catch { /* kept in the run, if not the almanac */ }
    // The specimen card (specimen-card.mjs): the thing as the almanac draws it, the almanac's count, the chapter's set.
    loadAlmanacData().then((data) => {
      const all = data?.wonders || [];
      if (!kept || !all.length || !getRun()) return;
      const set = setAfterKeep(w.id, getRun().chapter, all, kept.state, kept.newPlace);
      getRun().specimen = { id: w.id, kind: w.kind, name: w.name, sigil: KIND_SIGIL[w.kind] || '@', isNew, total: Object.keys(kept.state).length, of: all.length, set, chapterWords: chapterWords(getRun().chapter), t: 0 };
      if (set.completed) {
        sfx('pantry', 'berry', getRun().x, getRun().y);
        spawnRing(getRun().x, getRun().y - 30, 60, getColors().gold, 0.9);
        setTimeout(() => showToast(`${chapterWords(getRun().chapter)} · its set complete`, `Every wonder that lives in this chapter, kept here. ${set.need} of ${set.need}: the almanac marks the chapter.`, 4200, 'wonder', 2), 1400);
        say(`${chapterWords(getRun().chapter)}: every wonder that lives here, kept here.`);
      }
    });
    // A wonder already in your almanac knows you and gives a little more; a [window] charm extends its light.
    const boost = w.known ? 1.2 : 1;
    const charmLit = getRun().charm?.bracket === '[]' ? 1.5 : 0;
    const gift = powerFor(w.id) || powerFor(w.kind) || powerFor('creature');
    applyPower(gift, { boost, charmLit });
    getRun().escort = { id: gift?.id || w.id, t: 3.5 };
    const sigil = KIND_SIGIL[w.kind] || '@';
    const syntaxAtom = `${sigil}${String(w.id || 'wonder').replace(/-/g, '_')}[${w.kind}]`;
    const chainN = getRun().wonderChain || 1;
    if (chainN >= 2) {
      getRun().sliceReady = Math.min(1, getRun().sliceReady + 0.08 * chainN);
      if (jazzOn()) getRun().jazzPocketT = Math.max(getRun().jazzPocketT || 0, 1.1 + chainN * 0.25);
      // Re-up auto-hop charges on chained wonders, at odds with pie poise (wobble).
      getRun().autoHopCharges = Math.min(3, (getRun().autoHopCharges || 0) + 1);
      getRun().wobble = Math.min(1.2, getRun().wobble + 0.07);
    }
    const chainLabel = chainN >= 2 ? ` · ♪×${chainN}${chainN >= 4 ? ' UPPER' : chainN >= 3 ? ' #11' : ' +9'}` : '';
    getRun().tags.push({ x: thing.x, y: thing.y - 30, t: 0, text: `${sigil} ${w.name.toUpperCase()} · ${syntaxAtom}${chainLabel}` });
    showToast(`${sigil} ${w.name}${isNew ? ' · new to your almanac' : ' · kept'}`, `${gift?.says || ''} (${syntaxAtom})`.trim(), 3200, gift?.refs?.voice || 'wonder');
    say(`${w.name}, kept${isNew ? ', and new to your almanac' : ''}. ${gift.says}`);
    markWonder(w.id, 'kept');
  }
  function meetEgg(thing) {
    thing.met = true;
    getRun().warm = 9;
    getRun().shield = true;
    lean('egg');
    sfx('egg');
    sfx('easter_egg', 'egg_warmth');
    spawnRing(thing.x, thing.y, 40, '#f0ad58', 0.65);
    if (voiceOn()) {
      carrierSpeak('egg', thing.x, thing.y);
      (getRun().marks ||= []).push(warmthMark(thing.x, thing.y - 6, getRun().eggs + 1));
    }
    getRun().eggs = (getRun().eggs || 0) + 1;
    getRecord().eggs = (getRecord().eggs || 0) + 1;
    writeRecord(getRecord());
    if (getRecord().eggs >= 3) {
      sfx('easter_egg', 'shepard');
    }
    getRun().tags.push({ x: thing.x, y: thing.y - 34, t: 0, text: 'WARM' });
    // It is not explained. It is only passed, close enough to feel.
    showToast('Something warm, egg-shaped', getRecord().eggs === 1 ? 'You did not take it. You are warmer anyway.' : 'It was there again. You did not take it this time either.', 3600, 'egg');
    say('Something warm and egg-shaped, passed close. The pie is held a little more level, and the next knock will be forgiven.');
  }

  return { applyPower, boneFlavour, BOON_GLIMPSES, foretell, FORETOLD, keep, laneAt, meetEgg, reachable, tickEcology, tickForetold, wonderSway };
}
