/**
 * pie/sim/recipes-run.mjs — recipes involving tilt, rooms of ingredients, jazz maneuvers, and motif interpretation.
 *
 * Moved out of pie-game.mjs (2026-12-04) without changing what it does. It knows the recipe now (recipeIdNow,
 * byMoments for moments or order), poses and answers the sill's question, carries the bowl toward a recipe, takes a
 * catch into it, bakes and credits ingredients, and plays the jazz side: maneuvers, motif tension, a sung phrase and
 * the motif interpreter's tick. What it reads from the game comes in through deps: values by value, and what changes
 * or is made later (the run, the record, the colours, the setup drawer, the state) through getters or lazy calls.
 *
 * How a thing was caught (ways.mjs) goes into the bowl with it, and into the recipe the bowl becomes.
 */
import { WAYS, chargesWith, nameWith } from './ways.mjs';

/** @param {Record<string, any>} deps */
export function initRecipesRun(deps) {
  const {
    beat, bowlAfter, challenge, conductor, depthOf, domainTune, earn, getColors,
    getRecord, getRun, getSetupOut, getState, gradeOf, guide, INGREDIENT_ROOMS, INGREDIENTS,
    keepRecipeDiscovery, laneAt, LANES, laneX, lean, loadMechanics, LOW, marksOf,
    meanwhile, orderWords, paintSetup, panOf, phraseAfter, playBoardMotifCue, playTone, progress,
    react, RECIPE_LEDGER_THRESHOLD, recipeAvailableInChapter, recipeChapterEffectFor, RECIPES, resolveRecipeBake, richness, roomNow,
    rowY, say, SEQUENCES, setBoardHarmonicState, setting, sfx, showToast, SILL_GIFT,
    spawnRing, TIMING, towardOf, tunedOn, unlockSaid, ways, whole, WIDE
  } = deps;

  /* ─── Recipes involving tilt, rooms of ingredients, jazz maneuvers, and motif interpretation ─── */
  const jazzOn = () => setting('feel') === 'jazz';
  const recipeIdNow = () => {
    if (!getRun()) return 'warm';
    if (!whole()) return 'thin';
    return getRun().recipe?.charges > 0 && RECIPES[getRun().recipe.id] ? getRun().recipe.id : 'warm';
  };
  /* Recipes made by a moment on the road, or by what is caught in order (Setup › The company › Recipes). */
  const byMoments = () => setting('recipes') !== 'order';
  const recipeOpen = (id) => !tunedOn() || recipeAvailableInChapter(id, getRun().chapter);
  /** One more catch: kept for the leg's sill question, and, made in order, into the bowl. */
  /** The sill's question (pie/sim/sill.mjs): asked aloud, held in the carrier's thought, answered by a lane. */
  function poseSill(q, words) {
    // Never in the carrier's own lane: an answer is a step taken, not one that arrives on its own.
    const lanes = [...Array(LANES).keys()].filter((l) => l !== getRun().lane).sort(() => Math.random() - 0.5).slice(0, q.options.length).sort((a, b) => a - b);
    q.options.forEach((item, i) => {
      const x = laneX(lanes[i]);
      getRun().things.push({ kind: 'answer', lane: lanes[i], x, home: x, y: -40 - i * 4, w: 26, h: 26, fatal: false, hover: rowY(getRun().row) - 10, stay: 8, item, right: item === q.answer, range: 0 });
    });
    getRun().sill = { ...q, t: 0 };
    guide('sill');
    showToast('At the sill', `Which came ${q.ordinal} in ${words}? Step into its lane.`, 6000, 'guide', 2);
    say(`At the sill of ${words}: what was the ${q.ordinal} thing you caught there? Step into its lane.`);
  }
  function answerSill(thing) {
    const q = getRun().sill;
    getRun().things.forEach((t) => { if (t.kind === 'answer' && !t.wapped) { t.wapped = true; t.wapT = 0.5; t.spin = 0; } });
    getRun().sill = null;
    if (!q) return;
    const it = INGREDIENTS[q.answer];
    if (thing.right) {
      getRun().aura = Math.min(1, getRun().aura + SILL_GIFT.crust);
      getRun().filling = Math.min(1, getRun().filling + SILL_GIFT.filling);
      getRun().sliceReady = Math.max(getRun().sliceReady, SILL_GIFT.slice);
      getRecord().remembered = (getRecord().remembered || 0) + 1;
      getRun().rememberedNow = (getRun().rememberedNow || 0) + 1;
      spawnRing(thing.x, thing.y, 30, getColors().gold, 0.6);
      sfx('deft', 0, thing.x, thing.y);
      getRun().tags.push({ x: thing.x, y: thing.y - 30, t: 0, text: `REMEMBERED · ${it.mark} ${it.word.toUpperCase()} · + CRUST + FILLING + A SLICE` });
      say(`Remembered: the ${q.ordinal} was ${it.word}. The sill gives crust, filling and a slice ready.`);
    } else {
      getRun().tags.push({ x: thing.x, y: thing.y - 30, t: 0, text: `IT WAS ${it.mark} ${it.word.toUpperCase()}` });
      say(`Not that one: the ${q.ordinal} was ${it.word}. Nothing lost.`);
    }
  }
  /** What the bowl is on its way to, in words, for the pantry. */
  const bowlToward = () => {
    const near = towardOf(getRun().bowl, recipeOpen);
    return near.length ? near.slice(0, 2).map((x) => `${RECIPES[x.id].short}, next ${INGREDIENTS[x.next].word}`).join('; ') : 'any recipe’s first catch';
  };
  function catchInto(item) {
    if (!getRun() || !INGREDIENTS[item]) return;
    getRun().legCaught.push(item);
    getRun().bowlShownT = 1.8;
    // How it was caught (ways.mjs): paid for here, and kept with the bowl for the recipe it becomes.
    const how = ways.caught(item);
    // Its note, with Setup's Answers on (audio/answers.mjs): the last catch of a recipe leaves it to the recipe's tune.
    const heard = (made = false) => { if (setting('answers') === 'full') sfx('bowl', { what: item, how, who: getRun().carrier.id, made }, getRun().x, getRun().y); };
    if (byMoments()) {
      getRun().lastHow = { how, t: getRun().t };
      if (how.length) getRun().tags.push({ x: getRun().x, y: getRun().y - 112, t: 0, text: `${INGREDIENTS[item].mark} ${nameWith(INGREDIENTS[item].word, how).toUpperCase()}` });
      heard();
      return;
    }
    guide('order');
    const was = getRun().bowl.length;
    const got = bowlAfter(getRun().bowl, item, recipeOpen);
    getRun().bowl = got.bowl;
    const made = ways.bowled(how, got, got.made ? SEQUENCES[got.made].length : 0);
    heard(Boolean(got.made));
    if (got.made) {
      bakeRecipe(got.made, 3, `Made in order: ${orderWords(got.made)}.`, { exact: true, how: made });
      return;
    }
    // Said on the road as a glance: what was caught, and what the bowl is on its way to now.
    const near = got.toward[0];
    const word = nameWith(INGREDIENTS[item].word, how).toUpperCase();
    const text = near ? `${INGREDIENTS[item].mark} ${word} · ${RECIPES[near.id].short.toUpperCase()} ${near.have}/${SEQUENCES[near.id].length}` : `${INGREDIENTS[item].mark} ${word} · THE BOWL EMPTIES`;
    getRun().tags.push({ x: getRun().x, y: getRun().y - 112, t: 0, text });
    if (was && got.bowl.length <= was && !getRun().reducedSaid) {
      getRun().reducedSaid = true;
      say(`Out of order: the bowl keeps ${got.bowl.length ? marksOf(got.bowl) : 'nothing'}, what still begins a recipe.`);
    }
  }
  function bakeRecipe(id, charges = 3, reason = '', { exact = false, how = null } = {}) {
    if (!getRun()) return false;
    const recipeChapter = tunedOn() ? getRun().chapter : 26;
    const baked = exact
      ? (recipeAvailableInChapter(id, recipeChapter) ? { id, charges } : null)
      : resolveRecipeBake({ id, prevId: recipeIdNow(), richness: richness(), charges, chapter: recipeChapter });
    if (!baked) return false;
    // How it is made is how it flies: the ways of its catches, or, made by a moment, of the catch that moment came with.
    const lately = getRun().lastHow && getRun().t - getRun().lastHow.t < 0.2 ? getRun().lastHow.how : [];
    const made = how || (ways.on() ? lately : []);
    getRun().recipe = { id: baked.id, charges: chargesWith(baked.charges, made), earnedAt: getRun().t, ways: made };
    (getRun().recipesMade ||= []).push(baked.id);
    const info = RECIPES[baked.id];
    if (made.length > (getRun().bestPie?.ways.length || 0)) getRun().bestPie = { id: baked.id, ways: made, name: nameWith(info.short.toLowerCase(), made) };
    const discovery = keepRecipeDiscovery(baked.id, getRun().chapter);
    if (discovery.newlyDiscovered) {
      getRun().tags.push({ x: getRun().x, y: getRun().y - 126, t: 0, text: `RECIPE KEPT · ${discovery.count}/${RECIPE_LEDGER_THRESHOLD}` });
      react(`recipe:${baked.id}`);
      loadMechanics().then(() => unlockSaid(earn()));
    }
    const chapterEffect = recipeChapterEffectFor(baked.id, getRun().chapter);
    const newChapterEffect = chapterEffect && !(getRun().chapterRecipeEffects || {})[baked.id];
    if (newChapterEffect) {
      getRun().chapterRecipeEffects = getRun().chapterRecipeEffects || {};
      getRun().chapterRecipeEffects[baked.id] = true;
      getRun().aura = Math.min(1, getRun().aura + (chapterEffect.crust || 0));
      getRun().filling = Math.min(1, getRun().filling + (chapterEffect.filling || 0));
      getRun().sliceReady = Math.min(1, (Number(getRun().sliceReady) || 0) + (chapterEffect.sliceReady || 0));
      getRun().wobble = Math.max(0, getRun().wobble - (chapterEffect.wobble || 0));
      getRun().tags.push({ x: getRun().x, y: getRun().y - 92, t: 0, text: 'CHAPTER RECIPE · EXTRA GIFT' });
    }
    getRun().tags.push({ x: getRun().x, y: getRun().y - 108, t: 0, text: `RECIPE · ${nameWith(info.short, made).toUpperCase()}` });
    spawnRing(getRun().x, getRun().y - 20, 32, getColors().gold, 0.5);
    if (getRecord().sound) playTone('recipe', { id: baked.id, how: made, order: exact ? SEQUENCES[baked.id] : [], who: getRun().carrier.id }, panOf(getRun().x), 0);
    const flies = made.map((w) => `${WAYS[w].word}, it ${WAYS[w].does}`).join('; ');
    if (reason || newChapterEffect || flies) say(`${info.name}: ${[reason, flies && `${flies.charAt(0).toUpperCase()}${flies.slice(1)}.`, newChapterEffect && chapterEffect?.says].filter(Boolean).join(' ')}`);
    if (discovery.newlyDiscovered && getSetupOut() && !getSetupOut().hidden) paintSetup();
    return true;
  }
  function creditIngredient(thing, what = 'ingredient') {
    const r = roomNow();
    if (!r || !INGREDIENT_ROOMS.has(r.sigil)) return;
    getRun().roomPantryT = Math.max(getRun().roomPantryT || 0, 5.2);
    guide('pantry');
    const home = (r.sigil === '~' && (what === 'berry' || what === 'furrow'))
      || (r.sigil === '*' && (what === 'bone' || what === 'berry'))
      || (r.sigil === '$' && (what === 'flour' || what === 'bone'))
      || (r.sigil === '?' && what === 'sweet');
    const bonus = home ? 0.08 : 0.05;
    if (what === 'flour' || what === 'bone') getRun().aura = Math.min(1, getRun().aura + bonus);
    if (what === 'berry' || what === 'sweet' || what === 'furrow' || what === 'donut') getRun().filling = Math.min(1, getRun().filling + bonus);
    if (getRecord().sound && setting('music') !== 'quiet') {
      playTone('pantry', what, panOf(thing?.x), depthOf(thing?.y));
    }
    if (home && getRun().pantryTagAt !== r.n) {
      getRun().pantryTagAt = r.n;
      getRun().tags.push({ x: getRun().x, y: getRun().y - 72, t: 0, text: 'PANTRY HARMONY · +YIELD' });
    }
  }
  function resolveMotifTension(reason = 'steered') {
    const m = getRun()?.motifState;
    if (!m || !m.tension) return false;
    const was = m.tension;
    m.tension = '';
    m.tensionLevel = 0;
    m.hopHint = false;
    m.safeDir = 0;
    m.resolvedCount += 1;
    setBoardHarmonicState({ tension: '', tensionLevel: 0 });
    if (jazzOn() || setting('motifCues') !== 'off') {
      getRun().sliceReady = Math.min(1, getRun().sliceReady + (jazzOn() ? 0.18 : 0.1));
      getRun().wobble = Math.max(0, getRun().wobble - (jazzOn() ? 0.07 : 0.04));
      if (getRun().comboT > 0) getRun().comboT = Math.min(2.8, getRun().comboT + 0.6);
      getRun().tags.push({ x: getRun().x, y: getRun().y - 96, t: 0, text: jazzOn() ? `♪ ${was.toUpperCase()} → 9` : `♪ RESOLVED` });
      if (getRecord().sound) playBoardMotifCue({ action: 'resolve', pan: panOf(getRun().x), kind: reason, stepIndex: m.stepIdx++ });
    }
    return true;
  }
  /* A maneuver: a step, a climb, a hop or a throw, noticed at the moment it is committed. The one seam every move
   * passes: it is graded on the conductor's swung grid (timing.mjs), a song carry counts it in its phrase, and with
   * jazz on, a move in the pocket swings. (The hidden rhythm hears plain steps, hops and throws in heardAct.) New
   * moves call this; new listeners hook here. */
  function maneuver(action) {
    if (!getRun() || getState() !== 'running') return { swung: false, grade: 'loose' };
    const sw = conductor.swungMoment?.();
    const grade = gradeOf(sw);
    singPhrase(grade);
    const activeJazz = jazzOn();
    if (!sw?.inPocket) return { swung: false, grade };
    if (activeJazz) {
      getRun().jazzPocketT = Math.max(getRun().jazzPocketT || 0, 1.15);
      getRun().jazzChain = sw.freshHit ? Math.min(6, (getRun().jazzChain || 0) + 1) : (getRun().jazzChain || 1);
      if (sw.freshHit && getRecord().sound && setting('music') !== 'quiet') {
        playTone('pocket', {
          chain: getRun().jazzChain,
          sparkle: domainTune('unlocks').pocket_sparkle,
          wobble: getRun().wobble,
          combo: getRun().combo,
          richness: richness(),
          presence: getRun().boon ? 'boon' : getRun().bane ? 'bane' : '',
          progress: progress()
        }, panOf(getRun().x), 0);
      }
      if (sw.offbeat && sw.freshHit && action !== 'step') {
        getRun().tags.push({ x: getRun().x + 14, y: getRun().y - 68, t: 0, text: '♪ SWUNG' });
      }
    }
    return { swung: activeJazz, offbeat: sw.offbeat, grade };
  }
  /* A song carry (Setup › Company › The day › Kept score of: In time): eight moves make a phrase; five in time and it
   * is played, and each phrase played rings the pocket a little higher. */
  function singPhrase(grade) {
    if (challenge().motive !== 'song') return;
    if (getRun().t - (getRun().phraseAt ?? -9) < TIMING.apart) return;
    getRun().phraseAt = getRun().t;
    const p = phraseAfter(getRun().phrase || [], grade);
    getRun().phrase = p.moves;
    if (!p.closed) return;
    if (!p.played) { getRun().tags.push({ x: getRun().x, y: getRun().y - 92, t: 0, text: 'A LOOSE PHRASE' }); return; }
    getRun().phrases = (getRun().phrases || 0) + 1;
    lean('phrase');
    say(`Phrase in time: ${p.inTime} of ${TIMING.phrase} moves. ${getRun().phrases} played this carry.`);
    getRun().tags.push({ x: getRun().x, y: getRun().y - 92, t: 0, text: `A PHRASE IN TIME · ${getRun().phrases}` });
    spawnRing(getRun().x, getRun().y - 18, 40, getColors().gold, 0.6);
    beat();
    meanwhile('boof', 'glad', getRun().phrases >= 3 ? '♪ ♪ ♪' : '♪ ♪');
    if (getRecord().sound && setting('music') !== 'quiet') {
      playTone('pocket', { chain: Math.min(6, getRun().phrases), sparkle: domainTune('unlocks').pocket_sparkle, wobble: getRun().wobble, combo: getRun().combo, richness: richness(), presence: getRun().boon ? 'boon' : getRun().bane ? 'bane' : '', progress: progress() }, panOf(getRun().x), 0);
    }
  }
  function tickMotifInterpreter() {
    if (!getRun() || getState() !== 'running' || getRun().spill) return;
    const m = getRun().motifState;
    if (getRun().t - m.lastCueAt < 0.18) return;
    m.lastCueAt = getRun().t;
    const ahead = getRun().things.filter((t) => !t.wapped && !t.knocked && !t.cleared && t.y < getRun().y + 8 && getRun().y - t.y < 230);
    const laneDanger = new Array(LANES).fill(0);
    let hoppableInLane = false;
    let tallInLane = false;
    let nearItem = null;
    ahead.forEach((th) => {
      const dist = Math.max(1, getRun().y - th.y);
      const weight = (230 - dist) / 230;
      if (th.fatal) {
        if (WIDE.has(th.kind)) {
          for (let l = 0; l < LANES; l += 1) if (l !== th.gap) laneDanger[l] = Math.max(laneDanger[l], weight);
          if (th.gap !== getRun().lane && LOW.has(th.kind)) hoppableInLane = true;
        } else {
          const l = laneAt(th.x);
          laneDanger[l] = Math.max(laneDanger[l], weight);
          if (l === getRun().lane) {
            if (LOW.has(th.kind)) hoppableInLane = true;
            else tallInLane = true;
          }
        }
      } else if (['berry', 'sack', 'boneberry', 'furrow'].includes(th.kind) && !nearItem) {
        nearItem = th;
      }
    });
    // Also cue approaching ingredients aurally while Pantry Harmony resonates.
    if (nearItem && getRun().roomPantryT > 0 && !getRun().pantryHeard.has(nearItem) && getRecord().sound) {
      getRun().pantryHeard.add(nearItem);
      playBoardMotifCue({ action: 'pantry', pan: panOf(nearItem.x), depth: depthOf(nearItem.y), kind: nearItem.kind, stepIndex: m.stepIdx++ });
    }
    const hereDanger = laneDanger[getRun().lane];
    let bestDir = 0;
    const leftD = getRun().lane > 0 ? laneDanger[getRun().lane - 1] : 9;
    const rightD = getRun().lane < LANES - 1 ? laneDanger[getRun().lane + 1] : 9;
    if (hereDanger > 0.25 && Math.min(leftD, rightD) < hereDanger - 0.1) bestDir = leftD <= rightD ? -1 : 1;
    else if (getRun().wobble >= 0.28 && Math.abs(getRun().tiltDir) >= 0.3) bestDir = Math.sign(getRun().tiltDir);
    let tension = '';
    if (getRun().wobble >= 0.45 || hereDanger >= 0.58) tension = 'b9';
    else if (tallInLane || hereDanger >= 0.3 || getRun().things.some((th) => th.kind === 'mimewall' && Math.abs(th.y - getRun().y) < 180)) tension = '#11';
    else if (hoppableInLane) tension = 'sus4';
    m.tension = tension;
    m.tensionLevel = Math.max(hereDanger, getRun().wobble);
    m.safeDir = bestDir;
    m.hopHint = Boolean(hoppableInLane && hereDanger > 0.2);
    setBoardHarmonicState({ tension, tensionLevel: m.tensionLevel });
    if (tension && getRecord().sound && (getRun().t - m.armedAt > 1.2)) {
      m.armedAt = getRun().t;
      playBoardMotifCue({
        action: 'steer',
        pan: bestDir ? bestDir * 0.75 : 0,
        depth: 0.2,
        kind: hoppableInLane ? 'low' : tallInLane ? 'tall' : 'clear',
        stepIndex: m.stepIdx++
      });
    }
  }

  return { answerSill, bakeRecipe, bowlToward, byMoments, catchInto, creditIngredient, jazzOn, maneuver, poseSill, recipeIdNow, resolveMotifTension, tickMotifInterpreter };
}
