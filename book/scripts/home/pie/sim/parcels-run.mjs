/**
 * pie/sim/parcels-run.mjs — a parcel on the road (Setup › The company › Parcels).
 *
 * One lies in the lanes each chapter, a little way in (pie/story/parcels.mjs says which). Step into its lane and it
 * rides under the free arm: a step tips the pie a little more while it is there (footing.mjs laden), and each knock
 * loosens its string, until it comes away and goes back to the chute. Carried to the chapter's end it is left at the
 * next one's doorstep, opened, and kept. What it gives is a good meal's worth: crust, filling, a slice ready, and a
 * steadier plate.
 *
 * Santa, while he is about, has a sack: nothing comes loose from it, and he brings parcels whether or not they are on
 * the road (modules/guests.mjs).
 *
 * What it reads from the game comes in through deps, as the other run modules do.
 */
import { knotsFor, labelled, parcelById, parcelFor, parcelSrc, readShelf, shelve } from '../story/parcels.mjs';

export const DELIVERED = Object.freeze({ crust: 0.12, filling: 0.12, slice: 1, level: 0.22 });

export function initParcelsRun({ getRun, getRecord, setting, keep, guide, say, showToast, spawnRing, sfx, getColors, clamp, rand, cheer = () => {}, onShelf = () => {} }) {
  const sack = () => getRun()?.carrier?.id === 'santa';
  const on = () => setting('parcels') === 'carry' || sack();
  const tag = (text, hurt = false) => { const run = getRun(); run.tags.push({ x: clamp(run.x, 70, 290), y: run.y - 106, t: 0, text, hurt }); };
  return {
    /** As a chapter opens: how far into it its parcel lies. */
    beginLeg() {
      const run = getRun();
      run.parcelAt = on() ? rand(0.14, 0.34) : Infinity;
    },
    /** With a row being laid: the chapter's parcel, once, in a lane of its own. */
    inRow({ at, makeThing, lane }) {
      const run = getRun();
      if (run.parcel || !(at >= run.parcelAt)) return;
      run.parcelAt = Infinity;
      const thing = makeThing('parcel', lane());
      thing.parcel = parcelFor(run.chapter).id;
      thing.y -= 40;
      run.things.push(thing);
    },
    take(thing) {
      const run = getRun();
      const parcel = parcelById(thing.parcel);
      thing.wapped = true;
      thing.wapT = 0.35;
      thing.spin = 0;
      if (!parcel || run.parcel) return;
      run.parcel = { id: parcel.id, from: run.chapter, knots: knotsFor(readShelf(getRecord().parcels)), t: 0 };
      spawnRing(thing.x, thing.y, 26, getColors().gold, 0.5);
      sfx('catch', 0, thing.x, thing.y);
      tag('A PARCEL · TO THE NEXT DOORSTEP');
      guide('parcel');
      showToast('A parcel', `The label says: ${parcel.label}`, 4200, 'wonder', 2);
      say(`A parcel, for the next doorstep. The label says: ${parcel.label}`);
    },
    /** A knock landed. Returns whether the parcel came away. */
    jolt() {
      const run = getRun();
      if (!run.parcel || sack()) return false;
      run.parcel.knots -= 1;
      if (run.parcel.knots > 0) { tag('THE STRING HOLDS'); return false; }
      run.parcel = null;
      tag('PARCEL DROPPED', true);
      say('The parcel came away and went back to the chute. It will be in the lanes again another time.');
      return true;
    },
    /** At a new chapter's doorstep, with a parcel under the arm. */
    arrive(doorstep) {
      const run = getRun();
      const parcel = run.parcel && parcelById(run.parcel.id);
      run.parcel = null;
      if (!parcel) return null;
      const record = getRecord();
      const { shelf, first } = shelve(readShelf(record.parcels), parcel.id);
      record.parcels = shelf;
      keep();
      run.aura = Math.min(1, run.aura + DELIVERED.crust);
      run.filling = Math.min(1, run.filling + DELIVERED.filling);
      run.sliceReady = Math.max(run.sliceReady, DELIVERED.slice);
      run.wobble = Math.max(0, run.wobble - DELIVERED.level);
      run.delivered = (run.delivered || 0) + 1;
      cheer();
      spawnRing(run.x, run.y - 18, 44, getColors().gold, 0.8);
      sfx('deft', 0, run.x, run.y);
      tag('DELIVERED · + CRUST + FILLING + A SLICE');
      const about = labelled(parcel.id);
      const met = about && shelf.kept[about.id];
      const line = first ? parcel.opened : `${parcel.opened.split(/(?<=[.!?])\s/)[0]} Again.`;
      showToast(`Left at ${doorstep}: ${parcel.name}`, line, first ? 7600 : 4200, 'wonder', 3, '', `<img src="${parcelSrc(parcel.id)}" width="${parcel.size[0]}" height="${parcel.size[1]}" alt="">`);
      say(`Left at ${doorstep} and opened: ${parcel.name}. ${line}${first && met ? ' Its label may be true of one you have already opened.' : ''}`);
      onShelf(parcel.id);
      return parcel.id;
    }
  };
}
