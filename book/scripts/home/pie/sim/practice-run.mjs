/**
 * pie/sim/practice-run.mjs — practice and dares, in play.
 *
 * The table is crafts.mjs's. This counts what the carry does toward each craft, keeps the counts in the player's
 * record, says when a rung is reached, and runs the chapter's dare: said as the chapter begins, watched as it goes,
 * kept on the chapter when done.
 */
import { CRAFTS, DARE_BONUS, craftById, craftOfEvent, dareFor, dareStanding, perksOf, rungOf, RUNG_NAMES, DRILLS } from './crafts.mjs';

/** @param {object} deps */
export function initPracticeRun({ record, writeRecord, setting, getRun, cobbles, showToast, say, sfx, spawnRing, getColors, W, chapterWords, sceneOf }) {
  record.crafts = record.crafts || {};
  record.dares = record.dares || {};
  let cached = null;
  let cachedKey = '';

  const grows = () => setting('practice') === 'grows';
  const drill = () => (DRILLS[setting('drill')] ? setting('drill') : 'none');
  /** What practice lends this carry, read often, recomputed only when a count or the setting moves. */
  function perks() {
    const key = `${grows()}|${CRAFTS.map((c) => rungOf(record.crafts[c.id] || 0)).join('')}`;
    if (key !== cachedKey) { cached = perksOf(record.crafts, { grows: grows() }); cachedKey = key; }
    return cached;
  }

  /** An event of the carry, counted toward its craft; `n` more. A rung reached is said, and kept at once. */
  function practise(event, n = 1) {
    const id = craftOfEvent(event);
    if (!id) return;
    const before = rungOf(record.crafts[id] || 0);
    record.crafts[id] = (record.crafts[id] || 0) + n;
    const after = rungOf(record.crafts[id]);
    if (after > before) {
      const craft = craftById(id);
      const perk = after >= 2 && grows() ? ` ${craft.perks[after - 2]}` : '';
      showToast(`${craft.name} · ${RUNG_NAMES[after]}`, `${craft.practise}${perk}`, 4200, 'wonder', 2);
      writeRecord(record);
    }
  }

  /** Something the lanes do not lean on, counted all the same (a poised throw). */
  function count(event, n = 1) {
    const run = getRun();
    if (run?.legEvents) run.legEvents[event] = (run.legEvents[event] || 0) + n;
    practise(event, n);
  }

  /** The chapter's dare, if Setup asks for dares: said a breath after the chapter's own name. */
  function startDare(n) {
    const run = getRun();
    run.dare = null;
    if (setting('dares') !== 'on') return;
    const dare = dareFor(n, sceneOf(n));
    run.dare = { ...dare, chapter: n, from: cobbles(), state: 'open', kept: record.dares[n] === dare.id };
    setTimeout(() => {
      if (getRun() !== run || run.dare?.chapter !== n) return;
      showToast(`Dare · ${chapterWords(n)}${run.dare.kept ? ' · kept before' : ''}`, dare.says, 4200, '', 1);
    }, 3400);
  }

  /** Each frame: how the dare stands. */
  function tickDare() {
    const run = getRun();
    const dare = run?.dare;
    if (!dare || dare.state !== 'open') return;
    const now = dareStanding(dare, run.legEvents || {}, { cobbles: cobbles() - dare.from });
    dare.have = now.have;
    dare.need = now.need;
    if (now.state === 'kept') {
      dare.state = 'kept';
      const first = record.dares[dare.chapter] !== dare.id;
      record.dares[dare.chapter] = dare.id;
      const craft = craftById(dare.craft);
      if (first) record.crafts[dare.craft] = (record.crafts[dare.craft] || 0) + DARE_BONUS;
      writeRecord(record);
      run.tags.push({ x: W / 2, y: 132, t: 0, text: first ? 'DARE KEPT' : 'DARE KEPT AGAIN' });
      spawnRing(run.x, run.y - 20, 40, getColors().gold, 0.8);
      sfx('poise', 1, run.x, run.y);
      say(`Dare kept: ${dare.says}${first ? ` It is marked on the chapter, and counts toward ${craft.name.toLowerCase()}.` : ''}`);
    } else if (now.state === 'missed') {
      dare.state = 'missed';
      run.tags.push({ x: W / 2, y: 132, t: 0, text: 'DARE MISSED · NEXT CHAPTER' });
    }
  }

  /** A short line for the HUD: the drill and the dare's count. */
  function hudLine() {
    const run = getRun();
    const parts = [];
    // Short, so it stands clear of the pills in the middle on the narrowest screen.
    const d = drill();
    if (d !== 'none') parts.push(d.toUpperCase());
    const dare = run?.dare;
    const word = d !== 'none' ? '' : dare?.fails ? 'STEADY ' : 'DARE ';
    if (dare) parts.push(dare.state === 'kept' ? `${word}✓` : dare.state === 'missed' ? `${word}✕` : `${word}${dare.have || 0}/${dare.need || 40}`);
    return parts.join(' · ');
  }

  return { perks, practise, count, startDare, tickDare, hudLine, drill };
}
