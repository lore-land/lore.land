// @ts-check
/**
 * pie/tune/guide.mjs — the game explaining itself, at a pleasant pace, in one of two voices.
 *
 * Each note is one mechanic, said when it first matters (the first knock, the first ditch in view, the first catch
 * made in order), with a small pane that shows the action (pie/render/panes.mjs). Setup › Telling › Explanations says
 * how often (never, once each, or along the way: once, and once more later), and Its voice says how: plainly, or
 * with a wink. What has been explained is kept (the record's `guide`), and Ledger › Yours can begin the guide again.
 *
 * The notes are the narrator's, not anyone's dialogue: nobody in the book is made to say a line here, and no mime is
 * ever quoted. Pure: the game asks; this answers.
 */

/** @typedef {{ title: string, plain: string, wry: string, pane: string }} Note */

/** @type {Readonly<Record<string, Note>>} */
export const GUIDE = Object.freeze({
  knock: {
    title: 'A knock',
    plain: 'A knock tips the pie. The tilt gauge under the lanes shows how far; tipped all the way, it spills.',
    wry: 'Things in the road have opinions about pies. Each knock tips it a little further; the tilt gauge keeps count so you need not.',
    pane: 'knock'
  },
  edge: {
    title: 'The edge',
    plain: 'At the edge of a spill the moment slows. Step once toward the lean to catch the pie.',
    wry: 'At the edge of a spill, time politely waits. Step toward the lean and the pie forgives you.',
    pane: 'edge'
  },
  take: {
    title: 'Crust and filling',
    plain: 'Some knocks take crust or filling too. The two bars at the foot of the lanes show what is left.',
    wry: 'Some knocks help themselves to crust or filling. The two bars at the foot of the lanes are your larder.',
    pane: 'take'
  },
  hop: {
    title: 'A ditch',
    plain: 'A ditch crosses every lane, with no way round. Hop it.',
    wry: 'A ditch is the road asking whether you have been practising your hop. There is no way round, only over.',
    pane: 'hop'
  },
  shaken: {
    title: 'Shaken',
    plain: 'A fall into a hole or a ditch shakes you: for a few seconds the edge holds half as long. A boneberry meal, a baneberry pinch, a heavy crust or practised footwork keeps your feet.',
    wry: 'Holes are patient. After one, the pie is jumpy for a few seconds. A carrier with a boneberry inside them, or a pinch in the filling, simply shrugs.',
    pane: 'shaken'
  },
  wap: {
    title: 'WAP',
    plain: 'Throw a slice at a clown: WAP. The pie on the plate is no smaller.',
    wry: 'A slice to the face is a clown’s favourite thing. The pie on the plate is somehow no smaller. Nobody asks how.',
    pane: 'wap'
  },
  taste: {
    title: 'A clown’s ticket',
    plain: 'A clown’s ticket shows how many slices it wants and what kind: a berry for sweet, a sprig for savoury, a fluted crust for crisp. Its own kind fills half again.',
    wry: 'Clowns are not fussy, exactly. They know what they like and write it on a ticket: a berry, a sprig or a crust. Bake for who is coming.',
    pane: 'taste'
  },
  order: {
    title: 'Made in order',
    plain: 'Recipes are made in the order you catch things: two boonberries, then a baneberry pinch, is a jam. Out of order, the bowl keeps what still begins a recipe.',
    wry: 'Pie is a sequence. Berry, berry, pinch is jam; berry, pinch, berry is a story about jam. The bowl remembers the part that still counts.',
    pane: 'order'
  },
  pantry: {
    title: 'A pantry room',
    plain: 'In a pantry room (~, *, $ or ?) the pantry can turn a saved boonberry into the room’s gift, and ingredients count for more.',
    wry: 'Some rooms are pantries. Catch an ingredient in one and it counts for more; open the pantry and a saved boonberry becomes the room’s gift.',
    pane: 'pantry'
  },
  sill: {
    title: 'At the sill',
    plain: 'At a chapter’s end the road asks one thing of it. Step into the lane with the right answer for crust, filling and a slice ready. A wrong one costs nothing.',
    wry: 'The sill sets a small quiz with no wrong answers that cost anything. The right one pays in pie.',
    pane: 'sill'
  },
  mime: {
    title: 'A mime and its pane',
    plain: 'A mime mimes a pane beside it, and the pane is there. Go round both, or break the pane with a slice.',
    wry: 'The wall is invisible, imaginary and entirely solid. Mimes are very good at their jobs. A slice through the pane is the polite reply.',
    pane: 'mime'
  },
  ground: {
    title: 'What is underfoot',
    plain: 'The road is laid with something, and it is felt: each ground gives one thing and takes one. A new chapter says which. Setup, The board, lays one ground all the way through, or none.',
    wry: 'Somebody chose this floor. It is kinder about one thing and less kind about another, like most hosts. Each chapter says which as you come in; Setup will carpet the whole book, if asked.',
    pane: 'ground'
  },
  parcel: {
    title: 'A parcel for the next doorstep',
    plain: 'Step into its lane to take it up. Carry it to the end of the chapter and it is opened: crust, filling, a slice ready and a steadier pie. A knock loosens the string; a second one drops it.',
    wry: 'It is going to the next doorstep, and so are you. Arrive together and it opens. The string forgives one knock. The label is about somebody else’s parcel; that is not a mistake.',
    pane: 'parcel'
  },
  folio: {
    title: 'A mime at the press',
    plain: 'The mime is painting a page behind its pane. Go by in the lane beside the pane, and your warm pie sets the page clear. Too far off and it sets cloudy; a slice breaks the pane and the page is gone.',
    wry: 'The pane is imaginary, the page is not, and glass wants warmth to set. You happen to be carrying a pie. Go by close, touch nothing, and accept the nod.',
    pane: 'folio'
  },
  heel: {
    title: 'For the walk',
    plain: 'Step onto the golden heel beside the neighbour. It gives flour, steadies the pie and readies your next slice at once.',
    wry: 'She left you the good end. Step on the golden heel for flour, a steadier pie and a slice ready to throw. Mind the crumbs.',
    pane: 'neighbour'
  },
  neighbour: {
    title: 'A neighbour',
    plain: 'Share a whole slice with the neighbour carrying bread home and she remembers: her bread turns up in the flour on every road after.',
    wry: 'Share a slice and you have a neighbour for life, or at least for every road after. Her bread turns up in the flour; she likes a savoury slice best.',
    pane: 'neighbour'
  },
  tilt: {
    title: 'The berry in the dish',
    plain: 'The berry rolls the way the pie leans. Step the way it rolls and the pie comes level. Gold footprints are a quick catch, worth twice as much. The word underfoot says what tipped it.',
    wry: 'The berry knows first. Step the way it rolls and the pie comes level; gold footprints mean now. The word underfoot says whose fault it was.',
    pane: 'tilt'
  },
  ways: {
    title: 'How it is caught',
    plain: 'The road lends you ways of catching: tossed from a hop, on a turn from an arrow, slow from a beaver, held while you stand still with the pie level, in time at the top of a hop. You can hold two, for a few seconds. The next thing you catch is caught that way, and the pie it makes flies that way.',
    wry: 'Anyone can catch a boonberry. Catching one tossed and on a turn is a style. The road lends the ways, two at a time, and the pie remembers them when it is thrown.',
    pane: 'ways'
  },
  ask: {
    title: 'A way on the ticket',
    plain: 'The mark at the end of a ticket is how the clown would like it: = held, ^ tossed, ~ on a turn, … slow, ♪ in time. It lights when your next slice would come that way. Its own kind, its own way, is the whole ticket, and your next slice is ready at once.',
    wry: 'Some clowns have views on delivery. The mark at the end of the ticket lights when your next slice would suit. The right slice in the right way is the whole ticket, and rarer than you would think.',
    pane: 'ask'
  },
  relief: {
    title: 'Someone waiting',
    plain: 'As a room opens, two people wait with their hands out. Step into a lane and the pie is theirs to carry, with what they are good at. Walk by and it stays with you.',
    wry: 'They have been standing there with their hands out for some time. Step into a lane and the pie is theirs, knack and all. Walk by and they will be perfectly nice about it.',
    pane: 'relief'
  },
  pass: {
    title: 'Hand to hand',
    plain: 'For a moment two people hold one pie. Bring it level and the pass is clean: the pie steadies and a slice is ready. Bring it tipping, and they catch it between them.',
    wry: 'One pie, four hands, and a moment of everybody being very polite. Bring it level and it leaves level, with a slice ready. Bring it sideways and they will sort it out between them.',
    pane: 'pass'
  },
  clothes: {
    title: 'On loan',
    plain: 'Whoever hands the pie on lends something they are wearing, and it guards against one kind of tilt. It goes home when the pie comes back to whoever it belongs to, with a mark on it from the road.',
    wry: 'Nobody hands over a pie and nothing else. What they lend does one useful thing and goes home with a stain. The figure in plain lines carries theirs over an arm, and will not be drawn into it.',
    pane: 'clothes'
  }
});

/** How often the guide speaks: never, once a note, or once and once more later. */
export const GUIDE_MODES = Object.freeze({ quiet: 0, once: 1, along: 2 });

/**
 * The note to show now, or null.
 * @param {string} id @param {{ mode?: string, voice?: string, seen?: Record<string, number> }} [how]
 * @returns {{ id: string, title: string, line: string, pane: string } | null}
 */
export function guideSays(id, { mode = 'once', voice = 'plain', seen = {} } = {}) {
  const note = GUIDE[id];
  if (!note) return null;
  const times = GUIDE_MODES[/** @type {keyof typeof GUIDE_MODES} */ (mode)] ?? 1;
  if ((Number(seen[id]) || 0) >= times) return null;
  return { id, title: note.title, line: voice === 'wry' ? note.wry : note.plain, pane: note.pane };
}
