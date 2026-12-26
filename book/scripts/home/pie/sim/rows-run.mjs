/**
 * pie/sim/rows-run.mjs — things in the lanes: they come in rows, and every row leaves a way through.
 *
 * Moved out of pie-game.mjs (2026-12-04) without changing what it does. difficulty() is how hard the carry is now;
 * makeThing() builds one thing of a kind in a lane; spawnRow() lays the next row (what the chapter's leg, its rooms,
 * the garden, practice and the mimes allow, with a ditch at most once in DITCH_EVERY rows and always a way through);
 * hits() says whether a thing has reached the carrier. What it reads from the game comes in through deps: values by
 * value, and what changes or is made later (the run, the record, practice, the garden, the tuning) through getters.
 */

/** @param {Record<string, any>} deps */
export function initRowsRun(deps) {
  const {
    allowed, anthillsOn, challenge, CHAPTER_SCENE, clamp, drillWeight, formerLife, getGarden, getFolios = () => null, getParcels = () => null,
    getPractice, getRecord, getRun, getTUNE, gossipFrom, guide, inKind, LANE_W,
    laneFor, LANES, laneX, legTension, loafLift, markWonder, mimeGrudge, mimeInstead,
    mimesOn, passing, pick, progress, rand, recipeAvailableInChapter, roomThing, ROWS,
    rowY, scene, setting, tasteFor, tropeById, tunedLeg, tunedOn, visitChance,
    W, WIDE
  } = deps;

  /* ─── Things in the lanes: they come in rows, and every row leaves a way through ─── */
  const difficulty = () => clamp(getRun().t / 110 + (getRun().chapter - 1) * 0.025 + getRun().lap * 0.25, 0, 1);

  const makeThing = (kind, lane) => {
    const thing = { kind, y: -44, lane, x: laneX(lane), home: laneX(lane), w: 30, h: 30, fatal: true, born: getRun().t };
    switch (kind) {
      case 'post': thing.w = 24; thing.h = 24; break;
      case 'anthill': thing.w = 36; thing.h = 18; thing.fatal = false; break;   // a bump, never a spill
      case 'antgift': thing.w = 30; thing.h = 10; thing.fatal = false; break;
      case 'place': thing.w = 34; thing.h = 20; thing.fatal = false; break;   // a season's place: met, never a knock
      case 'dolphin': thing.w = 34; thing.h = 22; thing.fatal = false; break;   // the Ring Tide's: carries, never knocks
      case 'donut': thing.w = 24; thing.h = 22; thing.fatal = false; break;   // the Ring Tide's: a boost on the road
      case 'boonrose': thing.w = 22; thing.h = 26; thing.fatal = false; break;   // a rose sent on my side, laid by the road
      case 'banerose': thing.w = 30; thing.h = 26; break;   // a rose sent to the other side: thorns that knock
      case 'sack': thing.w = 48; thing.h = 34; thing.fatal = false; break;   // flour slows; it does not spill
      case 'puddle': thing.w = 54; thing.h = 18; thing.fatal = false; break;
      case 'snail': thing.w = 24; thing.h = 16; thing.vx = rand(-6, 6); break;
      case 'spool': thing.w = 18; thing.h = 18; thing.vx = pick([-1, 1]) * rand(30, 46); break;
      case 'pigeon': thing.w = 24; thing.h = 16; thing.vx = pick([-1, 1]) * rand(20, 34); thing.flap = rand(0, 6); break;
      case 'clerk': thing.w = 26; thing.h = 32; thing.vx = pick([-1, 1]) * 22; break;
      case 'wasps': thing.w = 26; thing.h = 22; thing.zig = rand(0, 6); break;
      case 'chair': thing.w = 30; thing.h = 26; break;
      case 'throne': thing.w = 34; thing.h = 36; break;
      case 'bread_neighbor': thing.w = 24; thing.h = 32; thing.loaf = Math.random() < 0.6; break;
      case 'clown': thing.w = 26; thing.h = 32; thing.fatal = false; thing.vx = 0; thing.honk = rand(0, 6); thing.want = 1; thing.fed = 0; thing.canWonder = rand(0, 1) < 0.28; thing.wonderT = 0; break;
      case 'switch': thing.w = 30; thing.h = 30; thing.fatal = false; break;
      case 'berry': thing.w = 24; thing.h = 22; thing.fatal = false; break;
      case 'boneberry': thing.w = 22; thing.h = 20; thing.fatal = false; break;
      case 'arrow': thing.w = 30; thing.h = 14; thing.fatal = false; thing.angle = pick([-0.5, -0.3, 0.3, 0.5]); break;
      case 'vane': thing.w = 18; thing.h = 40; thing.fatal = false; thing.ghost = true; thing.angle = pick([-0.45, 0.45]); break;
      case 'horn': thing.w = 26; thing.h = 26; thing.fatal = false; break;
      case 'baneberry': thing.w = 22; thing.h = 20; thing.fatal = false; break;
      case 'beaver': thing.w = 30; thing.h = 20; thing.fatal = false; thing.vx = pick([-1, 1]) * 8; break;
      case 'pile': thing.w = 40; thing.h = 14; thing.fatal = false; break;
      case 'pollen': thing.w = 38; thing.h = 14; thing.fatal = false; break;   // underfoot: dusts, never knocks
      case 'stone': thing.w = 30; thing.h = 24; break;
      case 'hole': thing.w = 34; thing.h = 18; break;
      case 'mime': thing.w = 24; thing.h = 34; break;
      case 'parcel': thing.w = 28; thing.h = 24; thing.fatal = false; break;   // for the next doorstep (parcels-run.mjs)
      case 'mimewall': thing.w = 40; thing.h = 40; break;
      case 'pane': thing.w = 34; thing.h = 30; break;
      case 'frost': thing.w = 50; thing.h = 20; thing.fatal = false; break;
      case 'furrow': thing.w = 56; thing.h = 16; thing.fatal = false; break;
      // The land's own: they wait a moment, higher up the lanes, then go about their business.
      case 'wonder': thing.w = 28; thing.h = 28; thing.fatal = false; thing.hover = rowY(pick([1, 2, 2, 3, 3])) - 18; thing.stay = 2.8; break;
      case 'egg': thing.w = 26; thing.h = 30; thing.fatal = false; thing.hover = rowY(ROWS - 1) - 18; thing.stay = 2.2; break;
      default: break;
    }
    // Things that drift stay near their own lane: the way through is never taken back.
    thing.range = LANE_W * 0.2;
    return thing;
  };

  /** Rows a ditch needs between it and the last one. */
  const DITCH_EVERY = 10;
  const spawnRow = () => {
    // Each chapter builds toward its end; a section break in the words is a breath in the lanes.
    // (With the chapter-tuned trial, the leg's own ~pace: a chapter that peaks early is busiest early.)
    // The road's busyness and a drill's (challenge.mjs, crafts.mjs); a drill also bends which things come more often.
    const drillIs = getPractice()?.drill() || 'none';
    const { road } = challenge();
    const d = clamp(difficulty() * (0.8 + legTension() * 0.4) * road.mult + road.add, 0, 1);
    const calm = getRun().breath > 0;
    // A trope the carry follows (⚙ Setup › Tropes): its own things come up the lanes a little more often.
    const followed = tropeById.get(getRecord().view.tropeFollow)?.faces?.lanes?.kinds || [];
    const follows = (kind) => (followed.includes(kind) ? 1.7 : 1) * drillWeight(drillIs, kind);
    const s = scene();
    // A tuned leg in its own place keeps the mix its line names (&kinds); a door to another place brings that place's.
    const own = tunedLeg()?.kinds && getRun().sceneId === (CHAPTER_SCENE[getRun().chapter] || 'lanes') ? tunedLeg().kinds : s.kinds;
    const kinds = own.filter(allowed);
    const solid = kinds.filter((kind) => !WIDE.has(kind));
    const solids = solid.length ? solid : [(tunedLeg() ? 'stone' : s.kinds.find((kind) => !WIDE.has(kind))) || 'post'];
    const lanes = [...Array(LANES).keys()];
    // The way through: never more than one step from the last. (Torch-ants light it.)
    getRun().safe = clamp(getRun().safe + pick([-1, 0, 0, 1]), 0, LANES - 1);
    getRun().ways.push({ y: -44, lane: getRun().safe });
    // Mr. BaneWAP's off switch rides on the way through, where it can always be reached.
    if (getRun().pendingSwitch && getRun().bane) {
      getRun().things.push(makeThing('switch', getRun().safe));
      getRun().pendingSwitch = false;
    }
    // Now and then a whole row with one opening, on the way through (at the table, the empty place).
    // Mr. BaneWAP's march brings Mimes Against WAP, whatever the place.
    // A ditch is the one row with no way round: it comes at most once in DITCH_EVERY rows, and a row it would have
    // been sooner is an ordinary row.
    const ditchRested = getRun().rows - (getRun().lastDitchRow ?? -DITCH_EVERY) >= DITCH_EVERY;
    const wide = kinds.filter((kind) => WIDE.has(kind) && (kind !== 'ditch' || ditchRested));
    const marching = getRun().pendingMarch && getRun().bane?.id === 'march' && !calm;
    if (marching || (!calm && wide.length && getRun().rows > 4 && Math.random() < 0.1 + d * 0.12)) {
      getRun().pendingMarch = false;
      const thing = makeThing(marching ? 'march' : pick(wide), getRun().safe);
      if (thing.kind === 'march') getRun().tally.mawSeen = true;
      if (thing.kind === 'ditch') { getRun().lastDitchRow = getRun().rows; guide('hop'); }
      thing.gap = thing.kind === 'ditch' ? -1 : getRun().safe;   // a ditch has no way round: only over
      thing.x = W / 2;
      thing.w = W;
      thing.h = thing.kind === 'table' ? 34 : thing.kind === 'march' ? 30 : thing.kind === 'ditch' ? 20 : 18;
      getRun().things.push(thing);
      getRun().rows += 1;
      return;
    }
    // A mime at the folio press takes a row to itself (folios-run.mjs): the way through is beside it.
    if (getFolios()?.takesRow({ at: progress(), calm, makeThing, safe: getRun().safe })) { getRun().tally.mawSeen = true; getRun().rows += 1; return; }
    const most = getRun().rows < 4 ? 1 : d < 0.3 ? 1 : d < 0.65 ? 2 : road.most;
    const count = calm ? 0 : 1 + Math.floor(Math.random() * most);
    const open = lanes.filter((lane) => lane !== getRun().safe).sort(() => Math.random() - 0.5);
    const blocked = new Set();
    for (const lane of open) {
      if (blocked.size >= count) break;
      if (blocked.has(lane)) continue;
      let kind = pick(solids);
      const own = solids.filter((solid) => followed.includes(solid) || drillWeight(drillIs, solid) > 1);
      if (own.length && Math.random() < 0.3) kind = pick(own);
      // A grudge the land holds turns a few more of a mime-keeping room's solid things into mimes, later on.
      if (mimesOn() && kind !== 'mime' && solids.includes('mime') && mimeInstead(mimeGrudge(), Math.random())) kind = 'mime';
      if (kind === 'dividers' || kind === 'mime') {
        const pair = [lane + 1, lane - 1].find((other) => other >= 0 && other < LANES && other !== getRun().safe && !blocked.has(other));
        if (pair == null) {
          kind = tunedLeg() && !allowed('post') ? 'stone' : 'post';   // (a tuned leg before Bonk City has no bronze posts)
        } else if (kind === 'mime') {
          // A mime, and beside it the wall it is miming: invisible, and also there.
          const mime = makeThing('mime', lane);
          guide('mime');
          mime.facing = Math.sign(pair - lane);
          if (mimesOn()) {
            mime.former = formerLife(Math.random());
            if (mime.former.panes) getRun().glassSeen = (getRun().glassSeen || 0) + 1;
          }
          const wall = makeThing('mimewall', pair);
          getRun().things.push(mime, wall);
          blocked.add(lane);
          blocked.add(pair);
          getRun().tally.mawSeen = true;
          continue;
        } else {
          const thing = makeThing('dividers', Math.min(lane, pair));
          thing.lanes = [Math.min(lane, pair), Math.max(lane, pair)];
          thing.x = (laneX(thing.lanes[0]) + laneX(thing.lanes[1])) / 2;
          thing.w = LANE_W * 2 - 14;
          thing.h = 22;
          getRun().things.push(thing);
          blocked.add(lane);
          blocked.add(pair);
          continue;
        }
      }
      getRun().things.push(makeThing(kind, lane));
      blocked.add(lane);
    }
    // Puddles (frost and furrows, in the field) and clowns in what is left; low things may lie on the way through.
    const free = lanes.filter((lane) => !blocked.has(lane));
    // Goods take lanes no other good took this row, and most often a step from the way through.
    const goodsTaken = new Set();
    const goodLane = (good) => {
      const lane = laneFor(good, free, goodsTaken, getRun().safe, Math.random);
      if (lane == null) { getRun().supply.owe(good); return null; }
      goodsTaken.add(lane);
      return lane;
    };
    // Whatever else comes to be met or taken keeps to a lane of its own in its row, where one is left.
    const spareLane = () => {
      const open = free.filter((lane) => !goodsTaken.has(lane));
      const lane = pick(open.length ? open : free);
      goodsTaken.add(lane);
      return lane;
    };
    const low = (s.low || ['puddle']).filter(allowed);
    if (low.length && Math.random() < 0.14 + d * 0.12 + (s.low ? 0.12 : 0)) getRun().things.push(makeThing(pick(low), pick(free)));
    // Pollen, now and then (garden-run.mjs), with the garden on or a garden drill.
    getGarden()?.inRow({ free, calm, weight: follows('pollen'), makeThing, place: (chance) => (getRun().supply.due('pollen', chance) ? goodLane('pollen') : null) });
    // The room passing leans the lanes its way (and, near its end, toward the next room's way).
    if (!calm) { const roomish = roomThing(free.filter((lane) => !getRun().things.some((t) => t.y < 0 && t.lane === lane))); if (roomish) getRun().things.push(roomish); }
    // The chapter's parcel, once (parcels-run.mjs).
    getParcels()?.inRow({ at: progress(), makeThing, lane: spareLane });
    // This chapter's wonders, in the order the leg reaches them. Ones already in your almanac wait a little longer.
    if (getRun().wonderQueue.length && progress() >= getRun().wonderQueue[0].at) {
      const wonder = makeThing('wonder', spareLane());
      wonder.wonder = getRun().wonderQueue.shift();
      if (wonder.wonder.known) wonder.stay = 3.5;
      // Its kind (kinds.mjs): an antique waits longest; a creature that stays, longer; an artifact lies on the road
      // in the near rows, where a step can reach it.
      const wk = wonder.wonder.kind;
      if (wk === 'antique') wonder.stay *= 1.8;
      else if (wonder.wonder.motion === 'stays') wonder.stay *= 1.5;
      if (wk === 'artifact') wonder.hover = rowY(pick([0, 1, 1])) - 10;
      wonder.y -= 50;
      getRun().things.push(wonder);
      markWonder(wonder.wonder.id, 'here');
    }
    // The Egg, now and then. It is not for taking.
    if (progress() >= getRun().eggAt) {
      getRun().eggAt = Infinity;
      const egg = makeThing('egg', spareLane());
      egg.y -= 70;
      getRun().things.push(egg);
    }
    // Piles of flour: a little crust underfoot, and a ramp for a thrown slice.
    // The neighbour's bread is in the land's flour once she knows you (pie/sim/neighbour.mjs).
    const pileLane = getRun().supply.due('pile', (0.16 + d * 0.06) * inKind('bone') * follows('pile') * loafLift(getRecord().neighbourly)) ? goodLane('pile') : null;
    if (pileLane != null) {
      const pile = makeThing('pile', pileLane);
      pile.y -= 20;
      getRun().things.push(pile);
    }
    // Baneberries: what Mr. BaneWAP is made of. Thicker on the ground while he is about, and where mimes are.
    const mimesAbout = getRun().things.some((other) => !other.wapped && (other.kind === 'mime' || other.kind === 'march'));
    const baneLane = allowed('baneberry') && getRun().supply.due('baneberry', (0.05 + (getRun().bane ? 0.16 : 0) + (mimesAbout ? 0.14 : 0) + (getRun().baneScent > 0 ? 0.1 : 0)) * inKind('bane') * follows('baneberry')) ? goodLane('baneberry') : null;
    if (baneLane != null) {
      const bane = makeThing('baneberry', baneLane);
      bane.y -= 50;
      getRun().things.push(bane);
    }
    // The torch-ants (pie-ants.mjs, the anthills trial): a hill by the road in the field and the lanes; now and then a
    // line of them rolling a boonberry home to it, or carrying a crumb and a scrap of the book to the crows.
    if (anthillsOn()) {
      if (['field', 'lanes'].includes(s.id) && !calm && Math.random() < 0.08 && !getRun().things.some((t) => t.kind === 'anthill' && t.y < 140)) {
        getRun().things.push(makeThing('anthill', pick(free)));
      }
      const hill = getRun().things.find((t) => t.kind === 'anthill' && !t.wapped && t.y > -40 && t.y < getRun().y - 160);
      if (hill && Math.random() < 0.2) {
        const away = [...Array(LANES).keys()].filter((l) => l !== hill.lane && Math.abs(l - hill.lane) <= 2);
        const berry = makeThing('berry', pick(away));
        berry.y = hill.y - rand(6, 26);
        berry.rollTo = hill.x;
        berry.rolled = true;
        getRun().things.push(berry);
      }
      if (Math.random() < 0.05) {
        const at = passing();
        const scrap = at ? gossipFrom(at.leg.paras, { from: at.i }) : null;
        if (scrap) {
          const gift = makeThing('antgift', pick(free));
          gift.vx = gift.x < W / 2 ? -22 : 22;
          gift.range = W * 2;
          gift.scrap = { ...scrap, chapter: at.leg.n };
          getRun().things.push(gift);
        }
      }
    }
    // A season's place by the road (pie-seasons.mjs, the seasons trial): now and then while the season is open; once
    // a chapter after it, for a reader who was there and kept the line.
    const setsKind = getRun().season?.season.kind || 'place';
    if (getRun().season && !calm && free.length && !getRun().things.some((t) => t.kind === setsKind && !t.gift && t.y < 220)) {
      if (getRun().season.mode === 'open' ? Math.random() < (setsKind === 'dolphin' ? 0.14 : 0.07) : !getRun().season.set) {
        const place = makeThing(setsKind, pick(free));
        place.faint = getRun().season.mode !== 'open';
        getRun().things.push(place);
        getRun().season.set = true;
      }
    }
    // What else a season sets while it is open: the Ring Tide's donuts, warm on the road.
    if (getRun().season?.mode === 'open' && !calm && free.length && getRun().season.season.extras?.length && Math.random() < 0.2) {
      getRun().things.push(makeThing(pick(getRun().season.season.extras), pick(free)));
    }
    // A slow beaver, now and then: they keep their own time, and lend it.
    if (allowed('beaver') && Math.random() < (0.06 + d * 0.04) * follows('beaver')) {
      const beaver = makeThing('beaver', spareLane());
      beaver.y -= 40;
      getRun().things.push(beaver);
    }
    // Boonberries, the filling: more often when the filling runs low.
    const berryLane = getRun().supply.due('berry', (getRun().filling < 0.3 ? 0.34 : 0.2) * inKind('boon') * follows('berry')) ? goodLane('berry') : null;
    if (berryLane != null) {
      const berry = makeThing('berry', berryLane);
      berry.y -= 60;
      getRun().things.push(berry);
    }
    // Boneberries, savoury: rare in most places, common in Bone.land, where they were first grown.
    const boneLane = allowed('boneberry') && getRun().supply.due('boneberry', (getRun().chapter === 10 ? 0.16 : 0.05) + (getRun().aura < 0.3 && getRun().filling < 0.3 ? 0.08 : 0)) ? goodLane('boneberry') : null;
    if (boneLane != null) {
      const bone = makeThing('boneberry', boneLane);
      bone.y -= 70;
      getRun().things.push(bone);
    }
    // The land points: arrows on the track and vanes by the lanes (from Four, where the weathercocks
    // vote), and now and then a horn that starts a game.
    if (allowed('arrow') && Math.random() < (getRun().mini?.id === 'alley' ? 0.85 : 0.06)) {
      const arrow = makeThing('arrow', spareLane());
      arrow.y -= 30;
      getRun().things.push(arrow);
    }
    if (allowed('vane') && !getRun().mini && Math.random() < 0.035) {
      const vane = makeThing('vane', pick([0, LANES - 1]));
      vane.y -= 20;
      getRun().things.push(vane);
    }
    if (allowed('horn') && !getRun().mini && Math.random() < getTUNE().horn_chance) {
      const horn = makeThing('horn', spareLane());
      horn.y -= 40;
      getRun().things.push(horn);
    }
    const clowns = (getRun().boon ? 0.62 : 0.14) * (s.id === 'plaza' ? 1.4 : 1) * challenge().clowns * follows('clown');
    if (allowed('clown') && Math.random() < clowns) {
      const lane = pick(free);
      const clown = makeThing('clown', lane);
      clown.y -= 30;
      // An appetite: one slice, or seconds, more often further into the book.
      clown.want = Math.random() < 0.18 + d * 0.45 ? (Math.random() < d * 0.4 ? 3 : 2) : 1;
      // And, with tastes (Setup › The company), what kind: only a kind that can be baked in this chapter.
      if (setting('tastes') === 'own') { clown.taste = tasteFor(Math.random, (id) => !tunedOn() || recipeAvailableInChapter(id, getRun().chapter)); guide('taste'); }
      getRun().things.push(clown);
    }
    // The neighbour, once she knows you, is by the road in other chapters too: a friend who steps aside, leaving a
    // heel of her loaf in the next lane.
    if (allowed('bread_neighbor') && !calm && !kinds.includes('bread_neighbor') && free.length > 1 && getRun().supply.due('neighbour', visitChance(getRecord().neighbourly, getRun().slip))) {
      const lane = spareLane();
      const her = makeThing('bread_neighbor', lane);
      Object.assign(her, { fatal: false, visit: true, loaf: true });
      her.y -= 30;
      getRun().things.push(her);
      const by = free.find((l) => Math.abs(l - lane) === 1 && !goodsTaken.has(l));
      if (by != null) { const heel = makeThing('pile', by); heel.y -= 30; heel.heel = true; getRun().things.push(heel); goodsTaken.add(by); }
    }
    getRun().rows += 1;
  };

  /* Forgiving by design: a near miss is a miss. Friends reach a little further; a (gathering) charm reaches wider still. */
  const hits = (thing) => {
    const py = getRun().y - 18;   // the pie rides at chest height
    const ph = 34;
    const pw = getRun().carrier.width * 0.85;
    const friendly = !thing.fatal;
    const charmReach = friendly && getRun().charm?.bracket === '()' ? 1.12 : 1;
    const reach = (thing.kind === 'clown' ? (getRun().boon ? 1.7 : 1.15) : friendly ? 1 : 0.76) * charmReach;
    const overlapY = Math.abs(thing.y - py) < (thing.h * reach + ph) / 2;
    if (!overlapY) return false;
    if (WIDE.has(thing.kind)) {
      const gapLeft = thing.gap * LANE_W - 4;
      const gapRight = (thing.gap + 1) * LANE_W + 4;
      return getRun().x - pw / 2 < gapLeft || getRun().x + pw / 2 > gapRight;
    }
    return Math.abs(thing.x - getRun().x) < (thing.w * reach + pw) / 2;
  };

  return { difficulty, hits, makeThing, spawnRow };
}
