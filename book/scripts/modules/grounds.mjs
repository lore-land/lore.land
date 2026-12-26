// @ts-check
/**
 * grounds.mjs — what the land is laid with: twelve materials, one tile each, shared by the road and the book.
 *
 * The same tile is the road in the lanes (pie/render/grounds.mjs), what that road is like to walk on
 * (pie/sim/footing.mjs), and the paper a copy is lined with (home/bindery.mjs, endpapers.mjs). One table, so a
 * material means the same thing wherever a reader meets it.
 *
 * The tiles are Midjourney renders chosen from the maker's own (.spw/surfaces/grounds.spw says which): a ground can
 * be rendered; the figure in plain lines never is. Each tile repeats without a seam, 512 × 512, and is only fetched
 * when a road or a cover is laid with it.
 *
 * Pure: names, words, and an address.
 */

/**
 * @typedef {{ name: string, words: string, says: string, foot: string }} Ground
 *   name: on a card · words: inside a sentence ("lines it with …") · says: what it is, in one line
 *   foot: how it carries, said plainly (the numbers are footing.mjs's)
 */

/** @type {Readonly<Record<string, Ground>>} */
export const GROUNDS = Object.freeze({
  loam: { name: 'Loam', words: 'loam', says: 'Frost on top, breakfast underneath.', foot: 'Knocks land softer. The pie settles slower.' },
  husk: { name: 'Husk paper', words: 'husk paper', says: 'Loose scraps, bound into a sheet. Every parcel in the land starts here.', foot: 'Steps tip the pie less. Knocks land harder.' },
  roots: { name: 'Lit roots', words: 'lit roots', says: 'The ants’ streets, seen from above. Somebody is always just getting home.', foot: 'The pie settles quicker. Steps tip it more.' },
  tile: { name: 'Glazed tile', words: 'glazed tile', says: 'Each one was fired round a note. Nobody has walked them in order.', foot: 'Slices are ready sooner. Knocks land harder.' },
  silk: { name: 'Raw silk', words: 'raw silk', says: 'Rented by the yard. The court asks you not to run.', foot: 'Steps tip the pie less. It settles slower.' },
  lattice: { name: 'Lattice crust', words: 'lattice crust', says: 'Mostly gaps, and it holds anyway.', foot: 'Slices are ready sooner. Steps tip the pie more.' },
  nacre: { name: 'Nacre', words: 'nacre', says: 'Something got in once and was made welcome, a layer at a time.', foot: 'The pie settles quicker. Knocks land harder.' },
  wing: { name: 'Cast wings', words: 'cast wings', says: 'The shell keeps the shape after the singer leaves.', foot: 'Steps tip the pie less. Slices take longer.' },
  scale: { name: 'Wet scales', words: 'wet scales', says: 'Laid like slates, so the water knows which way is down.', foot: 'Knocks land softer. Slices take longer.' },
  comb: { name: 'Honeycomb', words: 'honeycomb', says: 'One cell, repeated until it carries weight.', foot: 'Knocks land softer. Steps tip the pie more.' },
  resin: { name: 'Resin', words: 'resin', says: 'It moves first and hardens later. So do most promises.', foot: 'The pie settles quicker. Slices take longer.' },
  lens: { name: 'Lenses', words: 'lenses', says: 'Each disc has its own opinion of what is underneath.', foot: 'Slices are ready sooner. The pie settles slower.' }
});

/** What each place in the lanes is laid with (the scene ids of pie-world.mjs). Resin and lenses are laid nowhere: only chosen. */
export const PLACE_GROUND = Object.freeze({
  field: 'loam', gate: 'husk', lanes: 'roots', plaza: 'tile', court: 'silk', table: 'lattice',
  scullery: 'nacre', belfry: 'wing', canal: 'scale', bakehouse: 'comb'
});

/** Every ground in small, side by side in the table's order (book/images/grounds/swatches.webp). @param {string} id */
export const swatchStyle = (id) => `background-image: url(/book/images/grounds/swatches.webp); background-size: ${Object.keys(GROUNDS).length * 100}% 100%; background-position: ${(Object.keys(GROUNDS).indexOf(id) / (Object.keys(GROUNDS).length - 1)) * 100}% 0`;
export const isGround = (/** @type {unknown} */ id) => typeof id === 'string' && Object.hasOwn(GROUNDS, id);

/** Where a ground's tile is. @param {string} id */
export const groundSrc = (id) => (isGround(id) ? `/book/images/grounds/${id}.webp` : '');

/**
 * The ground under the feet now: the road's own choice ('drawn', 'place' or a ground's id) and the place passing.
 * @param {string} choice @param {string} place a scene id
 */
export const groundFor = (choice, place) => (isGround(choice) ? choice : PLACE_GROUND[/** @type {keyof typeof PLACE_GROUND} */ (place)] || 'roots');
