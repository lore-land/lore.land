/**
 * pie/sim/ways-run.mjs — the five ways (ways.mjs) in play: lent by the road, held in two hands, used by the next catch
 * or the next slice.
 *
 * lend() is called where something is done that lends a way (a low thing cleared, an arrow stepped on, a beaver met).
 * caught() is called once for each thing that goes in the bowl, pays for how it was caught and stamps the grid;
 * thrown() is called once a throw and says what the slice does; flown() reads a landed slice back as the ways it was
 * thrown in, so a slice off a pane is a turned one whether or not anything was in the hands. With Setup's Caught set to
 * "Just caught" none of this is counted, and every slice is as it always was.
 *
 * What it reads from the game comes in through deps: values by value, and what changes through getters.
 */
import { INGREDIENTS } from './sequences.mjs';
import { WAYS, bowlWays, catchPays, gridOf, isWay, madeWays, nameWith, sliceOf, stayOf, takeUp, tickHands, together, waysNow } from './ways.mjs';

/** @param {Record<string, any>} deps */
export function initWaysRun(deps) {
  const { getColors, getRecord, getRun, guide, poised, say, setting, sfx, showToast, spawnRing, steadyPie, writeRecord } = deps;

  const on = () => setting('caught') === 'ways';
  const kept = () => (getRecord().ways ||= {});

  /** A way lent by the road. */
  function lend(id, { seconds = 0, x, y } = {}) {
    const run = getRun();
    if (!on() || !run || !isWay(id)) return;
    const had = run.hands.some((h) => h.id === id);
    run.hands = takeUp(run.hands, id, { stay: stayOf(id, kept()), seconds });
    if (!had) sfx('way', { how: id, taken: true, who: run.carrier.id }, x ?? run.x, y ?? run.y);
    guide('ways');
  }

  function tick(dt) {
    const run = getRun();
    if (run?.hands.length) run.hands = tickHands(run.hands, dt);
  }

  /** The ways the next catch goes with now, without using them. */
  const inHand = () => (on() ? waysNow(getRun().hands, { poised: poised() }) : []);

  /** Something goes in the bowl: how it was caught, paid for and stamped. The hands are empty after. */
  function caught(item) {
    const run = getRun();
    const how = inHand();
    if (!on() || !how.length) return how;
    run.hands = [];
    const pays = catchPays(item, how, { seen: run.pairs, kept: kept() });
    run.aura = Math.min(1, run.aura + pays.crust);
    run.filling = Math.min(1, run.filling + pays.filling);
    run.sliceReady = Math.min(1, run.sliceReady + pays.slice);
    if (pays.heart) run.heart = Math.min(1, (run.heart ?? 0.5) + pays.heart);
    steadyPie(pays.steady, 'warm');
    const linesWere = gridOf(kept());
    pays.pairs.forEach((id) => {
      run.pairs[id] = (run.pairs[id] || 0) + 1;
      kept()[id] = (kept()[id] || 0) + 1;
    });
    run.waysCaught = (run.waysCaught || 0) + 1;
    sfx('way', { how, what: item, fresh: pays.fresh.length > 0 }, run.x, run.y);
    if (pays.fresh.length) stamped(item, how, pays.fresh, linesWere);
    else writeRecordSoon();
    return how;
  }

  /** The first time ever a thing is caught in a way. A whole line of the grid is said, with what it is worth. */
  function stamped(item, how, fresh, linesWere) {
    const run = getRun();
    const now = gridOf(kept());
    run.stamps = (run.stamps || 0) + fresh.length;
    spawnRing(run.x, run.y - 20, 34, getColors().gold, 0.6);
    writeRecord(getRecord());
    const word = INGREDIENTS[item].word;
    const thing = now.things.find((t) => !linesWere.things.includes(t));
    const way = now.ways.find((w) => !linesWere.ways.includes(w));
    if (now.made === now.of && linesWere.made < now.of) {
      showToast('Five things, five ways', 'Every thing on the road, caught every way there is. The plate has a gold rim to say so.', 5200, 'wonder', 2);
      say('Five things, five ways: every thing on the road, caught every way there is.');
    } else if (thing) {
      showToast(`${cap(INGREDIENTS[thing].word)}, every way`, `Caught in all five ways. From now on ${INGREDIENTS[thing].word} gives a quarter more when it is caught in a way.`, 4600, 'wonder', 2);
      say(`${cap(INGREDIENTS[thing].word)} caught in all five ways: it gives a quarter more from now on.`);
    } else if (way) {
      showToast(`Everything, ${WAYS[way].word}`, `All five things caught this way. From now on it stays in your hands half as long again.`, 4600, 'wonder', 2);
      say(`Everything caught ${WAYS[way].word}: it stays in your hands half as long again from now on.`);
    } else say(`New: ${nameWith(word, how)}. ${now.made} of ${now.of} on the grid.`);
  }
  let saving = 0;
  function writeRecordSoon() {
    // Pairings already stamped are only counted: saved a moment later, not on every catch.
    if (saving) return;
    saving = setTimeout(() => { saving = 0; writeRecord(getRecord()); }, 1500);
  }

  /** The bowl's own ways after a catch; or, when a recipe was made, the ways it was made in. */
  function bowled(how, got, length) {
    const run = getRun();
    const was = run.bowlWays || [];
    const made = got.made ? madeWays(was, how, length) : [];
    run.bowlWays = bowlWays(was, how, got.bowl.length);
    return made;
  }

  /** The ways the next slice would go in: the live recipe's, and whatever is in the hands. */
  const next = () => {
    const { recipe, hands } = getRun();
    return on() ? together([recipe?.charges > 0 ? recipe.ways || [] : [], hands.map((h) => h.id)]) : [];
  };
  /** What the next slice does. The hands are empty after. */
  function thrown() {
    const run = getRun();
    const how = next();
    if (on()) run.hands = [];
    if (how.length) sfx('way', { how, slice: true, who: run.carrier.id }, run.x, run.y);
    return { how, ...sliceOf(how) };
  }

  /** A slice that has landed, as the ways it was thrown in. */
  const flown = (shot) => (on() ? together([
    shot.how || [],
    shot.aloft || shot.ramped?.size ? ['toss'] : [],
    shot.bounces > 0 || shot.curved || shot.sure ? ['turn'] : [],
    shot.poised ? ['held'] : [],
    shot.hung ? ['time'] : []
  ]) : []);

  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return { bowled, caught, flown, grid: () => gridOf(kept()), inHand, lend, next, on, thrown, tick };
}
