import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spwLive } from './book/scripts/tools/vite-spw-live.mjs';

const chapterInputs = Object.fromEntries(
    readdirSync(resolve(__dirname, 'book/chapter'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^\d{2}$/.test(entry.name))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => [
            `chapter${entry.name}`,
            resolve(__dirname, `book/chapter/${entry.name}/index.html`),
        ])
);

// The game's unlock pages (build-unlocks.mjs): the index and one page per mechanic.
const unlockInputs = Object.fromEntries([
    ['unlocks', resolve(__dirname, 'pie/unlocks/index.html')],
    ...readdirSync(resolve(__dirname, 'pie/unlocks'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => [`unlock-${entry.name}`, resolve(__dirname, `pie/unlocks/${entry.name}/index.html`)]),
]);

export default defineConfig({
    // Serve from root — the site is a static MPA
    root: '.',
    publicDir: false, // no separate public dir, everything is at root

    // Dev only: a saved .spw surface is read by the workbench parser and handed to the page's readers in place.
    plugins: [spwLive()],

    server: {
        port: 3000,
        open: '/',
    },

    build: {
        // Multi-page app — each chapter is an entry point
        target: 'es2020',
        cssCodeSplit: true,
        modulePreload: {
            polyfill: false,
        },
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                civicMagic: resolve(__dirname, 'world/civic-magic.html'),
                boonberryCommons: resolve(__dirname, 'world/boonberry-commons.html'),
                scriptorium: resolve(__dirname, 'scriptorium/index.html'),
                topics: resolve(__dirname, 'topics/index.html'),
                characters: resolve(__dirname, 'characters/index.html'),
                boof: resolve(__dirname, 'characters/boof.html'),
                zine: resolve(__dirname, 'zine/index.html'),
                folios: resolve(__dirname, 'folios/index.html'),
                almanac: resolve(__dirname, 'almanac/index.html'),
                pie: resolve(__dirname, 'pie/index.html'),
                editor: resolve(__dirname, 'editor/index.html'),
                texture: resolve(__dirname, 'texture/index.html'),
                charm: resolve(__dirname, 'charm/index.html'),
                // SW precaches offline.html — it must exist in dist or install rejects
                offline: resolve(__dirname, 'book/pwa/offline.html'),
                ...chapterInputs,
                ...unlockInputs,
            },
            output: {
                // Keep heavy Spw tooling out of the critical path when possible.
                manualChunks(id) {
                    if (id.includes('spw-seed') || id.includes('spw-ast')) {
                        return 'spw-seed';
                    }
                    if (id.includes('spw-interactions') || id.includes('spw-register-bank') || id.includes('spw-selector-parser')) {
                        return 'spw-runtime';
                    }
                    if (id.includes('ebook-navigation')) {
                        return 'ebook';
                    }
                    if (id.includes('scroll-coordinator') || id.includes('reading-chrome') || id.includes('copy-climate')) {
                        return 'reading-enhance';
                    }
                    return undefined;
                },
            },
        },
        outDir: 'dist',
    },
});
