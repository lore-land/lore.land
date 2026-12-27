/**
 * pie-world.mjs — the cast of Exactly One Pie, as data.
 *
 * Scenes, the things in the lanes, who may wear the hat, what a spill is
 * blamed on, how an impact looks, and the small games a horn can start.
 * These are the rules the lanes start from. Once pie-rules.spw has been
 * read, a visit may replace the knocks, the tune and the whimsy
 * (pie-spw.mjs). Until then, these play.
 *
 * A derived file keeps a sidecar (asset-sidecar.mjs): a sound take, a share
 * card, an icon. This catalogue is not a derived file, so the game imports
 * it before the first frame.
 */
import { guestHere } from '../modules/guests.mjs';


/* `acoustic` is how a scene is heard (pie-sound.mjs roomPlan, ambiencePlan): the ground underfoot (grass or cobble),
 * its room (how long the tail is in seconds, the first reflections as [seconds, gain against the tail], and damp:
 * 0 bare stone, 1 open air and soft things), and the bed under it. A place never changes the key. */
export const SCENES = Object.freeze([
  { id: 'field', card: 'The field, frost in the furrows.', tint: 'frost', rain: false, kinds: ['stone', 'hole', 'stone', 'hole', 'pigeon', 'snail', 'ditch'], low: ['frost', 'frost', 'furrow'],
    acoustic: { ground: 'field', room: { secs: 1.9, early: [[0.052, 0.22]], damp: 0.85 }, ambience: 'wind' } },
  { id: 'gate', card: 'The parcel gate, in a storm.', tint: 'night', rain: true, kinds: ['sack', 'sack', 'pigeon', 'post'],
    acoustic: { ground: 'city', room: { secs: 0.7, early: [[0.011, 0.45], [0.023, 0.3]], damp: 0.3 }, ambience: 'rain' } },
  { id: 'lanes', card: 'The lanes, which curve for everyone.', tint: 'bronze', rain: false, kinds: ['post', 'post', 'snail', 'spool', 'pigeon', 'pane', 'hole', 'mime'],
    acoustic: { ground: 'city', room: { secs: 1.1, early: [[0.007, 0.4], [0.014, 0.33], [0.021, 0.27], [0.028, 0.21], [0.035, 0.16], [0.042, 0.12]], damp: 0.25 }, ambience: 'lane' } },
  { id: 'plaza', card: 'The plaza, where the pie holds court.', tint: 'ember', rain: false, kinds: ['clerk', 'wasps', 'post', 'spool', 'dividers', 'banner', 'pane', 'mime', 'march'], presence: 'boon',
    acoustic: { ground: 'city', room: { secs: 1.5, early: [[0.047, 0.3], [0.083, 0.24], [0.121, 0.17]], damp: 0.5 }, ambience: 'square' } },
  { id: 'court', card: 'The rented court, arriving in pieces.', tint: 'berry', rain: false, kinds: ['throne', 'bread_neighbor', 'wasps', 'post', 'banner', 'mime', 'march'], presence: 'bane',
    acoustic: { ground: 'city', room: { secs: 2.1, early: [[0.019, 0.38], [0.037, 0.3], [0.058, 0.23], [0.083, 0.17]], damp: 0.1 }, ambience: 'court' } },
  { id: 'table', card: 'The long table. A second place is set.', tint: 'gold', rain: false, kinds: ['chair', 'chair', 'clerk', 'dividers', 'wasps', 'table'],
    acoustic: { ground: 'city', room: { secs: 0.65, early: [[0.005, 0.36], [0.012, 0.27], [0.021, 0.18]], damp: 0.7 }, ambience: 'hall' } },
  { id: 'scullery', card: 'Behind the green baize curtain. Plates taller than the meal.', tint: 'steam', rain: true, kinds: ['table', 'chair', 'clerk', 'dividers', 'puddle'], low: ['puddle'],
    acoustic: { ground: 'city', room: { secs: 0.9, early: [[0.008, 0.36], [0.016, 0.28], [0.025, 0.22], [0.036, 0.16], [0.049, 0.12]], damp: 0.42 }, ambience: 'scullery' } },
  { id: 'belfry', card: 'The bell-tower loft, hushed in white wheat.', tint: 'flour', rain: false, kinds: ['sack', 'sack', 'mime', 'post', 'pigeon'], low: ['pile'],
    acoustic: { ground: 'city', room: { secs: 2.25, early: [[0.029, 0.32], [0.061, 0.25], [0.097, 0.19], [0.138, 0.14], [0.181, 0.1]], damp: 0.62 }, ambience: 'belfry' } },
  { id: 'canal', card: 'The swollen canal sill. Two springs take turns every third chime.', tint: 'brine', rain: true, kinds: ['ditch', 'puddle', 'mime', 'beaver', 'post'], low: ['puddle', 'furrow'],
    acoustic: { ground: 'field', room: { secs: 1.72, early: [[0.033, 0.28], [0.074, 0.2]], damp: 0.76 }, ambience: 'canal' } },
  { id: 'bakehouse', card: 'Under one brick vault. Oak embers and forty polite clowns.', tint: 'hearth', rain: false, kinds: ['sack', 'table', 'mime', 'dividers', 'chair'], presence: 'boon', low: ['furrow', 'pile'],
    acoustic: { ground: 'city', room: { secs: 0.52, early: [[0.004, 0.34], [0.011, 0.25], [0.019, 0.19], [0.029, 0.14]], damp: 0.58 }, ambience: 'bakehouse' } }
]);
export const WIDE = new Set(['banner', 'table', 'ditch', 'march']);

/* What a knock costs. Every hazard tilts the pie — the level is the only thing at stake, and
 * at the top it spills — and some take a little more besides. (Read by the legend, too.) */
export const KNOCKS = Object.freeze({
  post: { tilt: 0.5 },
  stone: { tilt: 0.6 },
  // Ground underfoot never moves the carrier: a fall shakes them instead (pie/sim/ground.mjs).
  hole: { tilt: 0.55, label: 'IN A HOLE' },
  mime: { tilt: 0.3, label: 'MIMED AT' },
  mimewall: { tilt: 0.45, label: 'INVISIBLE WALL' },
  march: { tilt: 0.45, label: 'MIMES AGAINST WAP' },
  // Across every lane: the one knock with no way round, so a little gentler. It tips the pie where it already leans
  // and leaves the carrier where they stood (it used to set them a row back, which read as the ditch jumping).
  ditch: { tilt: 0.5, label: 'IN THE DITCH' },
  pane: { tilt: 0.45, label: 'GLASS' },
  throne: { tilt: 0.55 },
  chair: { tilt: 0.45 },
  table: { tilt: 0.6 },
  banner: { tilt: 0.45 },
  bread_neighbor: { tilt: 0.4 },
  snail: { tilt: 0.35 },
  clerk: { tilt: 0.35, tax: true, label: 'DAMAGE' },
  dividers: { tilt: 0.3, crust: 0.15, filling: 0.15, label: 'MEASURED' },
  spool: { tilt: 0.3, shove: true, label: 'TRIPPED' },
  pigeon: { tilt: 0.25, crust: 0.3, label: 'PECKED' },
  wasps: { tilt: 0.25, filling: 0.3, label: 'STUNG' },
  banerose: { tilt: 0.4, label: 'THORNED' }   // a rose sent to the other side on a live stream (pie-live.mjs), or opened for Mr. BaneWAP in the bloom garden (Chapter Eleven, a trial)
});
export const SLIPS = new Set(['puddle', 'frost', 'sack']);
/* Low enough to jump: a hop clears them. (Berries, wonders and clowns are met in the air too.) */
export const LOW = new Set(['banerose', 'baneberry', 'stone', 'hole', 'ditch', 'snail', 'spool', 'puddle', 'frost', 'sack', 'pile', 'furrow', 'grate', 'banner', 'anthill']);
export const JUMP_DUR = 0.62;
/* The hang: the flat top of a hop. A clear there is in time. A throw from there leaves the hand high. */
export const HOP_HANG = Object.freeze([0.36, 0.64]);
export const hopCurve = (u) => {
  const t = Math.min(1, Math.max(0, u));
  const [a, b] = HOP_HANG;
  if (t <= 0 || t >= 1) return 0;
  if (t >= a && t <= b) return 1;
  if (t < a) return Math.sin((t / a) * Math.PI / 2);
  return Math.cos(((t - b) / (1 - b)) * Math.PI / 2);
};
/* The implicit z: how high each thing stands, as its own dimension of play. 0 ground (puddles, holes,
 * arrows: underfoot) · 1 low (a hop clears it) · 2 body (posts, glass, people: too tall, though a high
 * hop clears the lighter ones) · 3 air (pigeons, wasps: drawn over the carrier) · 4 high (the Egg). */
export const Z = Object.freeze({
  puddle: 0, frost: 0, hole: 0, ditch: 0, furrow: 0, grate: 0, pile: 0, arrow: 0, antgift: 0,
  sack: 1, stone: 1, snail: 1, spool: 1, banner: 1, baneberry: 1, berry: 1, boneberry: 1, beaver: 1, switch: 1, anthill: 1,
  post: 2, pane: 2, chair: 2, throne: 2, table: 2, mime: 2, mimewall: 2, march: 2, clerk: 2, bread_neighbor: 2, dividers: 2, clown: 2, vane: 2, horn: 2, wonder: 2,
  pigeon: 3, wasps: 3, egg: 4
});
/* A high hop (the third of a chain) clears the lighter of the tall things too. */
export const HIGH_CLEARS = new Set(['post', 'pane', 'chair', 'stone', 'snail', 'spool', 'banner', 'hole', 'ditch']);

/* Learnability: the book introduces the lanes as it goes. A thing first comes up the lanes in the
 * chapter where the story is ready for it (or anywhere, once the visitor has met it), and the
 * first meeting is said under the screen, with what it does. */
export const INTRO = Object.freeze({
  stone: 1, hole: 1, frost: 1, furrow: 1, pigeon: 1, snail: 1,
  ditch: 2, puddle: 2, beaver: 2,
  sack: 3, post: 3, spool: 3, pane: 3, boneberry: 3,
  throne: 4, bread_neighbor: 4, wasps: 4, banner: 4, baneberry: 4, bane: 4, arrow: 4, vane: 4, horn: 4,
  mime: 5,
  clerk: 6, dividers: 6, chair: 6, march: 6, boon: 6
});
export const MEET = Object.freeze({
  stone: ['A field stone', 'Red underfoot means it knocks the pie. Low enough to hop: Space.'],
  hole: ['A hole', 'Hop it, or step round. Falling in knocks and shakes you: for a few seconds the next knock is nearer a spill.'],
  frost: ['Frost', 'Blue underfoot means it slips: your next step slides a lane further.'],
  furrow: ['A warm furrow', 'Walk through it: something keeps it warm from underneath. A little crust, a little filling.'],
  grate: ['A warm grate', 'Walk over it: a bakehouse cellar breathes up through the iron. It goes in the bowl as something warm, as a furrow does.'],
  relief: ['Someone waiting to take the pie', 'Step into their lane and it is theirs to carry. Walk by, and the hat stays where it is.'],
  pigeon: ['A gate-pigeon', 'Knocks and pecks your crust, and takes any slice thrown past it.'],
  snail: ['A pane-snail', 'Was there first. Knocks; low enough to hop.'],
  berry: ['Boonberries', 'Walk into one to gather filling for the pie and glimpse the clear way. In a pantry room you can eat a saved berry for that room’s gift.'],
  boneberry: ['A boneberry', 'Walk into one to eat it: a savoury meal that feeds crust and filling and steadies your steps for a while.'],
  arrow: ['An arrow on the track', 'Step on it and the needle points where it points, held there a moment: every throw while it holds is Perfect.'],
  vane: ['A weathercock by the lanes', 'Walk past it and your needle swings the way it is pointing. The lanes vote, here, with iron.'],
  horn: ['A horn on a stand', 'Step into it and a game begins: an alley of arrows, a parade of clowns down the diagonal, or the long view.'],
  pile: ['A pile of flour', 'Crust underfoot, and a ramp: a slice thrown over it is lofted.'],
  clown: ['A clown', 'The pips on its ticket are how much pie it wants; a berry, sprig or crust beside them is what kind. Throw (X, or tap where), or walk into it. It will be delighted either way.'],
  wonder: ['A wonder from this chapter', 'It waits up the lanes a moment: step ahead (↑) into it to keep it.'],
  ditch: ['A ditch', 'Across every lane, with no way round, only over. Time a hop; falling in shakes you for a few seconds.'],
  puddle: ['A puddle', 'Slips: the pie tilts.'],
  beaver: ['A slow beaver', 'Touch it and the land goes at its pace for a while, and you do not; berries come up behind it.'],
  sack: ['A bag of flour', 'Crust, but it sets the story back. A slice thrown into it makes a ramp.'],
  post: ['A bronze post', 'Knocks. Curves a thrown slice toward the nearest face.'],
  spool: ['A spool', 'Knocks and trips you a lane. Hop it.'],
  pane: ['A pane of Bonk glass', 'Knocks. A slice thrown at it banks off, Perfect.'],
  banerose: ['A bane rose', 'Knocks with its thorns. Low enough to hop, or steer round.'],
  boonrose: ['A boon rose', 'Take it: it fills the pie and shows the clear way a breath ahead.'],
  dolphin: ['A dolphin', 'Steer into it and it carries the pie beside you a while: nothing holds you, and the pie keeps level.'],
  donut: ['A donut', 'Eat it in passing: it fills the pie, and slices fill more.'],
  throne: ['A rented throne', 'Knocks hard. Gilt over pine.'],
  bread_neighbor: ['A neighbor with bread', 'A neighbor caught in the new empire on her way home. She may knock the pie; share a whole slice and she offers crust from her loaf, and remembers you on every road after.'],
  wasps: ['Crown-wasps', 'Knock, sting the filling, and snatch a thrown slice.'],
  banner: ['A fallen banner', 'A whole row with one way through, and low enough to hop.'],
  baneberry: ['A baneberry', 'Let one past and it foretells a knock; step on it to keep the foretelling unsaid and save a pinch. Stir a pinch into the pie to steady it, though it draws more baneberries and trouble. A slice sweetens it into a kinder foretelling.'],
  mime: ['A mime, and its wall', 'Both knock; both box a flat slice. A lofted slice sails over.'],
  clerk: ['A feast clerk', 'Knocks with a DAMAGE slip; share a whole slice and it is SETTLED.'],
  dividers: ['Pie-dividers', 'Two night-school pupils, two lanes: knocks, and measures off a little of both.'],
  chair: ['A chair', 'Pulled out for someone else. Knocks.'],
  table: ['The long table', 'A whole row; the empty place is the only way through.'],
  march: ['Mimes Against WAP', 'Through the gap, or over. If they out-do the pie in a chapter, they hold it: harder to wonder about pie there.']
});

/* The voyage: every chapter is a leg of the carry, in the place it happens. */
export const CHAPTER_SCENE = Object.freeze({
  1: 'field', 2: 'field', 3: 'lanes', 4: 'court', 5: 'lanes', 6: 'plaza', 7: 'lanes', 8: 'field', 9: 'lanes', 10: 'lanes', 11: 'court', 12: 'field', 13: 'table',
  14: 'field', 15: 'gate', 16: 'scullery', 17: 'court', 18: 'belfry', 19: 'lanes', 20: 'canal', 21: 'lanes', 22: 'gate', 23: 'table', 24: 'court', 25: 'bakehouse', 26: 'table'
});
/* Where the Egg is likelier to be passed: the field it was found in, the theft, the door. */
export const EGG_ODDS = Object.freeze({ 1: 0.5, 11: 0.7, 13: 0.9, 14: 0.5 });
export const pad2 = (n) => String(n).padStart(2, '0');

/* Mr. BaneWAP's schemes: each announced, each with an off switch. */
export const SCHEMES = Object.freeze({
  wind: {
    says: '“Behold: a rented wind! Let us see how level your little pie stays.”',
    foiled: '“Curses. The wind was only rented anyway.”'
  },
  tax: {
    says: '“Every step shall be taxed. Every. Single. Step.”',
    foiled: '“Untaxed! Again! Do you know what a ledger costs?”'
  },
  relet: {
    says: '“These lanes are hereby re-let. Under new management. Mine.”',
    foiled: '“The lease is void? Who reads a lease?”'
  },
  march: {
    says: '“I have organised a silent protest. They agreed with me, silently. Behold: Mimes Against WAP!”',
    foiled: '“They have gone home. They did not say why. They never say anything.”'
  }
});

/* Who the hat settles on. Each carries the pie their own way. */
export const CARRIERS = Object.freeze([
  { id: 'figure', name: 'the figure in plain lines', weight: 4, step: 0.09, wobble: 0.18, hurried: 0.3, settle: 0.5, width: 24,
    knack: { id: 'fine_aim', name: 'Fine hands', says: 'The needle turns a finer notch in his hands, and every stroke noticed steadies them more.' } },
  { id: 'porter', name: 'the porter from the parcel gate', weight: 2, step: 0.13, wobble: 0.12, hurried: 0.22, settle: 0.56, width: 28, says: 'Steady as a sack of flour, and as quick.',
    knack: { id: 'long_hold', name: 'Long hold', says: 'An arrow on the track holds the needle half as long again for him.' } },
  { id: 'clerk', name: 'a feast clerk', weight: 1.5, step: 0.065, wobble: 0.2, hurried: 0.32, settle: 0.5, width: 19, says: 'Quick, precise, and nervous about the paperwork.',
    knack: { id: 'quick_feet', name: 'Quick feet', says: 'A wider moment to chain one hop into the next: the clerk is always halfway to the next thing.' } },
  { id: 'genie', name: 'the Genie, off-season', weight: 1.5, step: 0.15, wobble: 0.16, hurried: 0.26, settle: 0.7, width: 24, says: 'Glides. Settles a pie the way he settles a price.',
    knack: { id: 'true_after', name: 'True after a WAP', says: 'Each clown satisfied, the needle points true for two seconds.' } },
  { id: 'clown', name: 'a clown', weight: 1, step: 0.09, wobble: 0.22, hurried: 0.35, settle: 0.46, width: 24, says: 'A clown, carrying a pie. Everyone is nervous.',
    knack: { id: 'big_feelings', name: 'Big feelings', says: 'Everything lands bigger: a third more drama in every pop, splat and bonk.' } },
  { id: 'washer', name: 'the washer-up from behind the curtain', weight: 1.8, step: 0.11, wobble: 0.14, hurried: 0.24, settle: 0.62, width: 24, says: 'Cold spring water, dry towels, and stoneware hands.',
    knack: { id: 'steady_stack', name: 'Steady stack', says: 'Puddles wipe clean with no slip tilt, and every satisfied WAP steadies the plate twice as smoothly.' } }
]);
/* Who is under the hat only while they are visiting (modules/guests.mjs says until when). */
export const GUEST_CARRIERS = Object.freeze([
  { id: 'santa', name: 'Santa, who is here until the New Year', weight: 4, step: 0.12, wobble: 0.13, hurried: 0.2, settle: 0.58, width: 28,
    says: 'He has been left a great many pies. This is the first he has been asked to carry. He has brought his own hat; the other one hovers above it and is being very polite.',
    knack: { id: 'sack', name: 'The sack', says: 'A parcel he is carrying cannot be knocked loose, and there is one every chapter.' } }
]);
/** Everyone the hat could settle on now. */
export const carriersNow = (now = Date.now()) => [...CARRIERS, ...GUEST_CARRIERS.filter((c) => guestHere(c.id, now))];
/* A carrier's model, as a reader would weigh it: steady (settles a tilt), quick (between steps), calm
 * (wobbles less at a knock), unhurried (wobbles less when hurried). Each 0..1 across the five. */
export const carrierStats = (c) => {
  const span = (v, lo, hi) => Math.max(0.08, Math.min(1, (v - lo) / (hi - lo)));
  return [
    ['Steady', span(c.settle, 0.4, 0.72)],
    ['Quick', span(0.16 - c.step, 0, 0.1)],
    ['Calm', span(0.27 - c.wobble, 0, 0.16)],
    ['Unhurried', span(0.42 - c.hurried, 0, 0.21)]
  ];
};
export const carrierById = (id) => carriersNow().find((carrier) => carrier.id === id) || CARRIERS[0];
export function drawCarrierLot(not = null) {
  const pool = carriersNow().filter((carrier) => carrier.id !== not);
  let roll = Math.random() * pool.reduce((sum, carrier) => sum + carrier.weight, 0);
  for (const carrier of pool) {
    roll -= carrier.weight;
    if (roll <= 0) return carrier;
  }
  return pool[0];
}

/* What happened, said the way the land would say it. */
export const CAUSES = Object.freeze({
  post: 'A bronze post curves for everyone. It did not curve this time.',
  sack: 'Flour, everywhere. It does not spill a pie; it only sets the story back.',
  snail: 'A pane-snail was there first. They always are.',
  spool: 'A spool rolled in from a chapter nobody here was in.',
  pigeon: 'A gate-pigeon rose. So, briefly, did the pie.',
  dividers: 'Two night-school pupils measured the pie with brass dividers, for luck. It came out even. It never does.',
  clerk: 'A feast clerk wrote DAMAGE at the top, and under that, a line for the cause.',
  wasps: 'The crown-wasps knew sweetness before anyone.',
  banner: 'A banner in colours nobody ordered came down across the lane.',
  table: 'Straight into the long table. The second place stayed set.',
  chair: 'Somebody had pulled out a chair for someone else.',
  throne: 'A rented throne, gilt over pine, set down exactly where it was not wanted.',
  bread_neighbor: 'A neighbor carrying bread home, caught halfway through her errand by an empire nobody meant to be in.',
  wobble: 'Too much, too soon. The pie had opinions about that.',
  stone: 'A field stone, older than the furrow. It has never once moved for anyone.',
  pane: 'A pane of Bonk glass. It remembers being struck, and now it remembers this.',
  banerose: 'A bane rose, opened for somebody else, with no time to fill and every thorn it could grow.',
  mime: 'A mime, miming a wall. The wall was imaginary. The spill was not.',
  mimewall: 'An invisible wall. A mime had put it there, and had been very clear about it.',
  march: 'Mimes Against WAP, marching in silence. Nobody heard them coming; that is rather the point.',
  hole: 'A hole, freshly dug. Someone with a good nose had been looking for something warm. The pie went in first.',
  ditch: 'A ditch across every lane. It had asked, quite clearly, for a hop.',
  'wobble-clown': 'A clown cannot hold a pie that long. WAP: its own face. It counts as a spill; it was also a delight.'
});

export const WHIMSY_DEFAULTS = Object.freeze({
  clown: { pops: ['WAP!', 'SPLAT!', 'SPLORP!', 'WAPPED!', 'SPLOOSH!'], bits: 'juice', drama: 1 },
  perfect: { pops: ['PERFECT!!', 'BULLSEYE!', 'SPLENDID!'], bits: 'stars', drama: 1.4 },
  combo: { pops: ['COMBO!'], bits: 'confetti', drama: 1.2 },
  knock: { pops: ['BONK!', 'THUNK!', 'OOF!', 'CLONK!'], bits: 'crumbs', drama: 1 },
  post: { pops: ['BWONG!', 'DOINK!'], bits: 'stars', drama: 1 },
  stone: { pops: ['CLONK!', 'OOF!'], bits: 'crumbs', drama: 1 },
  hole: { pops: ['FWUMP!', 'WHOOPS!'], bits: 'flour', drama: 1 },
  ditch: { pops: ['KERFLUMP!'], bits: 'flour', drama: 1.1 },
  pane: { pops: ['TINK!', 'CRACK!'], bits: 'glass', drama: 1.1 },
  wasps: { pops: ['BZZT!', 'OW OW OW!'], bits: 'crumbs', drama: 0.9 },
  pigeon: { pops: ['PECK!', 'COO?!'], bits: 'feathers', drama: 0.9 },
  spool: { pops: ['WHOOPS!', 'TRIP!'], bits: 'confetti', drama: 0.9 },
  mime: { pops: ['…!', '(silently) OOF'], bits: 'none', drama: 0.7 },
  mimewall: { pops: ['…!'], bits: 'none', drama: 0.7 },
  march: { pops: ['…!!!'], bits: 'none', drama: 0.9 },
  clerk: { pops: ['DAMAGE!', 'STAMPED!'], bits: 'confetti', drama: 1 },
  switch: { pops: ['FOILED!', 'CLICK!'], bits: 'stars', drama: 1.3 },
  spill: { pops: ['SPLAT!!', 'EXACTLY ONE.'], bits: 'juice', drama: 1.8 },
  hop: { pops: ['HOP!', 'WHEE!'], bits: 'flour', drama: 0.7 },
  arrow: { pops: ['→ AIMED!', 'ON THE ARROW!'], bits: 'stars', drama: 0.7 },
  horn: { pops: ['TOOT!'], bits: 'confetti', drama: 1.3 }
});
export const SCENE_WHIMSY_DEFAULTS = Object.freeze({
  field: { drama: 0.9, material: 'frost' }, gate: { drama: 1, material: 'steam' }, lanes: { drama: 1.1, material: 'brass' },
  plaza: { drama: 1.3, material: 'flour' }, court: { drama: 1.2, material: 'glass' }, table: { drama: 1, material: 'oak' },
  scullery: { drama: 1, material: 'stoneware' }, belfry: { drama: 1.15, material: 'flour' },
  canal: { drama: 1, material: 'copper' }, bakehouse: { drama: 1.25, material: 'oak' }
});
export const BIT_COLORS = Object.freeze({
  juice: ['#4d9f97', '#f4b25c', '#c86d2c'], crumbs: ['#e0a95a', '#b9773a', '#f2d29a'], feathers: ['#9aa3ad', '#d8dde3'],
  glass: ['#cfeaf0', '#7fb4c0', '#ffffff'], confetti: ['#d6473e', '#f2c14e', '#4d9f97', '#7a3f9a'], stars: ['#f2c14e', '#ffe36b'], flour: ['#faf6ec', '#efe6d2']
});

export const DIMENSIONS_GAINED = Object.freeze([
  [4, 'height', 'The lanes have height now', 'Arrows on the track and weathercocks by the lanes turn your aim. Hop in a chain and the third, a high hop, clears the lighter tall things (⤒⤒).'],
  [6, 'games', 'The lanes have games now', 'A brass horn up the lanes starts one: an alley of arrows, or a parade down the diagonal.'],
  [10, 'depth', 'The lanes have depth now', 'A horn may open the long view: the road recedes to a far point, and you see what is coming sooner.']
]);
export const MINIS = Object.freeze({
  alley: { from: 4, dur: 8, title: 'Vane Alley', line: 'Arrows on every row. Step on one and the needle points true and holds; a throw while it holds is Perfect.', word: 'VANE ALLEY!' },
  parade: { from: 6, dur: 9, title: 'The Parade', line: 'Clowns come down the diagonal from one side, and the needle holds their angle. WAP them as they come.', word: 'PARADE!' },
  long_view: { from: 10, dur: 10, title: 'The Long View', line: 'The lanes recede to a far point. You see what is coming sooner; every hop clean and every WAP counts.', word: 'THE LONG VIEW' }
});
