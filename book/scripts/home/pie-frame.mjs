// @ts-check
/**
 * pie-frame.mjs — the board: a frame around the lanes, the ways a screen is held, and the whole set-up as one
 * line of Spw.
 *
 * The world of the lanes is one size for everyone: 360 by 560, five lanes, the carrier 92 from its foot. A screen
 * is any shape. So the board is a frame [ ] around the world's body { }: the world is never stretched, and no
 * screen, however tall or wide, shows a row anyone could play in sooner than another does. When the lanes fill a
 * screen of another shape, everything the frame adds is scenery, each part in its sigil's role:
 *   ?  haze over the far end of the road. The lanes go on, but nothing in it can be made out yet: things come
 *      out of it where they always did, so a tall phone sees no further than a short one. (Foresight stays a
 *      thing the game prices: a boonberry's glimpse, the long view.)
 *   .  ground under the carrier's feet. The buttons stand on it, so a thumb covers no lane anyone plays in;
 *      the last of the road, already passed, may run under their glass.
 * and, on a screen held on its side, a verge either side of the road, where the thumbs rest.
 *
 * frameFor() places the world in a screen. boardLine() and readBoardLine() write and read the set-up as
 *   ^board{ @hold[one_thumb] =frame[fill] %lanes[0.9] =tap[go] }
 * the same state ⚙ Setup keeps (never a second copy): what a player chose, and nothing they did not.
 * A line goes in a link (?board=) to carry a pair of hands to another screen.
 */

import { HOUR_MODES } from './pie/render/hour.mjs';
import { GROUNDS } from '../modules/grounds.mjs';
import { GUESTS, guestsHere } from '../modules/guests.mjs';
import { CLOTHES, CLOTHES_IDS } from './pie/sim/clothes.mjs';

/** @typedef {string | number | boolean} Choice */
/** @typedef {import('./pie/render/hour.mjs').HourMode} HourMode */
/** @typedef {[string, string, Array<[Choice, string]>, Choice]} SetupRow */
/** @typedef {{ above: number, below: number, left: number, right: number }} Bands */
/** @typedef {{ x0: number, y0: number, w: number, h: number, s: number, bands: Bands, shape: string, filled: boolean }} Frame */
/** @typedef {{ name: string, says: string, view: Record<string, Choice> }} Hold */
/** @typedef {{ sigil: string, name: string, arg: string }} Term */
/** @typedef {(text: string, options?: any) => any} Parse */
/** @typedef {{ view: Record<string, Choice>, unknown: string[], reader: string }} BoardRead */

export const WORLD = Object.freeze({ W: 360, H: 560, PLAYER_Y: 468 });
/** The frame when nothing is filled: the world exactly. @type {Readonly<Frame>} */
export const IDENTITY = Object.freeze({ x0: 0, y0: 0, w: WORLD.W, h: WORLD.H, s: 1, bands: Object.freeze({ above: 0, below: 0, left: 0, right: 0 }), shape: 'world', filled: false });

/** A screen's shape, by its width over its height. @param {number} w @param {number} h @returns {string} */
export function shapeOf(w, h) {
  const a = w / Math.max(1, h);
  return a < 0.62 ? 'tall' : a < 0.9 ? 'upright' : a < 1.2 ? 'square' : a < 1.85 ? 'broad' : 'long';
}

/**
 * Where the world goes in a screen it fills.
 *   box      the screen, in CSS px: { w, h }
 *   reserve  px each edge's overlays need: { top, bottom, left, right } (switches, buttons)
 *   share    how much of the room the lanes take, 0.6 to 1 (the rest is more ground and haze)
 *   tuck     world units of the road's foot, already passed, that may run under the bottom overlay's glass
 * Returns { x0, y0, w, h } in world units (the part of the world, and beyond it, the screen shows), s (px per
 * world unit), bands (how much haze, ground and verge, in world units), shape, and filled: true.
 * @param {{ box?: { w: number, h: number }, reserve?: { top?: number, bottom?: number, left?: number, right?: number }, share?: Choice, tuck?: number }} [opts]
 * @returns {Frame}
 */
export function frameFor({ box, reserve = {}, share = 1, tuck = 40 } = {}) {
  const { W, H } = WORLD;
  const bw = Math.max(1, Number(box?.w) || W);
  const bh = Math.max(1, Number(box?.h) || H);
  let top = Math.max(0, reserve.top || 0);
  let bottom = Math.max(0, reserve.bottom || 0);
  let left = Math.max(0, reserve.left || 0);
  let right = Math.max(0, reserve.right || 0);
  // Overlays that would leave the lanes under a third of the screen give way (they shrink with it), never the world.
  const squeezeV = Math.min(1, (bh * 0.66) / Math.max(1, top + bottom));
  const squeezeH = Math.min(1, (bw * 0.66) / Math.max(1, left + right));
  top *= squeezeV; bottom *= squeezeV; left *= squeezeH; right *= squeezeH;
  const k = Math.min(1, Math.max(0.6, Number(share) || 1));
  // The tallest the world may stand: clear of the top's overlays, and clear of the bottom's except the tucked foot.
  const sH = Math.min((bh - top) / H, (bh - top - bottom) / (H - tuck));
  const sW = (bw - left - right) / W;
  const s = Math.max(0.05, Math.min(sH, sW) * k);
  const worldW = W * s;
  const worldH = H * s;
  const worldLeft = left + (bw - left - right - worldW) / 2;
  // The world stands on the ground: its foot at the bottom overlay (less what may tuck under it); haze takes the rest.
  const worldBottom = bh - Math.max(0, bottom - tuck * s) - (k < 1 ? (bh - top - bottom - worldH) * (1 - k) * 0.5 : 0);
  const worldTop = Math.max(top, worldBottom - worldH);
  const x0 = -worldLeft / s;
  const y0 = -worldTop / s;
  const w = bw / s;
  const h = bh / s;
  return {
    x0, y0, w, h, s,
    bands: { above: -y0, below: y0 + h - H, left: -x0, right: x0 + w - W },
    shape: shapeOf(bw, bh),
    filled: true
  };
}

/** World units to screen px, and back, through a frame. @type {(frame: Frame, x: number, y: number) => { x: number, y: number }} */
export const toScreen = (frame, x, y) => ({ x: (x - frame.x0) * frame.s, y: (y - frame.y0) * frame.s });
/** @type {(frame: Frame, px: number, py: number) => { x: number, y: number }} */
export const toWorld = (frame, px, py) => ({ x: frame.x0 + px / frame.s, y: frame.y0 + py / frame.s });

/* The Hour row's words. The keys are HourMode, so a mode with no words does not type-check. The order of the
 * row is HOUR_MODES, which is also the order hourFor understands. */
/** @type {Readonly<Record<HourMode, string>>} */
const HOUR_WORDS = Object.freeze({
  place: 'By place',
  passage: 'By the passage',
  arc: 'Dawn to night',
  dawn: 'Dawn',
  noon: 'Noon',
  dusk: 'Dusk',
  night: 'Night',
  clock: 'Your clock'
});
/** @type {Array<[Choice, string]>} */
const HOUR_CHOICES = HOUR_MODES.map((mode) => [mode, HOUR_WORDS[mode]]);

const VOLUME = /** @type {Array<[Choice, string]>} */ ([[0, 'Mute'], [0.25, '25%'], [0.5, '50%'], [0.75, '75%'], [1, 'Full']]);

/* ─── ⚙ Setup: every choice, its words, and its default (one table; the game and the line both read it) ─── */
/** @type {ReadonlyArray<SetupRow>} */
export const SETUP = Object.freeze([
  ['hold', 'How you hold it', [['auto', 'Auto'], ['one_thumb', 'One thumb'], ['two_thumbs', 'Two thumbs'], ['propped', 'Propped'], ['desk', 'Desk'], ['far', 'Across room']], 'auto'],
  ['fill', 'Full screen', [['fit', 'Keep shape'], ['fill', 'Fill screen']], 'fit'],
  // A phone on its side has room for the lanes only if they take the whole screen: Play can take it for them.
  ['sideways', 'On its side', [['page', 'In the page'], ['full', 'Fills the screen on Play']], 'page'],
  ['share', 'Lane room', [[1, 'All room'], [0.9, 'Most'], [0.8, 'More ground']], 1],
  ['size', 'Cabinet', [['fit', 'Fit'], [0.86, 'Small'], [1, 'Medium'], [1.16, 'Large'], [1.32, 'Larger']], 'fit'],
  ['wide', 'Width', [['page', 'Column'], ['window', 'Full window']], 'page'],
  ['pace', 'Pace', [[0.8, 'Gentle'], [1, 'As written'], [1.2, 'Brisk']], 1],
  ['controls', 'Toolbar', [['icons', 'Icons'], ['words', 'Icons + words']], 'icons'],
  ['controlsAt', 'Toolbar sits', [['top', 'Above'], ['bottom', 'Below']], 'top'],
  ['buttons', 'Throw & hop', [['middle', 'Middle'], ['sides', 'Either side'], ['ab', 'A/B diagonal']], 'middle'],
  ['buttonsSwap', 'Button order', [[false, 'Throw · Hop'], [true, 'Hop · Throw']], false],
  ['controlsSize', 'Button size', [[0.85, 'Small'], [1, 'Medium'], [1.2, 'Large']], 1],
  ['arrows', 'Arrows', [['row', 'Row'], ['sides', 'Sides'], ['cross', 'Cross']], 'row'],
  ['controlsPlace', 'Pad place', [['under', 'Under'], ['edges', 'Edges'], ['over', 'Over']], 'under'],
  ['tap', 'Lane tap', [['throw', 'Throw'], ['go', 'Walk'], ['step', 'Step'], ['hop', 'Hop'], ['none', 'Off']], 'throw'],
  ['doubleTap', 'Double tap', [['none', 'Off'], ['hop', 'Hop'], ['throw', 'Throw'], ['go', 'Walk']], 'none'],
  ['swipeUp', 'Swipe up', [['step', 'Step'], ['hop', 'Hop']], 'step'],
  ['panels', 'Panels', [['auto', 'Auto'], ['manual', 'Manual']], 'manual'],
  ['cardPace', 'New cards', [['at-once', 'At once'], ['breath', 'After breath'], ['quiet', 'Never pause']], 'at-once'],
  ['music', 'Music', [['quiet', 'Quiet'], ['groove', 'Groove'], ['full', 'Full room'], ['songs', 'Songs'], ['kinetic', 'Kinetic Grammar']], 'quiet'],
  ['kineticSolo', 'Listen to', [['all', 'Mix'], ['lattice', 'Lattice'], ['viscosity', 'Viscosity'], ['refraction', 'Refraction'], ['suspension', 'Suspension']], 'all'],
  ['kineticFollow', 'Movement', [['play', 'Follow play'], ['freeze', 'Freeze mix']], 'play'],
  ['kineticResponse', 'Response', [[0, 'Even'], [0.5, 'Subtle'], [1, 'Full']], 1],
  ['lattice', 'Lattice', VOLUME, 1],
  ['viscosity', 'Viscosity', VOLUME, 1],
  ['refraction', 'Refraction', VOLUME, 1],
  ['suspension', 'Suspension', VOLUME, 1],
  ['kineticFoley', 'Road percussion', VOLUME, 0.5],
  ['kineticBand', 'Live ensemble', VOLUME, 0.5],
  ['playlist', 'Play', [['all', 'Cycle all'], ['furrow', 'Furrow Swing'], ['ninth', 'A Warm Place for the Ninth'], ['thursday', 'The Field Keeps Thursday']], 'all'],
  ['themes', 'Characters', [['calls', 'Short calls'], ['themes', 'Full themes']], 'calls'],
  ['glow', 'Lane glow', [['off', 'Off'], ['beat', 'Every beat'], ['bar', 'Downbeat']], 'off'],
  ['cues', 'Warnings', [['shaped', 'Shaped'], ['one', 'One chime'], ['off', 'Off']], 'one'],
  ['feel', 'Feel', [['written', 'As written'], ['jazz', 'Swung jazz']], 'written'],
  ['swing', 'Swing', [['chapter', 'Chapter'], ['straight', 'Straight'], ['lilt', 'Lilt 58%'], ['deep', 'Deep 67%']], 'chapter'],
  ['voicing', 'Voicing', [['folk', 'Folk'], ['warm', 'Parlour'], ['bright', 'Bell & brass'], ['velvet', 'Velvet']], 'folk'],
  ['motifCues', 'Motif cues', [['off', 'Open/close'], ['room', 'Room & tilt'], ['board', 'Full board']], 'room'],
  ['songSpace', 'Space', [['natural', 'By place'], ['close', 'Close dry'], ['hall', 'Hall']], 'natural'],
  ['master', 'Overall volume', VOLUME, 1],
  ['score', 'Music volume', VOLUME, 1],
  ['effects', 'Action sounds', VOLUME, 1],
  ['signals', 'Lane signals', VOLUME, 1],
  ['ambience', 'Background sounds', VOLUME, 1],
  ['focus', 'Lower other sounds for warnings', [['steady', 'Never'], ['gentle', 'A little'], ['strong', 'More']], 'gentle'],
  ['mix', 'Balance', [['balanced', 'Balanced'], ['music', 'Lead music'], ['ear', 'Lead ear']], 'balanced'],
  ['ear', 'Tone', [['open', 'Open'], ['bright', 'Bright'], ['warm', 'Warm'], ['near', 'Near'], ['hush', 'Hush']], 'open'],
  ['wap', 'The WAP', [['splat', 'Splat'], ['pillow', 'Pillow'], ['cream', 'Cream'], ['bell', 'Bell']], 'splat'],
  ['steps', 'Footsteps', [['ground', 'Ground'], ['tiptoe', 'Tiptoe'], ['felt', 'Felt'], ['wood', 'Wood']], 'ground'],
  // What answers a catch, a knock, a tilt and a hand-over (pie/audio/answers.mjs).
  ['answers', 'Answers', [['plain', 'As written'], ['full', 'What, how and who']], 'plain'],
  ['hopSound', 'Hop voice', [['adaptive', 'Softens'], ['trope', 'Spring trope'], ['felt', 'Felt brush'], ['off', 'Quiet']], 'adaptive'],
  ['panelsAt', 'Side panels', [['beside', 'Beside'], ['cabinet', 'In cabinet']], 'beside'],
  ['storyAt', 'Story rail', [['beside', 'Beside'], ['under', 'Under'], ['off', 'Hidden']], 'beside'],
  ['storyIn', 'In-lane text', [['caption', 'Caption'], ['road', 'On road'], ['both', 'Both'], ['off', 'Off']], 'auto'],
  ['storyMotion', 'Story scroll', [['passage', 'Passage'], ['smooth', 'Smooth']], 'passage'],
  ['storyLine', 'Reading line', [[0.3, 'High'], [0.5, 'Middle'], [0.66, 'Low']], 0.5],
  ['flowSize', 'Story size', [[0.88, 'Small'], [1, 'Medium'], [1.18, 'Large'], [1.36, 'Larger']], 1],
  ['narration', 'Narrator detail', [['all', 'All events'], ['key', 'Key moments'], ['pause', 'On pause']], 'all'],
  ['caption', 'Narrator box', [[true, 'Shown'], [false, 'Hidden']], true],
  ['heightsShown', '⤒ Heights', [[true, 'Shown'], [false, 'Hidden']], true],
  ['focusOnPlay', 'On Play', [[true, 'Scroll in'], [false, 'Stay put']], true],
  // How the story reads beside the lanes, and in them.
  ['flowFace', 'Typeface', [['book', 'Book serif'], ['plain', 'Plain sans'], ['spaced', 'Wide-spaced']], 'book'],
  ['flowLead', 'Line spacing', [[1.45, 'Snug'], [1.7, 'Book'], [1.95, 'Airy']], 1.7],
  ['flowMeasure', 'Column', [['narrow', 'Narrow'], ['book', 'Book'], ['wide', 'Wide']], 'book'],
  ['flowInk', 'Other passages', [['soft', 'Faded'], ['even', 'Even ink'], ['strong', 'Strong']], 'soft'],
  ['flowMark', 'Passing mark', [['band', 'Gold band'], ['rule', 'Rule only'], ['none', 'None']], 'band'],
  ['captionSize', 'Caption size', [[0.9, 'Small'], [1, 'Medium'], [1.2, 'Large'], [1.4, 'Larger']], 1],
  ['captionHold', 'Caption time', [[0.8, 'Brisk'], [1, 'As written'], [1.35, 'Lingering'], [1.8, 'Unhurried']], 1],
  // The board itself: its palette, its hour, and what the road wears as the book goes by.
  ['boardInk', 'Palette', [['cover', 'As the cover'], ['dawn', 'Dawn field'], ['vellum', 'Press vellum'], ['lantern', 'Lantern night'], ['baize', 'Scullery baize'], ['ember', 'Hearth ember'], ['frost', 'Salt frost'], ['ink', 'Plain ink']], 'cover'],
  ['boardHour', 'Hour', HOUR_CHOICES, 'place'],
  // What the road is laid with (modules/grounds.mjs), and how plainly it shows; what it is like underfoot is the day's.
  ['boardGround', 'Ground', [['drawn', 'As drawn'], ['place', 'As the place lays it'], ...Object.entries(GROUNDS).map(([id, g]) => /** @type {[string, string]} */ ([id, g.name]))], 'drawn'],
  ['groundShow', 'Ground strength', [[0.6, 'Faint'], [1, 'Clear'], [1.5, 'Bold']], 1],
  ['boardEdge', 'Roadside', [['plain', 'Plain'], ['ruled', 'Ruled'], ['dressed', 'Dressed by place'], ['lush', 'Full margin']], 'plain'],
  ['boardTrack', 'Chapter track', [['line', 'Whole book'], ['ring', 'This thirteen']], 'line'],
  ['boardSill', 'Sills', [['rule', 'A rule'], ['named', 'Named']], 'rule'],
  ['wildlife', 'Wildlife', [['none', 'Only wonders'], ['about', 'About'], ['teeming', 'Teeming']], 'none'],
  ['motion', 'Motion', [['full', 'As drawn'], ['still', 'Still']], 'full'],
  // The company on the road: who is under the hat, and how crowded the way is.
  ['carrier', 'Under the hat', [['lot', 'By lot'], ['figure', 'The figure'], ['porter', 'Porter'], ['clerk', 'Clerk'], ['genie', 'Genie'], ['clown', 'Clown'], ['washer', 'Washer-up'], ...guestsHere().map((id) => /** @type {[string, string]} */ ([id, GUESTS[id].name]))], 'lot'],
  ['hat', 'The hat', [['moves', 'May move on'], ['stays', 'Stays put'], ['turns', 'Every chapter'], ['ask', 'You choose']], 'moves'],
  // How the pie changes hands (pie/sim/handoff.mjs), and what is lent with it (pie/sim/clothes.mjs).
  ['pass', 'Handing over', [['quick', 'In a blink'], ['walked', 'Hand to hand']], 'quick'],
  ['clothes', 'Clothes', [['own', 'Their own'], ['lent', 'Lent on'], ...CLOTHES_IDS.map((id) => /** @type {[string, string]} */ ([id, `Always the ${CLOTHES[id].short.toLowerCase()}`]))], 'own'],
  ['garden', 'The garden', [['off', 'Off'], ['on', 'Ants plant']], 'off'],
  // A clown's appetite in two dimensions (pie/sim/tastes.mjs): how many slices, and with tastes, what kind.
  ['tastes', 'Clowns’ tastes', [['any', 'Any slice will do'], ['own', 'Each its own']], 'any'],
  // How a recipe is made (pie/sim/sequences.mjs): by a moment on the road, or by what is caught, in order.
  ['recipes', 'Recipes', [['moments', 'Made by moments'], ['order', 'Made in order']], 'moments'],
  // Whether how a thing is caught counts (pie/sim/ways.mjs): how a pie is made is how it flies.
  ['caught', 'Caught', [['plain', 'Just caught'], ['ways', 'How it is caught counts']], 'plain'],
  // A question at each chapter's sill, answered in the lanes, for a gift (pie/sim/sill.mjs).
  ['sill', 'At the sill', [['quiet', 'Nothing asked'], ['ask', 'A question']], 'quiet'],
  // Speech, thought and action bubbles over the road's characters and animals (pie/render/bubbles.mjs).
  ['bubbles', 'Bubbles', [['off', 'None'], ['few', 'A few']], 'off'],
  // One parcel a chapter, for the next doorstep (pie/story/parcels.mjs), and mimes at the folio press (pie/sim/folios-run.mjs).
  ['parcels', 'Parcels', [['off', 'None'], ['carry', 'One a chapter']], 'off'],
  ['folios', 'Folio presses', [['off', 'None'], ['press', 'Mimes at work']], 'off'],
  // The game explaining itself (pie/tune/guide.mjs): how often, and in what voice.
  ['explains', 'Explanations', [['quiet', 'Never'], ['once', 'Once each'], ['along', 'Along the way']], 'once'],
  ['voice', 'Its voice', [['plain', 'Plainly'], ['wry', 'With a wink']], 'plain'],
  // Setup, the pantry and the guide heard softly (pie-sound.mjs uiSound).
  ['menuSounds', 'Menus', [['off', 'Silent'], ['soft', 'Softly']], 'off'],
  // The day a carry is (pie/sim/challenge.mjs): how busy, how hard things land, how much give there is, what is counted.
  ['road', 'The road', [['gentle', 'Gentle'], ['written', 'As written'], ['busy', 'Busy']], 'written'],
  // The same things on the road, by chance or in an order that goes together (pie/sim/arrange.mjs).
  ['laid', 'Laying', [['chance', 'As it comes'], ['arranged', 'Arranged']], 'chance'],
  // Where a tilt is seen, with its cause (pie/sim/tilt.mjs, pie/render/dish.mjs).
  ['tilts', 'A tilt shows', [['gauge', 'On the gauge'], ['berry', 'A berry in a dish']], 'gauge'],
  ['clowns', 'Clowns', [['few', 'A few'], ['written', 'As written'], ['many', 'A crowd']], 'written'],
  ['knocks', 'Knocks', [[0.75, 'Soft'], [1, 'As written'], [1.25, 'Hard']], 1],
  ['settling', 'Settling', [[1.25, 'Steady'], [1, 'As written'], [0.8, 'Restless'], [0.4, 'Precarious']], 1],
  ['edge', 'The edge', [['long', 'Generous'], ['written', 'As written'], ['brief', 'Brief'], ['off', 'None']], 'written'],
  // What the road is laid with, felt (pie/sim/footing.mjs): every ground gives one thing and takes one.
  ['footing', 'Underfoot', [['looks', 'Looks only'], ['felt', 'Felt']], 'looks'],
  ['motive', 'Kept score of', [['carry', 'How far'], ['song', 'In time']], 'carry'],
  // Practice: what the road asks of you, and what it bends toward.
  ['dares', 'Dares', [['off', 'Off'], ['on', 'One a chapter']], 'off'],
  ['drill', 'Drill', [['none', 'None'], ['poise', 'Poise'], ['aim', 'Aim'], ['footwork', 'Footwork'], ['garden', 'Garden'], ['rhythm', 'Rhythm'], ['kindness', 'Kindness']], 'none'],
  ['practice', 'Practice', [['counted', 'Counted'], ['grows', 'Grows']], 'counted']
]);

/* The sheet in sections, each with its icon (icons.mjs). Every SETUP row belongs to one section. */
/** @type {ReadonlyArray<[string, string, string, string[]]>} */
export const SETUP_GROUPS = Object.freeze([
  ['screen', 'Screen', 'screen', ['fill', 'sideways', 'share', 'size', 'wide', 'panels', 'panelsAt', 'heightsShown', 'focusOnPlay']],
  ['controls', 'Buttons and arrows', 'controls', ['controls', 'controlsAt', 'arrows', 'controlsPlace', 'buttons', 'buttonsSwap', 'controlsSize']],
  ['touch', 'Taps and swipes', 'touch', ['tap', 'doubleTap', 'swipeUp']],
  ['story', 'Where the story runs', 'book', ['storyAt', 'storyIn', 'storyMotion', 'storyLine']],
  ['reading', 'How it reads', 'story', ['flowSize', 'flowFace', 'flowLead', 'flowMeasure', 'flowInk', 'flowMark', 'captionSize', 'captionHold']],
  ['cards', 'Cards and captions', 'cards', ['cardPace', 'caption', 'narration', 'explains', 'voice']],
  ['board', 'The board', 'panels', ['boardInk', 'boardHour', 'boardGround', 'groundShow', 'boardEdge', 'wildlife', 'boardTrack', 'boardSill', 'tilts', 'motion']],
  ['music', 'Music and rhythm', 'sound', ['music', 'playlist', 'kineticSolo', 'kineticFollow', 'kineticResponse', 'lattice', 'viscosity', 'refraction', 'suspension', 'kineticFoley', 'kineticBand', 'themes', 'glow', 'feel', 'swing', 'voicing', 'motifCues', 'songSpace', 'master', 'score', 'effects', 'signals', 'ambience', 'focus', 'mix', 'ear', 'cues', 'wap', 'answers', 'steps', 'hopSound', 'menuSounds']],
  ['cast', 'The company', 'hands', ['carrier', 'hat', 'pass', 'clothes', 'bubbles', 'sill', 'parcels', 'folios']],
  ['kitchen', 'Tastes and recipes', 'cards', ['tastes', 'recipes', 'caught', 'garden']],
  ['challenge', 'The day', 'day', ['pace', 'road', 'laid', 'clowns', 'knocks', 'settling', 'edge', 'footing', 'motive']],
  ['practice', 'Practice', 'play', ['dares', 'drill', 'practice']]
]);

/* Setup's chapters: the sections above and the drawn ones (layouts, tuning, tropes, trials, yours, guide), in the
 * order a hand walks them. A chapter is what a section is for; the sheet shows one chapter's sections at a time. */
/** @type {ReadonlyArray<[string, string, string, string[]]>} */
export const SETUP_CHAPTERS = Object.freeze([
  ['seat', 'Layout', 'How you sit, see the board and reach the controls', ['layouts', 'board', 'screen', 'controls', 'touch']],
  ['telling', 'Story', 'Reading, voices and the workings of the world', ['story', 'reading', 'cards', 'tropes', 'workshop']],
  ['room', 'Sound', 'How the board looks and sounds on the beat', ['music', 'listen']],
  ['company', 'Play', 'Choose the cast, their tastes and the challenge', ['cast', 'kitchen', 'challenge', 'tuning', 'trials']],
  ['ledger', 'Ledger', 'Practice, discoveries, saved choices and help', ['practice', 'kept', 'yours', 'guide']]
]);

/* ─── How a screen is held: each a set of choices made at once, drawn, and said as Spw ───
 * A hold changes only how the board meets the hands (frame, buttons, taps, sizes), never what is shown (the
 * layouts do that): the two are separate dimensions, and any hold goes with any layout. */
/** @type {Readonly<Record<string, Hold>>} */
export const HOLDS = Object.freeze({
  one_thumb: {
    name: 'One thumb', says: 'A phone held up in one hand. In full screen the lanes fill it, the buttons stand on the ground under your thumb, a tap walks there and a double tap hops.',
    view: { fill: 'fill', share: 1, controlsPlace: 'under', arrows: 'row', buttons: 'sides', tap: 'go', doubleTap: 'hop', swipeUp: 'hop', controlsSize: 1.2 }
  },
  two_thumbs: {
    name: 'Two thumbs', says: 'A phone or a small tablet on its side. The lanes fill the middle; arrows under one thumb, throw and hop under the other, on the verges.',
    view: { fill: 'fill', share: 1, controlsPlace: 'edges', arrows: 'sides', buttons: 'ab', tap: 'throw', doubleTap: 'none', swipeUp: 'step', controlsSize: 1 }
  },
  propped: {
    name: 'Propped up', says: 'A tablet on a stand, played with a finger. The lanes fill it, a cross of arrows at one edge, and a tap throws.',
    view: { fill: 'fill', share: 0.9, controlsPlace: 'edges', arrows: 'cross', buttons: 'middle', tap: 'throw', doubleTap: 'hop', controlsSize: 1.2 }
  },
  desk: {
    name: 'At a desk', says: 'Keys and a pointer. The lanes keep their shape beside the story; the buttons carry their words.',
    view: { fill: 'fit', controlsPlace: 'under', arrows: 'row', buttons: 'middle', controls: 'words', tap: 'throw', doubleTap: 'none', controlsSize: 1 }
  },
  far: {
    name: 'From across the room', says: 'A big screen seen from a sofa. Everything larger, the lanes filling it, the words on the buttons.',
    view: { fill: 'fill', share: 0.9, controls: 'words', controlsSize: 1.2, flowSize: 1.36, tap: 'throw' }
  }
});

/**
 * The hold a screen suggests, before anyone chooses: a touch screen held up, on its side, or a big one; or a desk.
 * @param {{ coarse?: boolean, vw?: number, vh?: number }} [screen]
 * @returns {string}
 */
export function suggestHold({ coarse = false, vw = 1280, vh = 800 } = {}) {
  if (!coarse) return vw >= 1600 && vh >= 900 ? 'far' : 'desk';
  const small = Math.min(vw, vh) < 600;
  if (vw > vh * 1.15) return small ? 'two_thumbs' : 'propped';
  return small ? 'one_thumb' : 'propped';
}

/** A hold drawn small: the screen's outline, the lanes in it, the ground or verges, and where the thumbs go. @param {string} id @returns {string} */
export function holdMini(id) {
  const across = id === 'two_thumbs' || id === 'propped' || id === 'far';
  const [w, h] = across ? [100, 56] : [40, 56];
  const ox = across ? 0 : 30;
  const lanes = across ? (id === 'propped' ? [36, 4, 30, 47] : [34, 4, 32, 48]) : [ox + 4, 12, 32, 30];
  const ground = across ? '' : `<rect class="pie-mini-ground" x="${ox + 2}" y="43" width="36" height="11" rx="1.2"/>`;
  const haze = across ? '' : `<rect class="pie-mini-haze" x="${ox + 4}" y="3" width="32" height="9" rx="1.2"/>`;
  /** @type {Record<string, string>} */
  const THUMBS = {
    one_thumb: `<circle class="pie-mini-thumb" cx="${ox + 29}" cy="48" r="5"/>`,
    two_thumbs: '<circle class="pie-mini-thumb" cx="14" cy="40" r="6"/><circle class="pie-mini-thumb" cx="86" cy="40" r="6"/>',
    propped: '<circle class="pie-mini-thumb" cx="16" cy="40" r="5"/>',
    desk: '',
    far: '<rect class="pie-mini-thumb" x="44" y="50" width="12" height="4" rx="2"/>'
  };
  const thumbs = THUMBS[id] || '';
  const window = id === 'desk'
    ? `<rect class="pie-mini-window" x="0.5" y="0.5" width="99" height="55" rx="2.5"/><rect class="pie-mini-words" x="6" y="8" width="22" height="40" rx="1.2"/><rect class="pie-mini-lanes" x="34" y="4" width="32" height="48" rx="1.2"/><rect class="pie-mini-tools" x="72" y="44" width="22" height="6" rx="1.2"/>`
    : `<rect class="pie-mini-window" x="${ox + 0.5}" y="0.5" width="${w - 1}" height="${h - 1}" rx="${across ? 2.5 : 4}"/>${haze}<rect class="pie-mini-lanes" x="${lanes[0]}" y="${lanes[1]}" width="${lanes[2]}" height="${lanes[3]}" rx="1.2"/>${ground}`;
  return `<svg viewBox="0 0 100 56" aria-hidden="true" class="pie-mini">${window}${thumbs}</svg>`;
}

/* ─── The line: ^board{ … } ───────────────────────────────────────────────
 * Each choice is one term, in its sigil's role: @ whose hands (hold, hand), % an amount (sizes, pace, the
 * lanes' share), = a value the board is tuned to (everything else). A key's name is its Setup key in
 * snake_case, except two said as what they are: fill is =frame, share is %lanes. */
/** @type {SetupRow} */
const HAND_ROW = ['hand', 'Hand', [['right', 'Right'], ['left', 'Left']], 'right'];
/** @type {ReadonlyArray<SetupRow>} */
const ROWS = Object.freeze([...SETUP, HAND_ROW]);
const PERSPECTIVE = new Set(['hold', 'hand']);
/** @type {Readonly<Record<string, string>>} */
const ALIAS = Object.freeze({ fill: 'frame', share: 'lanes' });
/** @type {Readonly<Record<string, string>>} */
const UNALIAS = Object.freeze(Object.fromEntries(Object.entries(ALIAS).map(([k, v]) => [v, k])));
/** @param {string} key @returns {string} */
export const termName = (key) => ALIAS[key] || key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
/** @param {string} name @returns {string} */
const keyOf = (name) => UNALIAS[name] || name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
/** @param {unknown} value @returns {string} */
const word = (value) => String(value).replace(/-/g, '_');
/** @param {string} key @param {Choice} value @returns {string} */
const sigilOf = (key, value) => (PERSPECTIVE.has(key) ? '@' : typeof value === 'number' ? '%' : '=');

/**
 * The line for a set of choices. chosen(key) gives what the player chose for that key, or undefined if they
 * never did; only chosen keys whose value is one of the row's own are written, in the table's order.
 * @param {(key: string) => Choice | undefined | null} chosen
 * @returns {string}
 */
export function boardLine(chosen) {
  /** @type {string[]} */
  const terms = [];
  ROWS.forEach(([key, , options]) => {
    const value = chosen(key);
    if (value === undefined || value === null) return;
    const option = options.find(([v]) => String(v) === String(value));
    if (!option) return;
    terms.push(`${sigilOf(key, option[0])}${termName(key)}[${word(option[0])}]`);
  });
  return `^board{ ${terms.join(' ')}${terms.length ? ' ' : ''}}`;
}

/** The terms of a line, read by hand: [{ sigil, name, arg }]. @param {unknown} src @returns {Term[] | null} */
function smallRead(src) {
  const body = /\^board\s*\{([\s\S]*)\}/.exec(String(src || ''));
  if (!body) return null;
  return [...body[1].matchAll(/([@=%])([a-z_]+)\[\s*([^\]\s]*)\s*\]/g)].map((m) => ({ sigil: m[1], name: m[2], arg: m[3] }));
}

/**
 * The terms of a line, read by the real parser (spw-seed): [{ sigil, name, arg }], or null if it did not read whole.
 * The parser's tree is walked loosely (any): its shapes are the workbench's, and pie-spw.mjs keeps the list of quirks.
 * @param {unknown} src @param {Parse} parse @returns {Term[] | null}
 */
function treeRead(src, parse) {
  let result;
  try { result = parse(String(src || ''), { lexProfile: 'prose' }); } catch { return null; }
  if (!result?.completeness?.complete || result.completeness.proseFallback) return null;
  const ast = result.ast || result.document || result;
  /** @type {any[]} */
  const top = (ast?.expression?.expressions || ast?.expressions || []).flatMap((/** @type {any} */ e) => e.terms || []);
  const board = top.find((t) => t.type === 'Operation' && t.operator?.value === '^' && t.operatorLabel?.value === 'board');
  if (!board) return null;
  /** @param {any} frame @returns {string} */
  const argOf = (frame) => {
    const v = frame?.content?.[0]?.value ?? frame?.content?.[0];
    const lit = v?.type === 'Literal' ? v.token?.value : v?.type === 'Expression' ? (v.terms || []).find((/** @type {any} */ t) => t.type === 'Identifier')?.token?.value ?? v.modifiers?.modifiers?.[0]?.value : v?.token?.value;
    return lit == null ? '' : String(lit);
  };
  /** @type {Term[]} */
  const terms = [];
  (board.body?.sequence?.expressions || []).forEach((/** @type {any} */ expr) => (expr.terms || []).forEach((/** @type {any} */ term) => {
    if (term.type === 'Operation') terms.push({ sigil: term.operator?.value, name: term.operatorLabel?.value || '', arg: argOf(term.frame) });
    // @word[…] reads as a Reference: the sigil is not kept on the node, and the frame hangs on the Expression.
    else if (term.type === 'Reference') terms.push({ sigil: '@', name: term.raw || term.path?.map((/** @type {any} */ p) => p.value).join('.') || '', arg: argOf(expr.frame || term.frame) });
  }));
  return terms;
}

/**
 * Read a line back into choices: { view, unknown, reader }. view holds only keys the line names with a value
 * the row has; unknown says, in words, every term that was not a choice (so nothing is dropped silently).
 * With parse (the real parser) the line must read whole; without it, or if it does not, the small reader reads it.
 * @param {unknown} src
 * @param {{ parse?: Parse | null }} [opts]
 * @returns {BoardRead}
 */
export function readBoardLine(src, { parse = null } = {}) {
  const fromTree = parse ? treeRead(src, parse) : null;
  const terms = fromTree || smallRead(src);
  const reader = fromTree ? 'spw-seed' : 'small';
  if (!terms) return { view: {}, unknown: ['no ^board{ … } in it'], reader };
  /** @type {Record<string, Choice>} */
  const view = {};
  /** @type {string[]} */
  const unknown = parse && !fromTree ? ['it did not read whole as Spw, so it was read by hand, term by term'] : [];
  terms.forEach(({ sigil, name, arg }) => {
    const key = keyOf(name.replace(/^@/, ''));
    const row = ROWS.find(([k]) => k === key);
    if (!row) { unknown.push(`${sigil}${name}: not a choice the board has`); return; }
    const option = row[2].find(([v]) => word(v) === word(arg));
    if (!option) { unknown.push(`${sigil}${name}[${arg}]: not one of its values`); return; }
    if (sigil !== sigilOf(key, option[0])) unknown.push(`${sigil}${name}: read, though it is written ${sigilOf(key, option[0])}${name}`);
    view[key] = option[0];
  });
  return { view, unknown, reader };
}

/** Every value a row may hold, by key (for a reader that keeps a record: nothing outside these is kept). */
/** @type {Readonly<Record<string, Choice[]>>} */
export const ALLOWED = Object.freeze(Object.fromEntries(ROWS.map(([key, , options]) => [key, options.map(([v]) => v)])));
