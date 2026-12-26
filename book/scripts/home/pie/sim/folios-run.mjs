/**
 * pie/sim/folios-run.mjs — a mime at the folio press (Setup › The company › Folio presses).
 *
 * A mime's pane is not there, and it is solid. Put a page behind it and press, and that is a folio (folios.spw: a
 * page under glass). So once a chapter a mime by the road is painting on its pane with a real folio's colours, a page
 * held behind it. What the page needs to set is warmth, and what comes up the road is a warm pie:
 *
 *   by in the next lane    it sets clear, the pie steadies, and the folio is shown with the reason it is here
 *   by further off         it sets cloudy; another carry can warm it clear
 *   a slice at the pane    the pane goes, as a mime's pane does, and the page is off down the road
 *   into it                a knock, and a thumbprint
 *
 * The page on the road is colours only. The folio itself is the maker's, and its picture comes from spwashi.com, where
 * it was made (modules/folio-reasons.mjs has the reasons). What it reads from the game comes in through deps.
 */
import { folioFor, readFolios } from '../../../modules/folio-reasons.mjs';

export const PRESSED = Object.freeze({ level: 0.16, crust: 0.06 });
const URL_ = '/book/content/world/worktable.json';

export function initFoliosRun({ getRun, getRecord, setting, allowed, keep, guide, say, showToast, spawnRing, sfx, getColors, rand, LANES, LANE_W, escapeText, load = () => fetch(URL_).then((r) => (r.ok ? r.json() : null)) }) {
  /** @type {any[] | null} */
  let pieces = null;
  let asked = false;
  const on = () => setting('folios') === 'press';
  /** Only once somebody wants them. */
  const fetchPieces = () => {
    if (asked) return;
    asked = true;
    Promise.resolve(load()).then((data) => { pieces = data?.pieces || null; }).catch(() => { /* no presses this visit */ });
  };
  return {
    beginLeg() {
      const run = getRun();
      if (on()) fetchPieces();
      run.pressAt = on() && allowed('mime') ? rand(0.42, 0.7) : Infinity;
    },
    /** A row of its own: the mime, the pane, and the way through. Returns whether it took the row. */
    takesRow({ at, calm, makeThing, safe }) {
      const run = getRun();
      if (calm || !pieces || !(at >= run.pressAt)) return false;
      const piece = folioFor(pieces, run.chapter, readFolios(getRecord().folios), Math.random());
      run.pressAt = Infinity;
      if (!piece) return false;
      // The pane stands a lane from the way through, so warmth is one step off it, and never on it.
      const spots = [];
      for (let lane = 0; lane < LANES; lane += 1) {
        [lane - 1, lane + 1].forEach((mime) => { if (lane !== safe && mime !== safe && mime >= 0 && mime < LANES) spots.push([lane, mime]); });
      }
      const near = Math.min(...spots.map(([lane]) => Math.abs(lane - safe)));
      const [lane, by] = spots.filter(([l]) => Math.abs(l - safe) === near)[0];
      const mime = makeThing('mime', by);
      mime.facing = Math.sign(lane - by);
      mime.paints = piece.paint;
      const pane = makeThing('mimewall', lane);
      pane.folio = piece;
      run.things.push(mime, pane);
      guide('folio');
      return true;
    },
    /** Each frame, for a pane with a page behind it, as it comes to the carrier's row. */
    pass(thing) {
      const run = getRun();
      if (!thing.folio || thing.set || thing.wapped || thing.y < run.y + 6) return;
      const piece = thing.folio;
      const record = getRecord();
      const folios = readFolios(record.folios);
      const warm = Math.abs(thing.x - run.x) < LANE_W * 1.45;
      thing.set = warm ? 'clear' : 'cloudy';
      thing.setAt = run.t;
      const mime = run.things.find((m) => m.kind === 'mime' && !m.wapped && Math.abs(m.y - thing.y) < 8 && Math.abs(m.x - thing.x) < LANE_W * 1.5);
      if (mime) mime.nodT = 1.5;
      const first = folios[piece.id] !== 'clear';
      if (warm || !folios[piece.id]) folios[piece.id] = thing.set;
      record.folios = folios;
      if (warm) record.folioLast = piece.id;
      keep();
      if (!warm) {
        run.tags.push({ x: thing.x, y: thing.y - 30, t: 0, text: 'SET CLOUDY · IT WANTED WARMTH' });
        say(`A mime was pressing a folio, ${piece.title}. You passed too far off to warm it, and it set cloudy.`);
        return;
      }
      run.pressed = (run.pressed || 0) + 1;
      run.wobble = Math.max(0, run.wobble - PRESSED.level);
      run.aura = Math.min(1, run.aura + PRESSED.crust);
      spawnRing(thing.x, thing.y, 34, getColors().gold, 0.6);
      sfx('glass', 0, thing.x, thing.y);
      run.tags.push({ x: thing.x, y: thing.y - 30, t: 0, text: 'SET CLEAR · STEADIER' });
      const asks = first && piece.asks ? ` It asks: ${piece.asks}` : '';
      showToast(`Pressed: ${piece.title}`, `${piece.because}${asks}`, first ? 7200 : 3800, 'wonder', 2, '', `<img src="${escapeText(piece.thumb)}" width="${Number(piece.width) || 200}" height="${Number(piece.height) || 256}" alt="" referrerpolicy="no-referrer-when-downgrade" onerror="this.remove()">`);
      say(`Your pie warmed a mime’s pane as you passed, and the page behind it set clear: ${piece.title}. ${piece.because}${asks}`);
    },
    /** The pane was broken: the page is off down the road. */
    loose(thing) {
      if (!thing.folio) return;
      getRun().tags.push({ x: thing.x, y: thing.y - 38, t: 0, text: 'THE PAGE GOT AWAY' });
      say(`The page behind it, ${thing.folio.title}, went off down the road. The mime will find another.`);
    }
  };
}
