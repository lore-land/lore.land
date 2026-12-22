// @ts-check
// A second coat over the first thumbnail. These are the jokes in the
// margins, independent of the chapter prose and the reader's progress.
export const strips = [
  { name: 'The other shoe', witness: 'shoe', chapters: [15, 18, 19, 21, 24], source: 'october-2026/#folio-1020-06', folio: 'Headline honk in clown downtown' },
  { name: 'The hat check', witness: 'grocer', chapters: [13, 14, 17, 16, 25], source: 'october-2026/#folio-1018-01', folio: 'It is my boonhat' },
  { name: 'The house band', witness: 'spill', chapters: [5, 2, 9, 22, 23, 26], source: '#folio-24', folio: 'How to make honk' },
  { name: 'Public works', witness: 'lookout', chapters: [1, 4, 8, 12], source: '#folio-03', folio: 'Boof and the Boonberry Pool' },
  { name: 'The tasting committee', witness: 'biscuits', chapters: [3, 7, 6, 10, 11, 20], source: '#folio-0927-16', folio: 'Honk about a pie, legal pad' }
];

/** @type {Record<string, [string, string, string]>} */
export const witnesses = {
  shoe: ['The other shoe', 'A brown leather shoe alone on a narrow ledge.', '“He asked if I’d seen anyone following him. I said I’d been one step ahead of him all evening.”'],
  grocer: ['The grocer', 'A purple bird in a pile of berries wears half a shell in the grocery aisle.', '“The hats came by the dozen. This morning one of them started asking for its mother.”'],
  spill: ['The pie', 'A pie in a tin tips over the edge of a windowsill.', '“The score said to cool on the sill for eight bars. I came in a little early.”'],
  lookout: ['The morning shift', 'A green lookout in a red mushroom cap peers around a corner at the sun.', '“I took the sunrise shift so the Keeper could sleep. It’s my first day. Which way do I turn the sun?”'],
  biscuits: ['The Raven of the Broken Biscuits', 'A little green passenger and a black bird share the pan of a scale.', 'Thursday was lighter by one biscuit each time they weighed it. The raven has asked for a third weighing.']
};

/** @type {Record<number, [string, string]>} */
export const cuts = {
  1: ['An ant holds a torch under Boof’s enormous nose.', '“You’ve dug through the high street.” The ant lifts his torch. “Are you the diversion?”'],
  2: ['A white goose honks ahead of two offset echoes.', 'One goose showed up for rehearsal. The grove billed us for a trio.'],
  3: ['A calendar leaf and a feather balance on brass scales.', 'The Genie weighed Thursday before lunch. Afterwards he couldn’t find it.'],
  4: ['A thorny berry rides a huge key toward a tiny keyhole.', 'The berry predicted the key wouldn’t fit. The locksmith widened the door.'],
  5: ['A cricket fiddles beside a split in the floor.', 'The crickets stop at a lie. The conductor raises his baton. “One last rehearsal.”'],
  6: ['An extra slice hovers over a whole lattice pie.', '“I’ve had three slices,” said the clerk. “Could you point to the part I ate?”'],
  7: ['A blueberry in a tie casts the shadow of a magician.', 'The only berry that can’t predict the future has been put in charge of reservations.'],
  8: ['A beaver in a work cap lifts one teaspoon of water.', 'The well is nearly full. The beaver has asked for a second spoon, for the night shift.'],
  9: ['A purple turnip plays a brass trumpet.', 'The turnip was only keeping a place in the rack. Then somebody gave it a solo.'],
  10: ['A hammer taps a pie with brass hinges on the crust.', '“Is the pie done?” “Try the handle.”'],
  11: ['A wasp hauls an enormous hollow crown by a cord.', 'The crown came with an empire. Delivery was extra.'],
  12: ['Torch-ants unroll a red carpet through snowy hedges.', 'The ants left one furrow open for whoever came next. Even the dog who dug up their street.'],
  13: ['A drop of ink hangs over the last line of a ledger.', 'The cloakroom has one last line for the owner’s name. The ink is prepared to wait.'],
  14: ['A black bowler floats above a gap torn in graph paper.', 'The hat checked itself in. The peg spent all Thursday trying to reach it.'],
  15: ['A red footprint crosses stamps of an eye, a parcel and a door.', 'Three witnesses. Three stories. The detective stamped all three with his left foot.'],
  16: ['Boof eyes a leaning stack of freshly washed plates.', 'They offered Boof the title for one course. She’d understood there would be something on the plates.'],
  17: ['An owl stares into an empty filing drawer.', '“Describe the owner.” The clerk drew the hat and wrote “tall.”'],
  18: ['A red shoe with a brass horn follows a ring of floury prints.', 'After ninety steps the detective caught up with the suspect. He was wearing it.'],
  19: ['A spiral snail grazes the edge of a price tag.', 'The detective wrote “Suspect at large.” The snail was still on the decimal point.'],
  20: ['A pie with a red switch faces a spoonful of jam.', 'The committee voted to turn the pie off. It asked to finish its jam first.'],
  21: ['Boof sniffs a red shoe with a trumpet in its heel.', 'The tongue said Bazongas. The heel said HONK. Boof declined to put words in the other shoe’s mouth.'],
  22: ['A brass pipe spits out a long pink receipt.', 'Someone ordered sheet music. The chute sent a description of a noise. The band played it twice.'],
  23: ['A trombone pours gravy and musical notes into a pie.', 'They asked the old brass player what key the gravy was in. He passed the ladle. “Taste.”'],
  24: ['Four windows each frame part of the same long red shoe.', 'Four judges identified four suspects. The cobbler took one measurement.'],
  25: ['A clown leans close to a bakery window with hands clasped behind his back.', 'The queue left a gap for the hat. Nobody could tell if the gap was moving up.'],
  26: ['A slice slips as a ribbon of filling curls into musical notes.', 'One pie hit the floor. The band downstairs is still playing the spill.']
};

// One cut from a chapter the trope actually visits. Keep the figure out
// of the detective's files and let the ear identify the hallway player.
/** @type {Record<string, number>} */
export const tropeCuts = {
  'exactly-one': 26, 'floating-title': 14, 'never-smaller': 6, wap: 25,
  'silent-protest': 18, 'off-switch': 20, 'said-so': 4, glimpse: 1,
  'plain-lines': 17, 'warm-question': 9, 'forgiving-glass': 19,
  'slow-gift': 8, records: 15, 'missing-day': 3, 'beyond-the-frame': 16,
  'right-angle-companion': 21, 'torch-arm': 22
};

/** @param {number} chapter */
export function cutPath(chapter) {
  const nn = String(chapter).padStart(2, '0');
  return '/book/images/' + (cuts[chapter] ? 'cutouts' : 'thumbs') + '/' + nn + '.webp';
}

/** @param {string} id */
export function tropeCut(id) {
  const chapter = tropeCuts[id];
  const strip = strips.find(s => s.chapters.includes(chapter));
  if (!strip) return null;
  const link = document.createElement('a');
  link.className = 'trope-cut';
  link.href = '/folios/?cut=' + chapter + '#cutouts';
  const [alt, line] = cuts[chapter];
  const img = document.createElement('img');
  Object.assign(img, { src: cutPath(chapter), alt, width: 544, height: 306, loading: 'lazy' });
  const caption = document.createElement('span');
  const next = document.createElement('small');
  next.textContent = 'Follow “' + strip.name + '” →';
  caption.append(line, next);
  link.append(img, caption);
  return link;
}
