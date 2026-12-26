/**
 * brand-assets.mjs — share cards, the favicon, and app icon records from canon.
 *
 *   node book/scripts/tools/assets/brand-assets.mjs            (npm run assets:brand)
 *   node book/scripts/tools/assets/brand-assets.mjs --og       only chapter share cards
 *   node book/scripts/tools/assets/brand-assets.mjs --og --chapters=14,15   only those cards
 *   node book/scripts/tools/assets/brand-assets.mjs --icons    only favicon and PWA icon records
 *   node book/scripts/tools/assets/brand-assets.mjs --small    only the small chapter pictures (takes --chapters too)
 *
 * Chapter cards (book/images/og/chapter-NN.jpg, 1200×630): the chapter's own
 * plate (book/images/NN.png) under a leaf-dark veil, set in the cover type —
 * bud sigil, LORE . LAND, "Chapter One", title, "In which …". Bitmap icons
 * (book/pwa/icons/): committed renders of the gold bud on green, as
 * "any" (192, 512), "maskable" (512, sigil inside the safe zone) and an
 * Apple touch icon (180).
 *
 * Small pictures (book/images/rooms/small/NN.webp, 288×192): the picture inside each chapter, cut down for the
 * list of every chapter (book/timeline.html). A long picture is cut from the end it leads to.
 *
 * Authoring-time tool, not part of `npm run build`: needs ImageMagick
 * (`magick`), `rsvg-convert` and a Georgia face (macOS ships one). Outputs
 * are committed. Re-run after a title, in-which line, plate or sigil changes.
 *
 * Each card and each rebuilt icon keeps a .spw sidecar beside the file
 * (asset-sidecar.mjs): the description, and the mutations that made it.
 * `node book/scripts/tools/assets/brand-assets.mjs --sidecars` rewrites
 * those sidecars from the chapter JSON without ImageMagick.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chapterOrdinal, insetPicture, isLongPicture } from '../../modules/chapter-render.mjs';
import { CARD_MUTATIONS, ICON_MUTATIONS, mutationEdges, spwQuote } from '../../modules/asset-sidecar.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const CHAPTERS = join(ROOT, 'book/content/chapters');
const REFERENCES = join(ROOT, 'book/content/world/references.json');
const OG_DIR = join(ROOT, 'book/images/og');
const ICON_DIR = join(ROOT, 'book/pwa/icons');
const SMALL_DIR = join(ROOT, 'book/images/rooms/small');

const FIELD = '#2F483A';
const EDGE = '#1F2213';
const GOLD = '#CDAA72';
const GOLD_LIGHT = '#E6C98F';
const INK = '#F3E7CC';
const INK_SOFT = '#D8CAAC';

const FONT_DIR = '/System/Library/Fonts/Supplemental';
const SERIF = join(FONT_DIR, 'Georgia.ttf');
const SERIF_ITALIC = join(FONT_DIR, 'Georgia Italic.ttf');

/** The bud sigil from the v2 cover, as drawn in book/images/covers/bud-sigil.svg. */
const BUD_PATH = 'M15 2 C16.4 5 18.6 7.4 20.2 10.2 C20.6 11 20.8 11.8 21.4 12.3 C22.6 12.8 24.4 13.4 24.8 15.6 C25.2 19 22.4 22.8 19.2 25.4 C17.6 26.7 16.2 27.9 15 29.6 C13.8 27.9 12.4 26.7 10.8 25.4 C7.6 22.8 4.8 19 5.2 15.6 C5.6 13.4 7.4 12.8 8.6 12.3 C9.2 11.8 9.4 11 9.8 10.2 C11.4 7.4 13.6 5 15 2 Z';
const VEIN_PATH = 'M15 29.6 C14.8 26.5 14.9 23.5 15.3 20.5';

function need(bin) {
  try {
    execFileSync('which', [bin], { stdio: 'ignore' });
  } catch {
    throw new Error(`brand-assets needs \`${bin}\` on PATH.`);
  }
}

/**
 * The sigil as an SVG document. `scale` is the sigil's height as a share of
 * the canvas; `stroke` thickens it for small sizes so it survives at 32px.
 */
function sigilSvg({ size, scale, stroke = 0.9, background = true }) {
  const box = 32 / scale;
  const offsetX = (box - 30) / 2;
  const offsetY = (box - 32) / 2;
  const field = background
    ? `<defs><radialGradient id="f" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="${FIELD}"/><stop offset="1" stop-color="${EDGE}"/></radialGradient></defs><rect width="${box}" height="${box}" fill="url(#f)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${box} ${box}">${field}`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD}" stop-opacity="0.7"/><stop offset="0.55" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_LIGHT}"/></linearGradient></defs>`
    + `<g transform="translate(${offsetX} ${offsetY})">`
    + `<path d="${BUD_PATH}" fill="rgba(10,20,15,0.25)" stroke="url(#g)" stroke-width="${stroke}" stroke-linejoin="round"/>`
    + `<path d="${VEIN_PATH}" fill="none" stroke="${GOLD}" stroke-width="${stroke * 0.6}" stroke-linecap="round" opacity="0.75"/>`
    + '</g></svg>';
}

function renderSvg(svg, out, work) {
  const src = join(work, `${Math.random().toString(36).slice(2)}.svg`);
  writeFileSync(src, svg);
  execFileSync('rsvg-convert', ['-o', out, src]);
}

function magick(args) {
  execFileSync('magick', args, { stdio: ['ignore', 'ignore', 'inherit'] });
}

function buildIcons() {
  mkdirSync(ICON_DIR, { recursive: true });
  // The generated bitmap art is canonical; the SVG is the small tab mark.
  for (const { file, size } of ICONS.filter((icon) => icon.file.endsWith('.png'))) {
    const png = readFileSync(join(ICON_DIR, file));
    if (png.length < 33 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
        png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size ||
        png[24] !== 8 || png[25] !== 2) {
      throw new Error(`${file} must be an opaque ${size}×${size} RGB PNG`);
    }
  }
  writeFileSync(join(ICON_DIR, 'favicon.svg'), `${sigilSvg({ size: 32, scale: 0.78, stroke: 2.1 })}\n`);
  writeIconSidecars();
  console.log('icons: verified bitmap exports and rebuilt favicon.svg');
}

const ICONS = Object.freeze([
  { file: 'icon-192.png', id: 'icon_192', size: 192, scaleName: 'mark', says: 'A lit gold bud on deep green, 192 pixels, any purpose.' },
  { file: 'icon-512.png', id: 'icon_512', size: 512, scaleName: 'mark', says: 'The same full-bleed gold bud, 512 pixels, any purpose.' },
  { file: 'icon-maskable-512.png', id: 'icon_maskable', size: 512, scaleName: 'safe', says: 'The full-bleed gold bud inside the maskable safe zone, 512 pixels.' },
  { file: 'apple-touch-icon.png', id: 'apple_touch', size: 180, scaleName: 'touch', says: 'The bud as the Apple touch icon, 180 pixels.' },
  { file: 'favicon.svg', id: 'favicon', size: 32, scale: 0.78, stroke: 2.1, scaleName: 'small', says: 'The bud as a favicon, the stroke thickened so it survives at 32 pixels.' },
]);

function cardSays(data) {
  return `${chapterOrdinal(data.chapterNumber)}, ${data.title}: the plate covered to 1200 by 630, softened, veiled leaf-dark, and set in Georgia with the bud sigil.`;
}

function loadChapters(onlyChapters = null) {
  const refs = JSON.parse(readFileSync(REFERENCES, 'utf8'));
  return readdirSync(CHAPTERS).filter((name) => /^\d{2}\.json$/.test(name)
    && (!onlyChapters || onlyChapters.includes(Number(name.slice(0, 2))))).sort()
    .map((name) => {
      const data = JSON.parse(readFileSync(join(CHAPTERS, name), 'utf8'));
      const slug = name.slice(0, 2);
      const inWhich = data.inWhich || refs.inWhich?.[String(data.chapterNumber)] || '';
      return { data, slug, inWhich, says: cardSays(data) };
    });
}

function cardSidecar(chapter) {
  const { data, slug, inWhich, says } = chapter;
  const edges = mutationEdges(CARD_MUTATIONS).map((edge) => `    ${edge}`).join('\n');
  return `# ${says}
#>share_chapter_${slug}
!card{
  *chapter_${slug}{
    .file["chapter-${slug}.jpg"]
    .plate["book/images/${slug}.png"]
    #title[${spwQuote(data.title)}]
    #in_which[${spwQuote(inWhich)}]
    #says[${spwQuote(says)}]
    %width[1200]
    %height[630]
    %brightness[92]
    %saturation[96]
    %quality[93]
${edges}
  }
}
`;
}

function iconSidecar(icon) {
  const edges = mutationEdges([...ICON_MUTATIONS, ['scale', icon.scaleName]]).map((edge) => `    ${edge}`).join('\n');
  const geometry = icon.scale === undefined ? '' : `\n    %scale[${icon.scale}]\n    %stroke[${icon.stroke}]`;
  return `# ${icon.says}
#>${icon.id}
!icon{
  *${icon.id}{
    .file[${spwQuote(icon.file)}]
    #says[${spwQuote(icon.says)}]
    %size[${icon.size}]
${geometry}
${edges}
  }
}
`;
}

function writeCardSidecars(onlyChapters = null) {
  mkdirSync(OG_DIR, { recursive: true });
  const chapters = loadChapters(onlyChapters);
  for (const chapter of chapters) {
    writeFileSync(join(OG_DIR, `chapter-${chapter.slug}.spw`), cardSidecar(chapter));
  }
  if (!onlyChapters) {
    const lines = chapters.map((chapter) => `  *chapter_${chapter.slug}{ #title[${spwQuote(chapter.data.title)}] #says[${spwQuote(chapter.says)}] ~"book/images/og/chapter-${chapter.slug}.jpg" }`);
    writeFileSync(join(OG_DIR, 'index.spw'), `# Chapter share cards. Each card is a plate mutated into 1200 by 630, and a sidecar names the mutations.
#>share_cards
!cards{
${lines.join('\n')}
}
`);
  }
  console.log(`sidecars: ${chapters.length} share cards`);
}

function writeIconSidecars() {
  mkdirSync(ICON_DIR, { recursive: true });
  for (const icon of ICONS) writeFileSync(join(ICON_DIR, `${icon.file.replace(/\.[^.]+$/, '')}.spw`), iconSidecar(icon));
  const lines = ICONS.map((icon) => `  *${icon.id}{ #says[${spwQuote(icon.says)}] ~"book/pwa/icons/${icon.file}" }`);
  writeFileSync(join(ICON_DIR, 'index.spw'), `# App icon renders based on the bud sigil. shortcut-pie.png and shortcut-atlas.png are hand icons and keep no mutation record.
#>app_icons
!icons{
${lines.join('\n')}
}
`);
  console.log(`sidecars: ${ICONS.length} icons`);
}

function buildCards(work, onlyChapters = null) {
  if (!existsSync(SERIF) || !existsSync(SERIF_ITALIC)) {
    throw new Error(`brand-assets needs Georgia at ${FONT_DIR} for chapter cards.`);
  }
  mkdirSync(OG_DIR, { recursive: true });
  const sigil = join(work, 'card-sigil.png');
  renderSvg(sigilSvg({ size: 46, scale: 1, stroke: 1.1, background: false }), sigil, work);

  const chapters = loadChapters(onlyChapters);
  for (const { data, slug, inWhich } of chapters) {
    const plate = join(ROOT, `book/images/${slug}.png`);
    const veil = join(work, 'veil.png');
    const text = join(work, `text-${slug}.png`);
    const out = join(OG_DIR, `chapter-${slug}.jpg`);

    // A leaf-dark veil: heavy at the bottom-left where the type sits, open
    // at the top-right so the plate still reads as a painting.
    magick(['-size', '1200x630', 'gradient:rgba(14,22,17,0.05)-rgba(14,22,17,0.94)', '-rotate', '0',
      '(', '-size', '1200x630', 'gradient:rgba(14,22,17,0.55)-rgba(14,22,17,0)', '-rotate', '-90', ')',
      '-compose', 'over', '-composite', veil]);

    const args = ['-size', '1200x630', 'xc:none',
      // wordmark
      '-font', SERIF, '-fill', GOLD, '-pointsize', '17', '-kerning', '7',
      '-annotate', '+64+72', 'LORE . LAND',
      // kicker
      '-pointsize', '19', '-kerning', '6', '-fill', GOLD,
      '-annotate', '+64+410', chapterOrdinal(data.chapterNumber).toUpperCase(),
      // title
      '-font', SERIF, '-fill', INK, '-kerning', '-1', '-pointsize', data.title.length > 22 ? '58' : '66',
      '-annotate', '+62+478', data.title
    ];
    magick([...args, text]);

    const layers = [plate, '-resize', '1200x630^', '-gravity', 'center', '-extent', '1200x630',
      '-modulate', '92,96', veil, '-gravity', 'northwest', '-compose', 'over', '-composite',
      text, '-composite',
      sigil, '-geometry', '+60+326', '-composite'];
    if (inWhich) {
      const caption = join(work, `caption-${slug}.png`);
      magick(['-background', 'none', '-fill', INK_SOFT, '-font', SERIF_ITALIC, '-pointsize', '26',
        '-size', '980x', `caption:In which ${inWhich}.`, caption]);
      layers.push(caption, '-geometry', '+64+508', '-composite');
    }
    magick([...layers, '-strip', '-interlace', 'Plane', '-quality', '93', out]);
    console.log(`card: ${out.replace(`${ROOT}/`, '')}`);
  }
  writeCardSidecars(onlyChapters);
}

/** The picture inside each chapter, cut small for the list of every chapter. A chapter without one is passed over. */
function buildSmall(onlyChapters = null) {
  mkdirSync(SMALL_DIR, { recursive: true });
  for (const file of readdirSync(CHAPTERS).filter((name) => /^\d\d\.json$/.test(name)).sort()) {
    const slug = file.slice(0, 2);
    if (onlyChapters && !onlyChapters.includes(Number(slug))) continue;
    const picture = insetPicture(JSON.parse(readFileSync(join(CHAPTERS, file), 'utf8')));
    if (!picture) continue;
    const out = join(SMALL_DIR, `${slug}.webp`);
    magick([join(ROOT, picture.src), '-resize', '288x192^', '-gravity', isLongPicture(picture) ? 'east' : 'center',
      '-extent', '288x192', '-strip', '-quality', '76', out]);
    console.log(`small: ${out.replace(`${ROOT}/`, '')}`);
  }
}

const chapterArg = process.argv.find((arg) => arg.startsWith('--chapters='));
const onlyChapters = chapterArg ? chapterArg.slice('--chapters='.length).split(',').map(Number).filter(Boolean) : null;
const only = process.argv.slice(2).filter((arg) => !arg.startsWith('--chapters='));
if (only.includes('--sidecars')) {
  if (!only.includes('--icons')) writeCardSidecars(onlyChapters);
  if (!only.includes('--og')) writeIconSidecars();
} else {
  need('magick');
  need('rsvg-convert');
  const work = mkdtempSync(join(tmpdir(), 'lore-brand-'));
  try {
    if (!only.length || only.includes('--icons')) buildIcons();
    if (!only.length || only.includes('--og')) buildCards(work, onlyChapters);
    if (!only.length || only.includes('--small')) buildSmall(onlyChapters);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
