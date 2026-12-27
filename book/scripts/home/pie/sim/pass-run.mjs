/**
 * pie/sim/pass-run.mjs — the pie changing hands in play: who takes it, how the pass goes, and what is lent with it.
 *
 * give() hands the pie to a carrier, walked or in a blink (Setup › The company › Handing over). offer() sets two people
 * waiting as a chapter or a room opens when the hat is "You choose", and meet() is stepping into one of their lanes.
 * What is worn (clothes.mjs) goes over with the pie, with a mark on it of whatever it was carried through most.
 *
 * What it reads from the game comes in through deps: values by value, and what changes through getters.
 */
import { CLOTHES, MARKS, cutFor, lentAt, markFrom, ownOf, readWardrobe, wornFor } from './clothes.mjs';
import { PASS, passAt, passed, whereTheyWait, whoWaits } from './handoff.mjs';

/** Two people wait at most this often, in seconds. */
const OFFER_EVERY = 25;
/** And the first of them, this far into a carry. */
const FIRST_OFFER = 32;

/** @param {Record<string, any>} deps */
export function initPassRun(deps) {
  const {
    carriersNow, getColors, getRecord, getRun, guide, LANE_W, LANES, lean, makeThing, meanwhile, reduced, say, setCarrierHeard, setting, sfx,
    showToast, spawnRing, turnCard, writeRecord
  } = deps;

  const walked = () => setting('pass') === 'walked';
  const lending = () => setting('clothes') === 'lent';
  /** Put on at the end of the last carry, for the next one only. */
  let first = '';
  /** What is on from the start: a garment chosen in Setup, one put on for this carry, or nothing yet. */
  const wearAtStart = () => {
    const on = CLOTHES[setting('clothes')] ? setting('clothes') : lending() ? first : '';
    first = '';
    return on;
  };
  /** The garment cut for a family of tilts: its name, and how to put it on for the next carry if it has been lent before. */
  function guardFor(family) {
    const id = lending() ? cutFor(family) : '';
    if (!id) return null;
    const worn = readWardrobe(getRecord().clothes)[id];
    return { id, name: CLOTHES[id].name, lent: Boolean(worn && (worn.worn || worn.home)), putOn: () => { first = id; } };
  }

  /**
   * Hand the pie to someone. Their stride and hands are theirs at once; what is seen and heard takes a moment.
   * @param {any} carrier @param {{ side?: number, near?: boolean }} [how] side: where they come from; near: already beside
   */
  function give(carrier, { side = 0, near = false } = {}) {
    const run = getRun();
    const from = run.carrier;
    const s = side || (run.lane >= LANES - 1 ? -1 : run.lane <= 0 ? 1 : run.lane < (LANES - 1) / 2 ? 1 : -1);
    run.prevCarrier = from;
    run.carrier = carrier;
    run.lately = [from.id, ...(run.lately || []).filter((id) => id !== from.id)].slice(0, 2);
    let words = '';
    const wore = run.wear;
    if (lending()) {
      leaveMark();
      const { wear, home } = lentAt(from.id, carrier.id, run.wear);
      const lent = CLOTHES[wear];
      if (home) {
        getRecord().clothes = { ...getRecord().clothes, [home]: { ...(getRecord().clothes[home] || { worn: 0, marks: [] }), home: (getRecord().clothes[home]?.home || 0) + 1 } };
        const mark = getRecord().clothes[home].marks?.at(-1);
        words += ` ${CLOTHES[home].home}${mark && mark !== 'none' ? ` It has ${MARKS[mark]} on it now.` : ''}`;
      }
      if (lent) words += carrier.id === 'figure' ? ` Over one arm: ${lent.name}. ${lent.does}` : ` On loan: ${lent.name}. ${lent.does}`;
      if (wear && wear !== run.wear) { run.wore = [...(run.wore || []), wear]; run.wearAt = run.t; guide('clothes'); }
      run.wear = wear;
      writeRecord(getRecord());
    }
    run.passes = (run.passes || 0) + 1;
    if (!walked()) { run.swapT = 0; run.pass = null; setCarrierHeard(carrier.id); return words; }
    run.swapT = near ? PASS.meet * 0.7 : 0;
    run.pass = { side: s, span: LANE_W, done: false, near, wore, at: passAt(run.swapT, s, LANE_W, Boolean(reduced?.matches)) };
    sfx('pass', { from: from.id, to: carrier.id, at: 'comes' }, run.x + s * 40, run.y);
    return words;
  }

  /** The pass, moment by moment: where both have hold of it, it settles by how level it was. */
  function tick(dt) {
    const run = getRun();
    // The first two wait a little way into a carry, once the road is learned; after that, as rooms open.
    if (run.offeredAt == null && run.t > FIRST_OFFER) atTheDoor();
    if (run.swapT == null || run.swapT >= 1) return;
    run.swapT = Math.min(1, run.swapT + dt / (run.pass ? PASS.secs : 0.6));
    const p = run.pass;
    if (!p) return;
    p.at = passAt(run.swapT, p.side, p.span, Boolean(reduced?.matches));
    if (!p.done && run.swapT >= (PASS.meet + PASS.part) / 2) {
      p.done = true;
      const how = passed(run.wobble);
      p.clean = how.clean;
      run.wobble = how.wobble;
      run.tiltDir *= how.clean ? 0 : 0.5;
      run.teeter = null;
      if (how.clean) { run.sliceReady = 1; run.cleanPasses = (run.cleanPasses || 0) + 1; }
      run.tags.push({ x: run.x, y: run.y - 98, t: 0, text: how.clean ? 'A CLEAN PASS' : 'CAUGHT BETWEEN THEM' });
      spawnRing(run.x, run.y - 18, how.clean ? 44 : 28, getColors().gold, 0.6);
      sfx('pass', { from: run.prevCarrier.id, to: run.carrier.id, at: 'over', clean: how.clean }, run.x, run.y);
      setCarrierHeard(run.carrier.id);
      if (how.clean) { lean('deft'); meanwhile('boof', 'glad', '!'); }
      guide('pass');
    }
    if (run.swapT >= 1) run.pass = null;
  }

  /** A chapter or a room has opened: two people with their hands out, when the hat is yours to place. */
  const atTheDoor = () => {
    const run = getRun();
    if (setting('hat') === 'ask' && run.t - (run.offeredAt ?? 0) > OFFER_EVERY) run.offerDue = true;
  };
  /** They take a row of the road to themselves (rows-run.mjs), once a question at the sill has been answered or gone by. */
  function takesRow() {
    const run = getRun();
    if (!run.offerDue || run.sill || run.pass) return false;
    run.offerDue = false;
    run.offeredAt = run.t;
    offer();
    return true;
  }
  function offer() {
    const run = getRun();
    const who = whoWaits(carriersNow(), run.carrier.id, run.lately || [], Math.random);
    const lanes = whereTheyWait(run.lane, LANES, who.length, Math.random);
    who.forEach((carrier, i) => {
      const thing = makeThing('relief', lanes[i]);
      Object.assign(thing, { who: carrier, wears: lending() ? ownOf(carrier.id) : '' });
      run.things.push(thing);
    });
    run.offered = who.map((c) => c.id);
    guide('relief');
  }

  /** Stepped into someone's lane: the pie is theirs. */
  function meet(thing) {
    const run = getRun();
    if (run.pass || !thing.who) return;
    const others = run.things.filter((t) => t.kind === 'relief' && t !== thing);
    others.forEach((t) => { t.waits = false; });
    run.things = run.things.filter((t) => t !== thing);
    const words = give(thing.who, { side: Math.sign(thing.x - run.x), near: true });
    run.chose = (run.chose || 0) + 1;
    turnCard(`carrier-${thing.who.id}`);
    showToast(`Handed on to ${thing.who.name}`, `${thing.who.knack ? `${thing.who.knack.name}: ${thing.who.knack.says}` : ''}${words}`.trim(), 4200, '', 2);
    say(`Handed on. Under the hat now: ${thing.who.name}.${words}`);
  }

  /** Something borrowed takes a mark of what it has been carried through since it was put on. */
  function leaveMark() {
    const run = getRun();
    const since = run.wearSince || { caught: 0, knocked: 0 };
    const caught = run.legCaught.length;
    const knocked = run.legEvents?.knocked || 0;
    run.wearSince = { caught, knocked };
    if (!run.wear || !lending() || (caught === since.caught && knocked === since.knocked)) return;
    const mark = markFrom(run.legCaught.slice(since.caught), knocked - since.knocked);
    getRecord().clothes = wornFor(getRecord().clothes, run.wear, mark);
    run.wearMarks = [...(run.wearMarks || []), mark].slice(-5);
    writeRecord(getRecord());
  }
  /** A chapter closes: what was caught in it is counted from nothing in the next. */
  function closeLeg() {
    leaveMark();
    getRun().wearSince = null;
  }

  return { atTheDoor, closeLeg, give, guardFor, meet, takesRow, tick, wearAtStart, walked };
}
