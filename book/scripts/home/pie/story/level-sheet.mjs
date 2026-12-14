// @ts-check
/** The authored chapter levels. The road, conductor and ecology tools read the same data. */

export const LEVELS_URL = '/.spw/runtime/pie-levels.spw?v=2026_12_04.I';
export const BEATS = Object.freeze({ bloom: 11, thursday: 14 });
/** Maneuver verb sigils for a chapter's authored hard way (`~way[...]`): left, right, hop, throw, climb, rest. */
export const WAY_VERBS = Object.freeze(['<', '>', '^', '*', '~', '.']);

/** @typedef {(sigil: string, label: string) => string | string[] | null} ReadField */

/**
 * Find the direct braced entries of this sheet or of one of its sections. Quotes and comments
 * can contain braces. The full Workbench parser checks the grammar separately in book:check.
 * @param {string} source
 */
function* blocksOf(source) {
  let depth = 0;
  let opening = 0;
  let previous = 0;
  for (const match of source.matchAll(/#[ \t][^\r\n]*|"(?:\\[^\r\n]|[^"\\\r\n])*"|[{}]/g)) {
    const [token] = match;
    if (token === '{') {
      if (depth === 0) opening = match.index;
      depth += 1;
    } else if (token === '}' && depth > 0) {
      depth -= 1;
      if (depth !== 0) continue;
      const start = Math.max(previous, source.lastIndexOf('\n', opening) + 1);
      yield { head: source.slice(start, opening).trim(), body: source.slice(opening + 1, match.index) };
      previous = match.index + 1;
    }
  }
}

/** @param {string} body @returns {ReadField} */
const readFrames = (body) => (sigil, label) => {
  const match = body.match(new RegExp(`\\${sigil}${label}\\[("([^"]*)"|[^\\]]*)\\]`));
  return match ? match[2] ?? match[1].trim() : null;
};

/** @param {string | string[] | null} raw */
const words = (raw) => raw == null ? null : (Array.isArray(raw) ? raw.join(' ') : raw).split(/[\s,]+/).filter(Boolean);

/** @param {string | string[] | null} raw */
const first = (raw) => Array.isArray(raw) ? raw[0] ?? null : raw;

/** Unquoted, unpadded chapter key. Keep padded numbers in file paths and existing anchors. @param {string} raw */
export function chapterIndex(raw) {
  const chapter = Number(raw);
  return /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(chapter) ? chapter : null;
}

/** Old level sheets used a name such as ch01. @param {string} label */
export function legacyChapterIndex(label) {
  const digits = /^ch(\d+)$/i.exec(label)?.[1];
  return digits === undefined ? null : chapterIndex(String(Number(digits)));
}

/** The cast is written by the pies' full names. The simulation knows them as boon and bane. @param {string} name */
export const castId = (name) => name === 'banewap' ? 'bane' : name === 'boonwap' ? 'boon' : name;

/** Both readers normalize the level through the same gameplay fields. @param {ReadField} get */
export function levelFromFields(get) {
  return {
    tempo: Number(first(get('%', 'tempo'))) || null,
    root: Number(first(get('%', 'root'))) || null,
    swing: Number(first(get('%', 'swing'))) || null,
    motif: (words(get('~', 'motif')) || []).map(Number).filter(Number.isFinite),
    development: words(get('=', 'develop')),
    theme: first(get('@', 'theme')),
    rhythm: first(get('*', 'rhythm')),
    room: first(get('.', 'room')),
    way: words(get('~', 'way')),
    leg: legTerms(get)
  };
}

/** A term left out keeps the game's own rule. @param {ReadField} get */
export function legTerms(get) {
  const pace = words(get('~', 'pace'));
  const egg = words(get('%', 'egg'));
  return {
    meets: words(get('&', 'meets')),
    kinds: words(get('&', 'kinds')),
    cast: words(get('@', 'cast'))?.map(castId) ?? null,
    schemes: words(get('!', 'schemes')),
    pace: pace ? pace.map(Number).filter(Number.isFinite) : null,
    egg: egg?.length && Number.isFinite(Number(egg[0])) ? Number(egg[0]) : null,
    beat: words(get('^', 'beat'))?.[0] ?? null
  };
}

/** @param {Record<number, ReturnType<typeof levelFromFields>>} [levels] */
export function meetsOf(levels = {}) {
  /** @type {Record<string, number>} */
  const firstChapter = Object.create(null);
  for (const chapter of Object.keys(levels).map(Number).sort((a, b) => a - b)) {
    for (const kind of levels[chapter]?.leg?.meets || []) firstChapter[kind] ??= chapter;
  }
  return firstChapter;
}

/** @param {number} value */
const unit = (value) => Math.min(1, Math.max(0, value));

/** How taut a leg is at a point through it (0..1). @param {number[] | null} pace @param {number} p */
export function paceAt(pace = [], p = 0) {
  const x = unit(Number(p) || 0);
  if (!pace?.length) return x;
  if (pace.length === 1) return unit(pace[0] / 9);
  const at = x * (pace.length - 1);
  const i = Math.min(pace.length - 2, Math.floor(at));
  return unit((pace[i] + (pace[i + 1] - pace[i]) * (at - i)) / 9);
}

/** @param {string} body @param {string} id */
function readRhythm(body, id) {
  const field = readFrames(body);
  const steps = first(field('.', 'steps')) || '';
  if (!/^[Xx.]{16}$/.test(steps)) return null;
  const ref = body.match(/~"([^"]+)"/);
  return {
    id,
    steps,
    hits: [...steps].flatMap((step, i) => step === '.' ? [] : [i]),
    strong: [...steps].flatMap((step, i) => step === 'X' ? [i] : []),
    voice: first(field('!', 'voice')) || 'tock',
    chapter: Number(first(field('&', 'chapter'))) || null,
    name: first(field('#', 'name')) || id,
    says: first(field('#', 'says')) || '',
    ref: ref?.[1] ?? null
  };
}

/** Read the level sheet without waiting for the Workbench bundle. @param {unknown} text */
export function readLevels(text = '') {
  /** @type {Record<number, ReturnType<typeof levelFromFields>>} */
  const levels = {};
  /** @type {Record<string, NonNullable<ReturnType<typeof readRhythm>>>} */
  const rhythms = Object.create(null);
  /** @type {string[]} */
  const problems = [];
  const sections = typeof text === 'string' ? [...blocksOf(text)] : [];
  const levelSections = sections.filter(({ head }) => head === '!levels');
  if (levelSections.length > 1) problems.push('The sheet has more than one !levels block.');

  for (const { head, body } of blocksOf(levelSections[0]?.body ?? '')) {
    const index = /^\^chapter[ \t]*\[([^\]]*)\]$/.exec(head)?.[1];
    const legacy = head.startsWith('*') ? head.slice(1) : '';
    const chapter = index === undefined ? legacyChapterIndex(legacy) : chapterIndex(index.trim());
    if (chapter == null) {
      problems.push(`${head} needs one unquoted chapter number, as in ^chapter[16].`);
    } else if (Object.hasOwn(levels, chapter)) {
      problems.push(`Chapter ${chapter} has more than one level.`);
    } else {
      levels[chapter] = levelFromFields(readFrames(body));
    }
  }
  for (const { head, body } of blocksOf(sections.find((section) => section.head === '!rhythms')?.body ?? '')) {
    const id = /^\*([a-z0-9_]+)$/i.exec(head)?.[1];
    if (!id) continue;
    const rhythm = readRhythm(body, id);
    if (rhythm) rhythms[id] = rhythm;
  }

  /** @type {Record<string, Record<string, string>>} */
  const raincheck = Object.create(null);
  const scenes = sections.filter(section => section.head === '!raincheck');
  if (scenes.length > 1) problems.push('Duplicate !raincheck.');
  if (scenes.length) {
    for (const { head, body } of blocksOf(scenes[0].body)) {
      const who = head.slice(1);
      if (!['*clerk', '*bread_neighbor'].includes(head) || raincheck[who]) {
        problems.push(`Unexpected or repeated rain check part ${head}.`);
        continue;
      }
      const field = readFrames(body);
      raincheck[who] = {};
      for (const stage of ['offer', 'again', 'answer']) {
        const line = first(field('#', stage))?.trim();
        if (line) raincheck[who][stage] = line;
        else problems.push(`${who} needs a rain check #${stage}.`);
      }
    }
    if (!raincheck.clerk || !raincheck.bread_neighbor) problems.push('A rain check needs both speakers.');
  }
  return { levels, rhythms, problems, raincheck };
}

export async function loadLevels() {
  const text = await fetch(LEVELS_URL).then((response) => response.ok ? response.text() : '').catch(() => '');
  return { text, ...readLevels(text) };
}
