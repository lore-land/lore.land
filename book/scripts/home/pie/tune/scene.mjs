// @ts-check
/**
 * pie/tune/scene.mjs — semantic handles as one dimension on the genre shelves.
 *
 * A handle is the word in brackets: =feel[jazz], =wap[cream], =steps[tiptoe].
 * Each chosen handle leans one shelf (boon, bane, bone, bonk, honk), the same
 * five the genre dial already tunes. The play loop stays in pie-game.mjs.
 * This folder is the scene contract: the menu reads it, the lanes feed it to
 * the shelves, and factshift.center keeps a cousin of scenePhysics in its own
 * scene-tune (field, parlour, hall, carnival, hush).
 */

import { GROUNDS } from '../../../modules/grounds.mjs';
import { CLOTHES, CLOTHES_IDS } from '../sim/clothes.mjs';

/** @typedef {'boon' | 'bane' | 'bone' | 'bonk' | 'honk'} Shelf */
/** @typedef {{ shelf: Shelf, teach: string, joke?: string, nudge?: string }} Handle */
/** @typedef {import('../render/hour.mjs').HourMode} HourMode */

/** @type {ReadonlyArray<Shelf>} */
export const SHELVES = Object.freeze(['boon', 'bane', 'bone', 'bonk', 'honk']);

/** @type {Readonly<Record<Shelf, string>>} */
export const SHELF_GENRE = Object.freeze({
  boon: 'fairy tale',
  bane: 'absurd reality',
  bone: 'low magic',
  bonk: 'the knock that enters bane',
  honk: 'the echo that enters boon'
});

/* What the road is laid with: each ground says what it is, and how it is to walk on if Underfoot is felt. */
/** @type {Record<string, Shelf>} */
const GROUND_SHELF = { loam: 'boon', husk: 'bone', roots: 'boon', tile: 'bonk', silk: 'bane', lattice: 'honk', nacre: 'boon', wing: 'honk', scale: 'bane', comb: 'bone', resin: 'bonk', lens: 'bonk' };
const GROUND_HANDLES = Object.freeze({
  drawn: Object.freeze({ shelf: /** @type {Shelf} */ ('bone'), teach: 'Line and pale wash, as the lanes were first drawn.' }),
  place: Object.freeze({ shelf: /** @type {Shelf} */ ('boon'), teach: 'Each place lays its own: loam in the field, lit roots under Bonk City, honeycomb in the bakehouse.' }),
  ...Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [id, Object.freeze({ shelf: GROUND_SHELF[id], teach: `${g.says} All the way through the book. ${g.foot.replace(/\.$/, '')}, if Underfoot is felt.` })]))
});

/* What each garment is worth, worn every chapter: said from the one table (pie/sim/clothes.mjs). */
/** @type {Record<string, Shelf>} */
const CUT_SHELF = { strap: 'bone', waistcoat: 'bonk', collar: 'boon', ruff: 'honk', apron: 'bane', ribbon: 'boon' };
const CLOTHES_HANDLES = Object.freeze({
  own: Object.freeze({ shelf: /** @type {Shelf} */ ('bone'), teach: 'Everyone wears what they came in.' }),
  lent: Object.freeze({ shelf: /** @type {Shelf} */ ('honk'), teach: 'Whoever hands the pie on lends what they are wearing, and each thing guards against one kind of tilt. It comes home with a mark on it from the road.' }),
  ...Object.fromEntries(CLOTHES_IDS.map((id) => [id, Object.freeze({ shelf: CUT_SHELF[id], teach: `${CLOTHES[id].name.charAt(0).toUpperCase()}${CLOTHES[id].name.slice(1)}, whoever is under the hat. ${CLOTHES[id].does}` })]))
});

/** Every hour mode has a teaching line. A mode with no line does not type-check. @type {Readonly<Record<HourMode, Handle>>} */
const HOUR_HANDLES = Object.freeze({
  place: { shelf: 'bone', teach: 'Each place keeps the one light it always had.' },
  passage: { shelf: 'boon', teach: 'The road takes its hour from the passage beside it: dawn where the page says dawn, lanterns where it says lamplight.' },
  arc: { shelf: 'honk', teach: 'Every chapter is a day: the sun comes up at its first line and the lamps are lit by its last.' },
  dawn: { shelf: 'boon', teach: 'Always first light. The frost never quite leaves.' },
  noon: { shelf: 'bone', teach: 'Always noon. Hard, honest, and no shadow to hide a puddle in.' },
  dusk: { shelf: 'honk', teach: 'Always the last level amber. Every ridge throws a long shadow.' },
  night: { shelf: 'bane', teach: 'Always night. The road is what the lanterns say it is.' },
  clock: { shelf: 'bone', teach: 'The hour on your own clock. Carry at midnight and the lanes know.' }
});

/**
 * @param {string} name
 * @returns {Record<string, Handle>}
 */
function volumeHandles(name) {
  return Object.fromEntries([0, 0.25, 0.5, 0.75, 1].map(value => [
    value, { shelf: 'bone', teach: value ? `${name} at ${value * 100}% of the original level.` : `${name} muted. Your other choices are kept.` }
  ]));
}

/** @type {Readonly<Record<string, Readonly<Record<string, Handle>>>>} */
export const HANDLES = Object.freeze({
  master: volumeHandles('All game audio'),
  score: volumeHandles('Music and character themes'),
  effects: volumeHandles('Actions and menu sounds'),
  signals: volumeHandles('Approaches, tilt and lane warnings'),
  ambience: volumeHandles('Weather and background sounds'),
  focus: {
    steady: { shelf: 'bone', teach: 'Keep the mix steady during lane warnings.' },
    gentle: { shelf: 'bone', teach: 'Let other sounds recede briefly under each lane warning.' },
    strong: { shelf: 'bone', teach: 'Lower the music and surroundings further while the warning plays.' }
  },
  narration: {
    all: { shelf: 'bone', teach: 'Show the full range of events as you carry.' },
    key: { shelf: 'bone', teach: 'Keep chapter turns, meetings and important events. Pause to read the rest.' },
    pause: { shelf: 'bone', teach: 'Only urgent notices interrupt play. Pause to read recent events and passages.' }
  },
  feel: {
    written: { shelf: 'bone', teach: 'The chapter keeps the pocket it was written in.' },
    jazz: { shelf: 'honk', teach: 'The upper voice quotes the chapter a beat late, the way a person repeats a joke they only half heard.', joke: 'late_quote', nudge: 'a quote that arrives late' }
  },
  swing: {
    chapter: { shelf: 'bone', teach: 'This chapter’s own lilt. The next chapter will not borrow it.' },
    straight: { shelf: 'bone', teach: 'Even eighths. Useful when you are counting. The dance will notice.' },
    lilt: { shelf: 'honk', teach: 'A light triplet. The foot arrives early and pretends it meant to.', joke: 'early_foot', nudge: 'a foot that pretends' },
    deep: { shelf: 'bonk', teach: 'The note sits back, like a reply you drafted twice and still sent.', joke: 'drafted_twice', nudge: 'a reply drafted twice' }
  },
  wap: {
    splat: { shelf: 'boon', teach: 'A slapstick crack, then the wet fall. Crust, then filling. Three recorded takes, so it is never one slap.' },
    pillow: { shelf: 'bone', teach: 'The crack is muffled, as into a cushion. The filling still arrives.', joke: 'cushion', nudge: 'a cushion' },
    cream: { shelf: 'honk', teach: 'The crack, then a slide whistle. A noisemaker brought to a meeting.', joke: 'birthday', nudge: 'a whistle at a meeting' },
    bell: { shelf: 'boon', teach: 'The crack, then a fairground ding. The prize sounds like news.', joke: 'prize', nudge: 'a prize already paid for' }
  },
  steps: {
    ground: { shelf: 'bone', teach: 'The ground underfoot. Grass is a guiro scrape. Cobble is a clave tick. The ear chooses which of the three takes.' },
    tiptoe: { shelf: 'honk', teach: 'A plucked note above that ground. The lane is still there, softer.', joke: 'tiptoe', nudge: 'a quiet exit' },
    felt: { shelf: 'bane', teach: 'Almost no attack. Socks. The scrape and the tick stay, hushed.', joke: 'socks', nudge: 'socks in the hall' },
    wood: { shelf: 'bonk', teach: 'A woodblock tock on the step. Every step announced.', joke: 'receipt', nudge: 'a read receipt' }
  },
  hopSound: {
    adaptive: { shelf: 'bone', teach: 'The classic hop answers first, then mellows into a warm brush when you hop in rapid chains.' },
    trope: { shelf: 'honk', teach: 'Full cartoon spring and celesta sparkle on every leap, unsoftened.' },
    felt: { shelf: 'bane', teach: 'A soft felt lift and low air — the leap stays felt, never shrill.' },
    off: { shelf: 'bane', teach: 'Silent leaps; only the landing speaks to the cobbles.' }
  },
  voicing: {
    folk: { shelf: 'boon', teach: 'Celesta and wood lead the theme. A table, not a stage.' },
    warm: { shelf: 'bone', teach: 'Vibes and a low bass. The theme sits in the parlour.' },
    bright: { shelf: 'honk', teach: 'Bells. The theme announces itself before the answer.' },
    velvet: { shelf: 'bane', teach: 'Felt hammers. The same theme, as if the room had gone to night.' }
  },
  songSpace: {
    natural: { shelf: 'bone', teach: 'The place you are already in: field, plaza, or court.' },
    close: { shelf: 'bane', teach: 'Dry and near. A voice memo recorded under a blanket.' },
    hall: { shelf: 'boon', teach: 'A concert hall. Even a small honk is handed a balcony.' }
  },
  ear: {
    open: { shelf: 'bone', teach: 'The chapter’s intervals, and the recorded takes in turn. Nothing is softened.' },
    bright: { shelf: 'honk', teach: 'A wider pentatonic, still lifted. The loudest take of each sound: the crack, the tick.', joke: 'bright', nudge: 'the loudest take' },
    warm: { shelf: 'boon', teach: 'A pentatonic, in the room, a little quieter. The middle take: the body of the sound.', joke: 'pentatonic', nudge: 'a softer tune' },
    near: { shelf: 'bone', teach: 'A triad, short, close. The middle take again, and the egg’s beating tones stay out.', joke: 'triad', nudge: 'a near triad' },
    hush: { shelf: 'bane', teach: 'That triad, shorter, the quietest take, and nothing above the room.', joke: 'hush', nudge: 'a hush' }
  },
  kineticFollow: {
    play: { shelf: 'bone', teach: 'Turn or jump to shape the beat. Boof bounds and you answer. Share a slice for a clerk’s crisp stamps or the bread neighbour’s softer bow.' },
    freeze: { shelf: 'bone', teach: 'Hold the last movement while the chapter clock keeps running.' }
  },
  kineticResponse: {
    0: { shelf: 'bone', teach: 'Keep a steady arrangement.' },
    0.5: { shelf: 'bone', teach: 'Let movement gently colour the arrangement.' },
    1: { shelf: 'bone', teach: 'Hear the full effect of movement.' }
  },
  kineticFoley: volumeHandles('Road percussion · boots, flour, wood and drum in character replies'),
  kineticBand: volumeHandles('Live ensemble'),
  kineticSolo: {
    all: { shelf: 'bone', teach: 'Hear the four voices with the live ensemble.' },
    lattice: { shelf: 'bone', teach: 'Isolate Lattice and keep lane signals audible.' },
    viscosity: { shelf: 'bone', teach: 'Isolate Viscosity and keep lane signals audible.' },
    refraction: { shelf: 'bone', teach: 'Isolate Refraction and keep lane signals audible.' },
    suspension: { shelf: 'bone', teach: 'Isolate Suspension and keep lane signals audible.' },
  },
  lattice: volumeHandles('Lattice'),
  viscosity: volumeHandles('Viscosity'),
  refraction: volumeHandles('Refraction'),
  suspension: volumeHandles('Suspension'),
  music: {
    kinetic: { shelf: 'bone', teach: 'Four recorded voices follow the lane beat and your movement.' },
    quiet: { shelf: 'bone', teach: 'Only what happens. The room does not accompany you.' },
    groove: { shelf: 'honk', teach: 'Rhythms you have found, still under the carry, the way a chorus sticks after you leave.' },
    songs: { shelf: 'boon', teach: 'The soundtrack keeps your place across chapters and retries.' },
    full: { shelf: 'boon', teach: 'The room’s chord, held. You are inside the song, and the song has noticed.' }
  },
  playlist: {
    all: { shelf: 'boon', teach: 'Play all three songs in order, then start again.' },
    furrow: { shelf: 'boon', teach: 'Repeat Furrow Swing.' },
    ninth: { shelf: 'honk', teach: 'Repeat A Warm Place for the Ninth.' },
    thursday: { shelf: 'bone', teach: 'Repeat The Field Keeps Thursday.' }
  },
  themes: {
    calls: { shelf: 'honk', teach: 'A short call, three notes, and they leave. The chapter does not answer.' },
    themes: { shelf: 'boon', teach: 'The carrier’s three steps, coloured by this chapter’s lean. The theme stays long enough to be answered.' }
  },
  cues: {
    shaped: { shelf: 'bone', teach: 'A low thing rises a step. A tall thing falls one. The warning has looked at what is coming.' },
    one: { shelf: 'boon', teach: 'One warning for everything, the same interval. You learn the sound and not the shape.' },
    off: { shelf: 'bane', teach: 'No warning. You meet the wall with your face, which is also data.' }
  },
  tap: {
    throw: { shelf: 'bonk', teach: 'A tap throws there. The hand picks the lane. The pie does the talking.' },
    go: { shelf: 'boon', teach: 'A tap walks there. You point, and the carrier believes you meant the whole way.' },
    step: { shelf: 'bone', teach: 'A tap takes one step toward it. Patience, as a button.' },
    hop: { shelf: 'honk', teach: 'A tap hops. The ground is a suggestion you declined.' },
    none: { shelf: 'bane', teach: 'A tap in the lanes does nothing. The buttons keep the job.' }
  },
  doubleTap: {
    none: { shelf: 'bone', teach: 'Two taps are two taps. The second one is not a secret.' },
    hop: { shelf: 'honk', teach: 'The second tap hops. A double-take that leaves the ground.' },
    throw: { shelf: 'bonk', teach: 'The second tap throws. The first was only looking.' },
    go: { shelf: 'boon', teach: 'The second tap walks there. Commitment, after a pause people mistake for doubt.' }
  },
  swipeUp: {
    step: { shelf: 'bone', teach: 'A quick swipe steps ahead. A slow drag still steps. Speed is the same verb, said louder.' },
    hop: { shelf: 'honk', teach: 'A quick swipe hops. A slow drag steps. One gesture, two intentions, which is how most arguments start.', joke: 'two_speeds', nudge: 'two speeds of the same hand' }
  },
  buttons: {
    middle: { shelf: 'bone', teach: 'Throw and hop sit together, where one thumb can find them both.' },
    sides: { shelf: 'bonk', teach: 'One under each thumb. The screen is the road between two decisions.' },
    ab: { shelf: 'honk', teach: 'Diagonal, the way a console sits in a lap and pretends it is still a table.' }
  },
  controls: {
    icons: { shelf: 'honk', teach: 'Pictures only. You know which is which, or you will after one confident miss.' },
    words: { shelf: 'bone', teach: 'The buttons say their names. A kindness when the screen is large or the hour is late.' }
  },
  arrows: {
    row: { shelf: 'bone', teach: 'In a row, under the road, like a sentence you can walk.' },
    sides: { shelf: 'bonk', teach: 'Split, so each thumb owns a direction and neither owns the excuse.' },
    cross: { shelf: 'boon', teach: 'A cross. Up is still ahead. The shape is the reminder.' }
  },
  controlsPlace: {
    under: { shelf: 'bone', teach: 'Under the screen, on the ground the buttons stand on.' },
    edges: { shelf: 'bonk', teach: 'At the edges, where the thumbs rest when the phone is turned on its side.' },
    over: { shelf: 'honk', teach: 'Over the lanes, see-through. The road shows through the hands.' }
  },
  // How the story reads. The words are the book's either way; these are the page they are set on.
  flowFace: {
    book: { shelf: 'boon', teach: 'The book’s own serif. It reads the way the chapter page does.' },
    plain: { shelf: 'bone', teach: 'A plain sans. Fewer hooks for the eye to catch on at speed.' },
    spaced: { shelf: 'bone', teach: 'Plain letters with room between them and between words. Slower to crowd, easier to find your place in.' }
  },
  flowLead: {
    1.45: { shelf: 'bonk', teach: 'Lines set close. More of the chapter in view, less air to find the next line by.' },
    1.7: { shelf: 'bone', teach: 'The book’s own leading.' },
    1.95: { shelf: 'boon', teach: 'Lines set wide apart. A glance away to the lanes comes back to the right one.' }
  },
  flowMeasure: {
    narrow: { shelf: 'bonk', teach: 'A short line, like a newspaper column. The eye barely travels.' },
    book: { shelf: 'bone', teach: 'A book’s measure: about ten words to the line.' },
    wide: { shelf: 'honk', teach: 'A long line. Fewer turns, and each one further to come back from.' }
  },
  flowInk: {
    soft: { shelf: 'boon', teach: 'Passages you are not in sit back, and the page’s edges fade. The one you are passing is the dark one.' },
    even: { shelf: 'bone', teach: 'Every passage in the same ink. Nothing recedes; the mark alone says where you are.' },
    strong: { shelf: 'bonk', teach: 'Full ink, no fade at the edges, and the passing one boxed. For bright rooms and tired eyes.' }
  },
  flowMark: {
    band: { shelf: 'boon', teach: 'A gold band behind the passage the carry is in.' },
    rule: { shelf: 'bone', teach: 'A rule down its margin and nothing behind the words.' },
    none: { shelf: 'bane', teach: 'No mark. The page scrolls, and you are trusted to know where you are.' }
  },
  captionSize: {
    0.9: { shelf: 'bonk', teach: 'A small caption. More road shows under it.' },
    1: { shelf: 'bone', teach: 'The caption at the size it was drawn.' },
    1.2: { shelf: 'boon', teach: 'A larger caption. It takes a little of the far road to say it.' },
    1.4: { shelf: 'boon', teach: 'The largest caption: read from an arm’s length, or across a room.' }
  },
  captionHold: {
    0.8: { shelf: 'bonk', teach: 'Captions pass a little sooner. More of the chapter is said; each line has less time.' },
    1: { shelf: 'bone', teach: 'A caption stays about as long as its words take to read.' },
    1.35: { shelf: 'boon', teach: 'A caption lingers. Fewer are shown, and the ones that are can be read twice.' },
    1.8: { shelf: 'boon', teach: 'A caption stays nearly twice as long. The carry outruns the page; the lanes pick up where the newest sentence opens.' }
  },
  // The board: what the road is painted with, and what it wears as the book goes by.
  boardInk: {
    cover: { shelf: 'bone', teach: 'The board takes the colours of the cover this copy is bound in.' },
    dawn: { shelf: 'boon', teach: 'Frost paper and first light, whatever the cover. Chapter One’s field, kept.' },
    vellum: { shelf: 'bone', teach: 'Warm press vellum, walnut ink, and verdigris. Set like a freshly pulled proof.' },
    lantern: { shelf: 'bonk', teach: 'Night cloth and lantern gold. Bonk City after the lamplighter’s bell.' },
    baize: { shelf: 'boon', teach: 'Deep green scullery baize, stoneware cream, and brass. Quiet on the eye after dusk.' },
    ember: { shelf: 'honk', teach: 'Hearth-warm paper and brick red. The kiln doors, left open.' },
    frost: { shelf: 'bane', teach: 'Salt white and cold teal. Nothing on this road is warm unless it is alive.' },
    ink: { shelf: 'bone', teach: 'Black line on white. The road as the figure under the hat is drawn: plain lines, most contrast.' }
  },
  boardHour: HOUR_HANDLES,
  boardGround: GROUND_HANDLES,
  groundShow: {
    0.6: { shelf: 'bone', teach: 'The ground barely shows: a grain under the lines.' },
    1: { shelf: 'bone', teach: 'The ground shows plainly, and everything on it still reads first.' },
    1.5: { shelf: 'honk', teach: 'The ground in full relief. Look down; somebody made that.' }
  },
  boardEdge: {
    plain: { shelf: 'bone', teach: 'The road’s edges are bare. Nothing at the side to look at.' },
    ruled: { shelf: 'bone', teach: 'Bookbinder margin rules and quiet mile-ticks along the curb: structure without scenery.' },
    dressed: { shelf: 'boon', teach: 'Each place dresses its roadside: grass at the field, lamps in the lanes, bunting on the plaza, baize in the scullery.' },
    lush: { shelf: 'honk', teach: 'Full illustrated margin: richer roadside dressing, warmer lamplight halos, and folio brackets framing the road.' }
  },
  wildlife: {
    none: { shelf: 'bone', teach: 'Only the wonders you can step to. The sides of the road are empty.' },
    about: { shelf: 'boon', teach: 'The chapter’s creatures go about their business at the sides, a few at a time, and whoever the page names comes out.' },
    teeming: { shelf: 'honk', teach: 'All of them at once, in twos. The land was always this busy; you were watching the pie.' }
  },
  garden: {
    off: { shelf: 'bone', teach: 'The ants keep to their own streets. Berries come up the lanes as the chapter sends them.' },
    on: { shelf: 'boon', teach: 'Torch-ants run ahead and plant. Walk through pollen and pass their sprouts, and they ripen into boonberries; left alone, into baneberries.' }
  },
  dares: {
    off: { shelf: 'bone', teach: 'No dares. Each chapter is carried as it comes.' },
    on: { shelf: 'bonk', teach: 'Each chapter asks one thing of its own place, said as it begins. Kept, it is marked on the chapter and counts toward its craft.' }
  },
  drill: {
    none: { shelf: 'bone', teach: 'The road brings what the chapter brings.' },
    poise: { shelf: 'bone', teach: 'A calmer road with clowns further off: room to hold your lane and throw poised, the porter’s way.' },
    aim: { shelf: 'bonk', teach: 'More clowns, more glass and more ramps to bank off: the Genie’s exactness.' },
    footwork: { shelf: 'honk', teach: 'More low things and ditches in the way: the clerk’s quick feet.' },
    garden: { shelf: 'boon', teach: 'More pollen and the ants plant more often, even with the garden off: the torch-ants’ patience.' },
    rhythm: { shelf: 'honk', teach: 'More low things on the beat: hop so they pass under you at the top, as the jazz-geese keep time.' },
    kindness: { shelf: 'boon', teach: 'Clowns, and more clowns. Fill every pip.' }
  },
  practice: {
    counted: { shelf: 'bone', teach: 'What you practise is counted, and nothing more.' },
    grows: { shelf: 'boon', teach: 'Each craft’s third and fourth rung lends the carry a little of its teacher’s knack.' }
  },
  boardTrack: {
    line: { shelf: 'bone', teach: 'Every chapter of the book on one line across the top.' },
    ring: { shelf: 'boon', teach: 'Only this book’s thirteen, large enough to count. Books are rings of thirteen; the next ring begins where this one closes.' }
  },
  boardSill: {
    rule: { shelf: 'bone', teach: 'A new section is a dotted rule across the road, and a breath.' },
    named: { shelf: 'honk', teach: 'The rule carries the section’s name, and a new chapter lays its title across the road like a doorstep.' }
  },
  motion: {
    full: { shelf: 'honk', teach: 'Everything bobs, squashes and shakes as it was drawn to.' },
    still: { shelf: 'bone', teach: 'No bob, no shake, no pulse. Things move only as far as the game needs them to.' }
  },
  // The company: who is under the hat, and how crowded the way is.
  carrier: {
    lot: { shelf: 'honk', teach: 'The hat settles on whoever it settles on. Nobody has said who.' },
    figure: { shelf: 'bone', teach: 'The figure in plain lines starts under the hat. Fine hands; the needle turns a finer notch.' },
    porter: { shelf: 'bone', teach: 'The porter starts under the hat. Steady as a sack of flour, and as quick.' },
    clerk: { shelf: 'bonk', teach: 'A feast clerk starts under the hat. Quick, narrow, and nervous about the paperwork.' },
    genie: { shelf: 'boon', teach: 'The Genie, off-season, starts under the hat. Settles a pie the way he settles a price.' },
    clown: { shelf: 'honk', teach: 'A clown starts under the hat. Everyone is nervous. Everything lands bigger.' },
    washer: { shelf: 'bane', teach: 'The washer-up starts under the hat. Puddles wipe clean, and nobody thanks her.' },
    santa: { shelf: 'boon', teach: 'Santa starts under the hat, until the New Year. There is a parcel every chapter, and nothing knocks it loose.' }
  },
  hat: {
    moves: { shelf: 'honk', teach: 'At a new chapter the hat may move on, about one time in two.' },
    stays: { shelf: 'bone', teach: 'The hat stays where it settled, from the first chapter to the spill.' },
    turns: { shelf: 'bonk', teach: 'Every chapter, somebody new. The title floats; so does the job.' },
    ask: { shelf: 'boon', teach: 'As each room opens, two people wait with their hands out. Step into a lane and the pie is theirs to carry; walk by and the hat stays where it is.' }
  },
  pass: {
    quick: { shelf: 'bone', teach: 'The pie changes hands between one step and the next. Nobody sees it done.' },
    walked: { shelf: 'boon', teach: 'The next carrier walks up beside you, both have hold of the plate, and the hat goes across. Bring it to them level and it is a clean pass, with a slice ready.' }
  },
  clothes: CLOTHES_HANDLES,
  caught: {
    plain: { shelf: 'bone', teach: 'A catch is a catch, however it was made.' },
    ways: { shelf: 'boon', teach: 'Held, tossed, on a turn, slow or in time: a thing caught in a way gives more, and the pie it goes into flies that way. Five things, five ways. The Ledger keeps the grid.' }
  },
  laid: {
    chance: { shelf: 'bone', teach: 'What comes up the road comes by chance.' },
    arranged: { shelf: 'bonk', teach: 'What comes up the road goes together. What your bowl wants next is laid a little sooner, fruit lies just past something to hop, and a clown stands where a slice can come at it by a turn.' }
  },
  tilts: {
    gauge: { shelf: 'bone', teach: 'A small plate beside the carrier says how far the pie has gone and which way to step.' },
    berry: { shelf: 'boon', teach: 'A berry rolls in a dish under the pie. Step the way it rolls. Footprints say where to put your feet, and a word under them says what tipped it.' }
  },
  answers: {
    plain: { shelf: 'bone', teach: 'Every sound as it was written.' },
    full: { shelf: 'honk', teach: 'What you catch is a note, how you caught it is the ornament, and whoever has the pie plays it, so every recipe is a small tune. A knock sounds like what you walked into. When the pie leans, the music leans.' }
  },
  road: {
    gentle: { shelf: 'boon', teach: 'Fewer things in a row, and the way through a little wider. The book goes by at the same speed.' },
    written: { shelf: 'bone', teach: 'The road as crowded as each chapter makes it.' },
    busy: { shelf: 'bane', teach: 'More in every row, sooner. The land has opinions and shares them.' }
  },
  recipes: {
    moments: { shelf: 'bone', teach: 'A recipe comes of a moment on the road: a steep catch tempers the glaze, a warm furrow while tilting caramelises it.' },
    order: { shelf: 'boon', teach: 'A recipe is what you catch, in order: berry, berry, then a baneberry pinch sets a jam. A catch out of order keeps whatever still begins a recipe. Remember the order; the pantry keeps the bowl.' }
  },
  explains: {
    quiet: { shelf: 'bone', teach: 'The game keeps its workings to itself. You will find them out.' },
    once: { shelf: 'bone', teach: 'Each of the game’s workings is explained once, when it first matters, with a small picture of the move.' },
    along: { shelf: 'boon', teach: 'Each working is explained when it first matters, and once more later, in case the first time came mid-dodge.' }
  },
  voice: {
    plain: { shelf: 'bone', teach: 'Explanations and the carry’s summary are said plainly.' },
    wry: { shelf: 'boon', teach: 'Explanations and the carry’s summary are said with a wink. The workings are the same; the telling enjoys itself more.' }
  },
  menuSounds: {
    off: { shelf: 'bone', teach: 'Setup, the pantry and the guide open and close in silence.' },
    soft: { shelf: 'boon', teach: 'Setup, the pantry and the guide make a small sound in the chapter’s key as they open, close and choose.' }
  },
  sill: {
    quiet: { shelf: 'bone', teach: 'A chapter ends and the next begins; nothing is asked.' },
    ask: { shelf: 'boon', teach: 'At each chapter’s sill, one question of what you did in it: which came second? Three answers come down the lanes; step into the right one for crust, filling and a slice ready. A wrong one costs nothing.' }
  },
  bubbles: {
    off: { shelf: 'bone', teach: 'The road keeps its thoughts to itself.' },
    few: { shelf: 'boon', teach: 'A few bubbles over the road: what a neighbour or a beaver is thinking of, a mime miming its pane, a clown’s word once it is satisfied, and what you are holding in mind. Never more than four at once.' }
  },
  parcels: {
    off: { shelf: 'bone', teach: 'The parcel chute keeps its parcels.' },
    carry: { shelf: 'boon', teach: 'One parcel lies in the lanes each chapter. Step into its lane to take it up; carry it to the next doorstep and it is opened there. Two knocks and the string gives.' }
  },
  folios: {
    off: { shelf: 'bone', teach: 'The mimes keep to walls.' },
    press: { shelf: 'honk', teach: 'Once a chapter, where there are mimes, one is painting a folio on its pane. Go by in the next lane with a warm pie and the page sets clear.' }
  },
  tastes: {
    any: { shelf: 'bone', teach: 'A clown wants pie, any pie: how many slices is on its ticket.' },
    own: { shelf: 'boon', teach: 'A clown’s ticket says how many slices and what kind: a berry for sweet, a sprig for savoury, a fluted crust for crisp. A slice of its own kind fills half again. Bake for who is coming.' }
  },
  sideways: {
    page: { shelf: 'bone', teach: 'On its side, the lanes stay in the page beside the story, as small as the page makes them.' },
    full: { shelf: 'boon', teach: 'On its side, Play takes the whole screen for the lanes, with the world standing on the verges. ⛶ gives it back.' }
  },
  pace: {
    '0.8': { shelf: 'boon', teach: 'The book goes by more slowly, and so does everything in it. Time to look up.' },
    '1': { shelf: 'bone', teach: 'The book goes by at the pace it was written to be read.' },
    '1.2': { shelf: 'bonk', teach: 'Everything a little brisker, the music too: the pace of a day with somewhere to be.' }
  },
  knocks: {
    '0.75': { shelf: 'boon', teach: 'Bumps land soft. Everyone on the road is having a forgiving sort of day.' },
    '1': { shelf: 'bone', teach: 'A knock tips the pie as far as the thing that knocked it means to.' },
    '1.25': { shelf: 'bane', teach: 'Everything lands harder than it needs to. You know the kind of day.' }
  },
  settling: {
    '1.25': { shelf: 'boon', teach: 'The pie comes back to level quickly, and a step barely stirs it: hands that have slept.' },
    '1': { shelf: 'bone', teach: 'Rush and the tilt builds. Pause to settle or step toward the low side. Gold catches take off twice as much tilt.' },
    '0.8': { shelf: 'bane', teach: 'Moving barely settles the pie. Give it a moment between dashes.' },
    '0.4': { shelf: 'bane', teach: 'Precarious. No passive recovery on the move. Resting settles at 40% speed. Steps add 30% more tilt.' }
  },
  edge: {
    long: { shelf: 'boon', teach: 'At the edge of a spill there is a good long moment to catch it, and it is soon ready to hold again.' },
    written: { shelf: 'bone', teach: 'At the edge the pie teeters a moment, as long as the carrier’s heart allows; a step toward the lean catches it.' },
    brief: { shelf: 'bonk', teach: 'The edge holds only a moment, and takes a while to hold again.' },
    off: { shelf: 'bane', teach: 'No edge: tipped all the way, it spills, as it always used to.' }
  },
  footing: {
    looks: { shelf: 'bone', teach: 'The ground is a picture. It carries like any other road.' },
    felt: { shelf: 'bonk', teach: 'What the road is laid with is felt: each ground gives one thing and takes one. The place chooses it, unless you lay your own on the board.' }
  },
  motive: {
    carry: { shelf: 'bone', teach: 'The carry keeps score of how far the pie went.' },
    song: { shelf: 'boon', teach: 'The carry keeps score in song: every step, hop and throw is a note, eight make a phrase, and a phrase played in time adds to the music. How far still counts; it is not the point.' }
  },
  clowns: {
    few: { shelf: 'bane', teach: 'Clowns are rare. A quieter road, and fewer faces that want what you are carrying.' },
    written: { shelf: 'bone', teach: 'Clowns come as the chapter sends them, and flock when Mr. BoonWAP holds court.' },
    many: { shelf: 'honk', teach: 'A crowd of clowns. Every one of them wants pie, and says so with its whole face.' }
  }
});

/** @param {string} key @param {unknown} value @returns {Handle | null} */
export function handleOf(key, value) {
  const row = HANDLES[key];
  if (!row) return null;
  return row[String(value)] || null;
}

/**
 * Shelf weight the explicit choices add. Defaults that were never touched add nothing,
 * so an untouched board stays the even dial the shelves already had.
 * @param {Record<string, unknown>} [view]
 * @returns {Record<Shelf, number>}
 */
export function handleVector(view = {}) {
  /** @type {Record<Shelf, number>} */
  const v = { boon: 0, bane: 0, bone: 0, bonk: 0, honk: 0 };
  Object.entries(view).forEach(([key, value]) => {
    // Listening and reading preferences must not change the odds in the lanes.
    if (key.startsWith('kinetic') || ['lattice', 'viscosity', 'refraction', 'suspension', 'master', 'score', 'effects', 'signals', 'ambience', 'focus', 'narration'].includes(key)) return;
    const handle = handleOf(key, value);
    if (handle) v[handle.shelf] += 1;
  });
  return v;
}

/**
 * The genre dial, plus the handles. A missing dial weight stays 1, as the shelves
 * always read it. Each chosen handle adds a third of a notch on its shelf.
 * @param {Record<string, unknown>} [view]
 * @param {Record<string, unknown>} [genre]
 * @returns {Record<Shelf, number>}
 */
export function sceneVector(view = {}, genre = {}) {
  const handles = handleVector(view);
  const num = (/** @type {string} */ shelf) => {
    const n = Number(genre[shelf]);
    return Number.isFinite(n) && n > 0 ? n : 1;
  };
  return {
    boon: num('boon') + handles.boon * 0.35,
    bane: num('bane') + handles.bane * 0.35,
    bone: num('bone') + handles.bone * 0.35,
    bonk: num('bonk') + handles.bonk * 0.35,
    honk: num('honk') + handles.honk * 0.35
  };
}

/**
 * How a scene wants to move. 1 is the physics as written.
 * factshift’s scene words (field, parlour, hall, carnival, hush) are this shape in words.
 * @param {Record<string, unknown>} [view]
 */
export function scenePhysics(view = {}) {
  const space = String(view.songSpace || 'natural');
  const feel = String(view.feel || 'written');
  const swing = String(view.swing || 'chapter');
  const steps = String(view.steps || 'ground');
  const wap = String(view.wap || 'splat');
  return {
    air: space === 'hall' ? 1.45 : space === 'close' ? 0.62 : 1,
    settle: feel === 'jazz' ? 0.82 : steps === 'felt' ? 1.25 : 1,
    lift: swing === 'lilt' || swing === 'deep' || wap === 'cream' || wap === 'bell' ? 1.2 : 1,
    wonder: feel === 'jazz' || steps === 'tiptoe' ? 1.35 : space === 'close' ? 0.75 : 1,
    pocket: swing === 'deep' ? 1.4 : swing === 'straight' ? 0.75 : 1,
    ground: steps === 'felt' ? 1.25 : steps === 'tiptoe' ? 0.7 : 1
  };
}
