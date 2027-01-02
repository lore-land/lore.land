// @ts-check
// Each workshop discovery uses a different kind of help already in the save.
// These are glimpses of work at home, never a condition for finishing a carry.
const jobs = [
  [5, 'A joint by ear', 'Boof listens for the second knock under the garage floor.'],
  [10, 'The curved rib', 'Her roommate unwraps a rib for the rocket. Boof has already found a place for it.'],
  [15, 'The hatch', 'Boof takes a strip of leather home. Two seats will need to reach the same latch.'],
  [19, 'The low window', 'Boof brings a moonlit offcut home from the glazier. It fits at nose height.'],
  [23, 'The seal', 'Boof borrows Ida’s string. The little bit left over goes round the hatch.'],
  [26, 'The second seat', 'Her roommate has bought a second seat. Boof fits it facing the first.']
];
/** @param {{kept?:number,satisfied?:number,shared?:number,remembered?:number,crafts?:Record<string,number>}} record */
export function workshop(record) {
  const favours = [
    ['keep a wonder', record.kept], ['satisfy a clown', record.satisfied],
    ['share a slice', record.shared], ['answer a sill', record.remembered],
    ['clear a hazard in time', record.crafts?.rhythm]
  ];
  const stage = favours.filter(([, count]) => Number(count) > 0).length;
  const [chapter, title, line] = jobs[stage];
  return { stage, title, line, href: '/book/chapter/' + String(chapter).padStart(2, '0') + '/#workings',
    next: favours.filter(([, count]) => !(Number(count) > 0)).map(([task]) => task) };
}

/** @typedef {'boof'|'bread_neighbor'|'clerk'|'clown'} Partner */
/** @param {Partner} who
 * @param {{wobble:number, heart?:number, motivation?:string, carrier:{id:string},
 *   slip?:string, teeter?:unknown, heelScent?:boolean, satisfied?:number, combo?:number}} board
 * @param {{own?:boolean, asked?:boolean, knows?:boolean, heel?:boolean}} [event] */
export function meeting(who, board, event = {}) {
  const { motivation, carrier, wobble, heart = 0.5 } = board;
  const tense = board.teeter || wobble > 0.62 || heart < 0.3;
  const counting = carrier.id === 'clerk' || motivation === 'receipt' || motivation === 'frame';
  const echo = motivation === 'echo' || carrier.id === 'clown';
  if (who === 'boof') {
    if (tense) return { id: 'brace', mood: 'focused', glyph: 'heart', line: 'Boof shortens her stride to the length of yours. One paw hangs in the air until the plate comes down.' };
    if (board.heelScent) return { id: 'scent', mood: 'glad', glyph: 'loaf', line: 'Boof follows a trail of flour back to your shoes. For the walk. She knows whose bread that is.' };
    if (echo) return { id: 'encore', mood: 'glad', glyph: 'note', line: 'Boof gives you the first two steps of the tune and keeps a paw up for the third.' };
    if (board.slip === 'roof') return { id: 'dry', mood: 'glad', glyph: 'heart', line: 'Boof noses under the folded slip. In all this weather the ink has stayed dry.' };
    return { id: 'listen', mood: 'focused', glyph: 'note', line: '' };
  }
  if (who === 'clown') {
    if (event.own && event.asked) return { id: 'ticket', mood: 'glad', glyph: 'heart', line: 'The clown turns the ticket over. Right flavour, right catch. On the blank side a small drawing of your hands.' };
    if (event.own && (carrier.id === 'washer' || carrier.id === 'porter')) return { id: 'return', mood: 'glad', glyph: 'heart', line: 'The clown recognises the slice and brings the plate back clean. For once the person carrying has a free hand.' };
    if (event.own) return { id: 'taste', mood: 'glad', glyph: 'crumb', line: 'The clown saves the last crumb on the tip of a finger. It is exactly the one they hoped for.' };
    return { id: 'encore', mood: 'glad', glyph: 'note', line: 'The last clap lands in the space the first clown left for it.' };
  }
  if (who === 'clerk') {
    if (board.slip?.startsWith('bread_neighbor')) return { id: 'fold', mood: 'glad', glyph: 'loaf', line: 'The clerk folds the slip over the loaf. The only dry word left is HOME.' };
    if (counting) return { id: 'count', mood: 'focused', glyph: 'pane', line: 'Two careful counts. One slice given, one whole pie still on the plate. The clerk keeps both figures.' };
    return { id: 'stamp', mood: 'focused', glyph: 'crumb', line: '' };
  }
  if (event.heel) return { id: 'heel', mood: 'glad', glyph: 'loaf', line: '' };
  if (board.slip?.startsWith('clerk')) return { id: 'fold', mood: 'glad', glyph: 'loaf', line: 'She creases the clerk’s slip along the warm ridge of the loaf. Suddenly it has eaves.' };
  if (event.knows) return { id: 'welcome', mood: 'glad', glyph: 'heart', line: 'This time she has cut the heel before you arrive. The knife is already washed.' };
  return { id: 'trade', mood: 'glad', glyph: 'loaf', line: '' };
}
