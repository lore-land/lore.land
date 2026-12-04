// @ts-check
/** Read authored room walks from the workbench AST and resolve them against the book. */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readRoom } from '../../book/scripts/modules/room-signature.mjs';
import { bodyExpressions, nodeText, opInfo, parseProseSpw, topExpressions } from '../../book/scripts/modules/spw-ast.mjs';
import * as bundledSeed from '../../book/scripts/vendor/spw-seed.mjs';

const SURFACE = new URL('../surfaces/prepositional-walks.spw', import.meta.url);
const NAME = /^[a-z][a-z0-9_]*$/;
const CHAPTER_REF = /^\.\.\/chapters\/(\d{2})\.spw#(chapter_\d{2})$/;

/** @typedef {NonNullable<ReturnType<typeof readRoom>>} Room */
/** @typedef {{ role: string, chapter: string, title: string, signature: string, room: Room, href: string }} Stop */
/** @typedef {{ id: string, companions: string[], stops: Stop[] }} Walk */
/** @typedef {{ title: string, sections: { room?: {spw?: string} }[] }} Chapter */

function chapterAt(/** @type {string} */ number) {
  const mirror = readFileSync(new URL(`../chapters/${number}.spw`, import.meta.url), 'utf8');
  const chapter = /** @type {Chapter} */ (JSON.parse(readFileSync(
    new URL(`../../book/content/chapters/${number}.json`, import.meta.url), 'utf8'
  )));
  return { mirror, chapter };
}

/** @param {import('../../book/scripts/modules/spw-ast.mjs').SpwNode} node */
function hasIdentifierFrame(node) {
  const cells = node.frame?.content;
  const value = cells?.[0]?.value;
  return cells?.length === 1 && value?.type === 'Expression'
    && value.terms?.length === 1 && value.terms[0].type === 'Identifier'
    && !value.modifiers && !value.frame && !value.scope && !value.body && !value.capsule;
}

/**
 * The parser establishes the form. The book establishes the addresses.
 * @param {unknown} ast
 * @param {{ chapterAt?: typeof chapterAt }} [options]
 */
export function readPrepositionalWalks(ast, options = {}) {
  const openChapter = options.chapterAt ?? chapterAt;
  /** @type {Walk[]} */
  const walks = [];
  /** @type {string[]} */
  const problems = [];
  const seen = new Set();
  /** @type {Map<string, ReturnType<typeof chapterAt>>} */
  const chapters = new Map();
  const tree = ast && typeof ast === 'object' ? /** @type {Record<string, any>} */ (ast) : null;
  for (const term of topExpressions(tree).flatMap((expression) => expression.terms || [])) {
    const walk = opInfo(term);
    if (walk?.label !== 'walk') continue;
    const [id] = walk.frame;
    if (walk.sigil !== '^' || !hasIdentifierFrame(term) || !NAME.test(id ?? '') || seen.has(id)) {
      problems.push(`walk needs one unique identifier: ${walk.frame.join(', ')}`);
      continue;
    }
    seen.add(id);
    const [first, ...rows] = walk.bodyExpressions;
    const withTerm = first?.terms?.[0];
    const withOp = opInfo(withTerm);
    const companions = withOp?.frame || [];
    if (first?.terms?.length !== 1 || withOp?.sigil !== '&' || withOp.label !== 'with'
      || !companions.length || companions.some((name) => !NAME.test(name))
      || new Set(companions).size !== companions.length
      || !withTerm.frame?.content?.every((/** @type {any} */ item) => item.value?.type === 'Reference')
      || withTerm.body || withTerm.scope || withTerm.capsule) {
      problems.push(`${id}: start with &with[@companion]`);
      continue;
    }
    if (rows.length < 2) {
      problems.push(`${id}: a walk needs a from and a to stop`);
      continue;
    }
    /** @type {Stop[]} */
    const stops = [];
    rows.forEach((expression, i) => {
      const role = i === 0 ? 'from' : i === rows.length - 1 ? 'to' : 'through';
      const stepTerm = expression.terms?.[0];
      const step = opInfo(stepTerm);
      const roomLabel = step?.frame[0] ?? '';
      const [target] = step?.bodyExpressions ?? [];
      const reference = target?.terms?.[0];
      const href = nodeText(reference);
      const match = CHAPTER_REF.exec(href);
      if (expression.terms?.length !== 1 || step?.sigil !== '~' || step.label !== role
        || !hasIdentifierFrame(stepTerm) || !NAME.test(roomLabel) || step.bodyExpressions.length !== 1
        || target?.terms?.length !== 1 || reference?.type !== 'PathRef' || !match) {
        problems.push(`${id}: stop ${i + 1} needs ~${role}[room]{ ~"../chapters/NN.spw#chapter_NN" }`);
        return;
      }
      const [, number, anchor] = match;
      try {
        const source = chapters.get(number) ?? openChapter(number);
        chapters.set(number, source);
        const { mirror, chapter } = source;
        if (!mirror.split(/\r?\n/).includes(`#>${anchor}`)) {
          problems.push(`${id}: ${href} does not name an anchor in the chapter mirror`);
          return;
        }
        const rooms = chapter.sections.flatMap((section) => {
          const signature = section.room?.spw || '';
          const room = readRoom(signature);
          return room?.label === roomLabel ? [{ signature, room }] : [];
        });
        if (rooms.length !== 1) {
          problems.push(`${id}: chapter ${number} has ${rooms.length} rooms named ${roomLabel}`);
          return;
        }
        stops.push({ role, chapter: number, title: chapter.title, ...rooms[0], href: `/book/chapter/${number}/#room:${roomLabel}` });
      } catch (error) {
        problems.push(`${id}: could not read chapter ${number}: ${error instanceof Error ? error.message : error}`);
      }
    });
    if (stops.length === rows.length) walks.push({ id, companions, stops });
  }
  if (!seen.size) problems.push('prepositional walks: no ^walk declarations');
  return { walks, problems };
}

function main(/** @type {string[]} */ args) {
  const parsed = parseProseSpw(readFileSync(SURFACE, 'utf8'), bundledSeed.parse);
  if (!parsed.whole) throw new Error('The prepositional walk surface does not parse whole.');
  const { walks, problems } = readPrepositionalWalks(parsed.ast);
  if (problems.length) throw new Error(problems.join('\n'));
  const [id] = args;
  if (!id) {
    for (const walk of walks) console.log(`${walk.id} (${walk.stops.length} stops)`);
    return;
  }
  const walk = walks.find((entry) => entry.id === id);
  if (!walk) throw new Error(`Unknown walk: ${id}. Run npm run spw:walk to list them.`);
  if (args.includes('--json')) {
    console.log(JSON.stringify(walk, null, 2));
    return;
  }
  console.log(`With ${walk.companions.map((name) => name.replaceAll('_', ' ')).join(' and ')}`);
  for (const stop of walk.stops) {
    const reading = bundledSeed.spokenLine(stop.signature).text;
    console.log(`${stop.role} ${stop.room.place} · Chapter ${stop.chapter}, ${stop.title}\n  ${stop.href}\n  Spw: ${reading}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
