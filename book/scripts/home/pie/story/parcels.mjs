// @ts-check
/**
 * pie/story/parcels.mjs — the parcel round: thirteen parcels, each labelled with what is in somebody else's.
 *
 * In Chapter Twenty-Two the copper chute delivers descriptions: “every parcel simply became the honest description of
 * what another neighbour was packing.” These are those parcels. One lies in the lanes each chapter; taken up, it rides
 * along to the next chapter's doorstep and is opened there. Its own label is never right, and never a lie: it is the
 * right label for one of the other twelve.
 *
 * The labels run round. Each belongs to the parcel five places on, so thirteen labels are one string through all
 * thirteen parcels, and drawn on the book's ring of thirteen the string makes a star. Nothing says so until it is tied.
 *
 * The pictures are the maker's Midjourney renders (.spw/surfaces/grounds.spw). The words are the narrator's: nobody in
 * a parcel is given a line. Pure: no page, no storage; the record handed in is changed and handed back.
 */

/**
 * @typedef {{ id: string, name: string, label: string, opened: string, alt: string, size: [number, number], wrap: [string, string] }} Parcel
 *   label: what is tied to it (true of another) · opened: what is in it · size: the picture's · wrap: its paper and string
 */

/** How many places on a label's own parcel is. Five and thirteen share nothing, so the round is one round. */
export const STEP = 5;

/** In the order of a book's thirteen chapters. @type {ReadonlyArray<Readonly<Parcel>>} */
export const PARCELS = Object.freeze([
  { id: 'jars', name: 'Lights, in jars', label: 'EVENINGS, ASSORTED. HANG. DO NOT STACK.', opened: 'A kitchen, after everyone has gone to bed. Something in the jars is still up. Under the glass bell there is one bee, working late.', alt: 'A dark blue kitchen at night. Jars of green light glow on the shelves, a pot steams on the stove, and one bee hovers under a glass bell.', size: [960, 640], wrap: ['#4c6a86', '#e8d9a8'] },
  { id: 'washing', name: 'A tree’s washing', label: 'WATER, FALLING. THIS WAY UP, MOSTLY.', opened: 'A tree that kept its leaves in so long they turned into scarves. Nobody has come to the door to say which is theirs. The ones at the end are still wet.', alt: 'Long lace leaves in rose, orange and green hang from a tree like scarves, almost to the ground.', size: [960, 411], wrap: ['#b8677a', '#f0dcc0'] },
  { id: 'stall', name: 'A raven’s whole shop', label: 'ONE HARBOUR. LAMPS UNDERNEATH.', opened: 'A key, a bottle cap, one red mitten and a cracked cup of buttons. The lots are numbered one, two and five. It is best not to ask about three.', alt: 'A raven holds up a button over a stall of buttons, a key, a magnifying glass and one red mitten. The lots are numbered 1, 2 and 5.', size: [960, 640], wrap: ['#c7553a', '#2c2a33'] },
  { id: 'seals', name: 'Five seals', label: 'PARCEL. SEE INSIDE.', opened: 'A paw, three acorns and a leaf, pressed in resin. The fourth is broken clean across. It is the only one that ever closed anything.', alt: 'Five slabs of translucent resin on birch bark, stamped with a paw, three acorns and an oak leaf. The fourth is broken in two.', size: [960, 411], wrap: ['#c98f2e', '#5a3a1a'] },
  { id: 'forks', name: 'One pie, two forks', label: 'SUPPER FOR TWO. STILL HOT. HURRY.', opened: 'Two striped scarves have gone in through the lattice and come out as one. Two white gloves, two forks. Supper has been about to begin since a quarter to six.', alt: 'A golden lattice pie from above. Two black-and-white striped bands weave through the crust. A white-gloved hand holds a fork on either side.', size: [960, 960], wrap: ['#2b4fa8', '#f6f1e4'] },
  { id: 'evenings', name: 'Somebody’s evenings', label: 'ONE WHALE. KEEP WOUND.', opened: 'Lamps with the weather left in. One has a whole sunset, and rain at the bottom. Somebody has hung up a Thursday, and is not saying whose.', alt: 'Blown-glass lamps hang in a dim workshop. Each holds a small lit sky: a sunset, a shoal of sparks, a leaf.', size: [960, 640], wrap: ['#5a3b2c', '#c9d6c8'] },
  { id: 'falls', name: 'A waterfall', label: 'BREAD. OPEN BY THE WINDOW.', opened: 'It has come with its plumbing. There is a wheel on the right for turning it down at night.', alt: 'A thin waterfall drops through a dark green garden of round trees, brass pipes and small lamps into still water.', size: [960, 411], wrap: ['#2f7a74', '#d8b45a'] },
  { id: 'harbour', name: 'A harbour', label: 'TWO FLOORS. KNOCK LOW.', opened: 'The lamps were put in upside down, and it turned out better. The boats come home by looking at their own feet.', alt: 'Night water under a wooden pier. Lamps like ribbed shells float in rings of gold and green light.', size: [960, 411], wrap: ['#1f5f78', '#f0c878'] },
  { id: 'leaf', name: 'Another parcel', label: 'LIGHTS, LOOSE. KEEP THE LIDS ON.', opened: 'Wrapped in a leaf and tied with bark. Inside is a smaller one. You stop at four, out of respect.', alt: 'A square parcel wrapped in dark green leaves and tied with strips of golden bark.', size: [960, 538], wrap: ['#2f5a3c', '#d2a652'] },
  { id: 'supper', name: 'Supper for two', label: 'WASHING. STILL GROWING.', opened: 'Two bowls, two spoons, one coat on the chair. It is three in the morning. Whoever it is has gone back for the other coat.', alt: 'Two steaming bowls stand on a table by a window at night. A coat hangs over the one chair.', size: [960, 411], wrap: ['#3a5a5c', '#e6a84e'] },
  { id: 'whale', name: 'A whale', label: 'SMALL TRADE. MIND THE BEAK.', opened: 'It is made of window. They are mending it in the air, because it will not come down to be mended.', alt: 'A whale of coloured glass scales floats above a lamplit town, with ropes and scaffolding hanging from it.', size: [960, 411], wrap: ['#24594e', '#f2b650'] },
  { id: 'morning', name: 'A morning', label: 'SEALS, FIVE. ONE BROKEN IN USE.', opened: 'A window, a loaf and a red cup. The other two cups are for whoever you brought.', alt: 'A sunny kitchen counter under an open window: a loaf on a board, a red mug, two cream cups and a blue chair.', size: [960, 640], wrap: ['#d9a35c', '#a8453a'] },
  { id: 'streets', name: 'What is under the pavement', label: 'ONE PIE. TWO FORKS. TAKE NO SIDES.', opened: 'The street, with the lid off. Somebody lives below the third flagstone, and has put a lamp out. Count again.', alt: 'A city street cut open to show the earth below it: stairs, little blue doors, gardens and hanging lamps among the roots.', size: [960, 369], wrap: ['#8a5a44', '#f0e2c4'] }
].map((p) => Object.freeze({ ...p, size: /** @type {[number, number]} */ (p.size), wrap: /** @type {[string, string]} */ (p.wrap) })));

/** What closing the round shows. */
export const LAST = Object.freeze({
  id: 'street', name: 'The street came last', size: /** @type {[number, number]} */ ([960, 411]),
  alt: 'A row of shops and houses at dusk, wrapped in leaves, quilts and brown paper and tied with string, with the lights on inside.',
  opened: 'It was tied up too: the whole row, string and all, with the lights on. Thirteen labels, and every one of them had been right. Nobody could find the outside of the last parcel, so after a while they put the kettle on.'
});

export const parcelSrc = (/** @type {string} */ id) => `/book/images/parcels/${id}.webp`;
export const parcelById = (/** @type {string} */ id) => PARCELS.find((p) => p.id === id) || null;

/** The parcel a chapter has: a book is thirteen chapters, so each comes round again in the next. @param {number} chapter */
export const parcelFor = (chapter) => PARCELS[(((Math.floor(chapter) - 1) % PARCELS.length) + PARCELS.length) % PARCELS.length];

/** The parcel a parcel's label is true of. @param {string} id */
export function labelled(id) {
  const at = PARCELS.findIndex((p) => p.id === id);
  return at < 0 ? null : PARCELS[(at + STEP) % PARCELS.length];
}

/** @typedef {{ kept: Record<string, number>, tied: string[] }} Shelf */

/** A shelf read from wherever it was kept: only known parcels, and only labels whose two parcels are both open. @param {unknown} stored @returns {Shelf} */
export function readShelf(stored) {
  const from = /** @type {any} */ (stored && typeof stored === 'object' ? stored : {});
  /** @type {Record<string, number>} */
  const kept = {};
  PARCELS.forEach(({ id }) => {
    const n = Math.floor(Number(from.kept?.[id]) || 0);
    if (n > 0) kept[id] = Math.min(999, n);
  });
  const tied = PARCELS.map((p) => p.id).filter((id) => Array.isArray(from.tied) && from.tied.includes(id) && kept[id] && kept[labelled(id)?.id || '']);
  return { kept, tied };
}

/** Put a delivered parcel on the shelf. @param {Shelf} shelf @param {string} id @returns {{ shelf: Shelf, first: boolean }} */
export function shelve(shelf, id) {
  if (!parcelById(id)) return { shelf, first: false };
  const before = shelf.kept[id] || 0;
  return { shelf: { ...shelf, kept: { ...shelf.kept, [id]: Math.min(999, before + 1) } }, first: before === 0 };
}

/** Tie a parcel's label to the parcel it is thought to be true of. @param {Shelf} shelf @param {string} from @param {string} to */
export function tie(shelf, from, to) {
  const right = Boolean(shelf.kept[from] && shelf.kept[to] && labelled(from)?.id === to);
  if (!right || shelf.tied.includes(from)) return { shelf, right, closed: closed(shelf) };
  const next = { ...shelf, tied: [...shelf.tied, from] };
  return { shelf: next, right, closed: closed(next) };
}

/** Every label tied. @param {Shelf} shelf */
export const closed = (shelf) => shelf.tied.length === PARCELS.length;
export const opened = (/** @type {Shelf} */ shelf) => PARCELS.filter((p) => shelf.kept[p.id]).length;

/** How many knocks a parcel's string takes before it comes away: one more once five labels are tied. @param {Shelf} shelf */
export const knotsFor = (shelf) => (shelf.tied.length >= 5 ? 3 : 2);
