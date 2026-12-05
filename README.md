# lore.land

A **worldbuilding monument**: seeded chapters, inspectable craft, and a serial that can be returned to.

The public face demonstrates capability—developing and seeding a durable world—rather than announcing a product category. Interactive fiction stays elsewhere later ([dregg.net](https://dregg.net)).

**Threshold:** [Enter Chapter One](/book/chapter/01/).

The homepage is a static, minimalist entrance. Progressive enhancement may offer a continue path from the last-read chamber; the full canon remains usable without JavaScript.

### Dual register (story first)

The monument is entertainment. Under the fantasy names sit **civic offices**—the Commons Scale, kitchens, council, archive—that encode real values and process pressure (audit, delivery, governance, memory). A folded “second reading” on [Civic magic](/world/civic-magic.html) makes the craft analogy available without making the site about business owners.

The [Scriptorium](/scriptorium/) is the reader's desk: pick up where you left off, keep the book offline, see what changed, search every chapter and write to the scribes, each a Spw spell learned by tapping. Its **patron seals** section ("Marks stay marked") says how anything paid for would show (honest sponsorship / paid thresholds). A quiet atelier door at the foot of the home page's list leads to worlds raised elsewhere.

### Discovery & identity sediment

[Topics](/topics/) are portable handles—promise, voice, audience, memory, polarity, motif, cadence, provenance, **reward**, wonder, experience, **guide**—that resemble stages of public-identity development while staying in fantasy dress. Chambers can declare `topics` and `relatedRoutes` in JSON; the chapter runtime renders chips and a continue rail for internal linking.

### Boof · dog guide

[Boof](/characters/boof.html) is a **dog** (based on Spwashi’s dog; blueberries → boonberries). Her motives stay animal-clear: scent, fruit, pack, chase with consequence. Through her the world models **where motivation and reward flow**—immediate fruit, delayed light, status treats, pack warmth—and how **pack ages** (old nose / working middle / new chase) disagree without collapsing into a single management slogan.

## Monument architecture

Lore.Land separates authored chapter content from the shared reading shell:

| Path | Role |
|------|------|
| `book/content/chapters/*.json` | Portable narrative source of truth |
| `book/templates/chapter.html` | Shared shell: metadata, nav, a11y, assets |
| `book/scripts/home/data.mjs` | Chamber index (titles + loglines) |
| `index.html` + `book/styles/home/hub.css` | Monument entrance |
| `npm run chapters:build` | Validates every chapter's contract (`01`…`NN`, at least 13) and regenerates the chapter pages |
| `npm run build` | Chapters, Spw export and canon first, then the Vite multi-page package |

Edit chapter JSON rather than hand-editing generated `book/chapter/*/index.html` files.

### Chapter JSON contract

| Field | Role |
|-------|------|
| `chapterNumber` | Required; must match the file name |
| `title`, `logline`, `epigraph` | Reading frame before prose |
| `inWhich` | Optional "in which" line under the title (also set on the share card) |
| `description` | SEO / share text |
| `pillars` | Seed materials, named in the byline: `worldbuilding` · `wish-physics` · `wonder` · `intrigue` · `code-craft` |
| `mood`, `period` | Optional stylesheet hooks |
| `topics`, `relatedRoutes` | Discovery chips + continue rail |
| `lexicon` | Optional thematic terms for language exploration (`id`, `label`, `href?`, `terms[]`) |
| `sections` | Structured prose (paragraphs, figures, custom elements) |
| `sections[].scene` | Optional sketch: `vantage` · `light` · `scent` · `edges[]` · `hint` |
| `sections[].climate` | Optional copy hook: `tempo` · `tint` · `hook` · `strength` (drives scroll lighting) |
| `sections[].room` | Required on every section and voice: `{ "spw": "~{warm_furrow}@boof", "air": "…" }`, the room's Spw signature and its one-line air (see Rooms below) |
| `sections[].status`, `sections[].due` | `"drafting"` + `"YYYY-MM-DD"`: the room ships as a sealed door (signature, air, the day it opens) until it is set |
| `sections[]["data-motif"]`, `["data-trope"]`, `["data-foreshadow"]` | Optional hand-set marks on a section (`book/styles/components/motifs.css`) |
| `lore.loreItems` | Field notes for the aside collector |
| `table` | Optional "At the table" page: the chapter as a place to play (place, light, people, hooks, encounters) |

Render order (`book/scripts/modules/chapter-render.mjs`, run at build so the prose is in the page before any script; `script.mjs` runs it only when a page arrives without prerendered prose): **title → "in which" line → epigraph → room strip → sections → turn to the next chapter → at the table → threads (topics) → byline with pillars → related routes**. The logline sits above the title, hidden unless the `logline` switch keeps it.

Optional progressive enhancement (JS on): **scene sketches** (collapsed), **language exploration** (thematic marks + resonance), **copy climate** (tempo/tint lighting from section hooks as you scroll), motif vault, Spw runtime. The full canon remains readable without JavaScript.

**Climate hooks** (chapter JSON → builder attributes → live CSS):

```json
"climate": { "tempo": "dawn", "tint": "gold", "hook": "missing-measure", "strength": 1 }
```

Tempos: `night` · `dawn` · `morning` · `day` · `dusk` · `sunset` · `lamplight`.
Tints: `gold` · `teal` · `ember` · `archive` · `hearth` · `berry` · `night` · `brass` · `paper`.
If omitted, the builder infers tempo from `scene.light` text.

### Rooms

Every section of a chapter (a titled section or a voice; plates are not rooms) is a **room**, read and released on its own. Its signature is one Spw expression that the real parser reads (`book:check` holds it to the shape): a motion, a container that says what kind of room it is, its name, and its keeper.

```text
~{warm_furrow}@boof      op · container(name) · @keeper
[ ] window   look in        { } room       stand in it a minute
( ) gathering all at once   < > passage    go through, never stay
```

The doorplate (signature, air, "room n of m") is set in each room at build time, with a strip of chips under the chapter title; `book/styles/components/rooms.css` gives each kind its reading personality and each motion an accent. `modules/rooms.mjs` lights the rooms a reader has finished (`lore.rooms.v1`) and runs the **Room by room** trial switch (`?try=room-by-room`): one room whole, read rooms folded to their signature, the rest doors, and at each room's end a door named by the next kind. Canon: `.spw/surfaces/rooms.spw`.

**Releasing a room at a time.** Write the room in its chapter JSON with its `room`, and mark it `"status": "drafting", "due": "YYYY-MM-DD"`; the build publishes only its door, and its prose stays out of the page, `#chapter-data`, `search.json` and `semantic.json`. When it is ready, delete `status` and `due`, run `npm run book:check`, then `npm run chapters:build` (and `npm run spw:export`). A room that names a wonder for the first time must be set before the almanac can point to it.

Editorial surface plan (scriptorium desk, seal checklist, phases): `.spw/surfaces/editorial.spw`.  
Platform ship plan (PWA, social meta, Vite entries, canon-sync): `.spw/surfaces/platform.spw`.  
Platform ship audit (2026-07-16): `.spw/audits/platform-ship-audit-2026-07-16.spw`.

### Release cadence

Aligned with Spwashi practice: public ship windows on the **13th** and **26th**.
Current release token: `2026_12_04.I`. The release steps (the four places the token is set, `changes.json`, `tokens:align`, `chapters:build`) are under Releasing in `CLAUDE.md`.

## Spw-Workbench Integration

This project integrates Spw kernel ideas from:

- Repository: `https://github.com/spwashi/spw-workbench`
- Local submodule in this workspace: `./.spw/_workbench`
- Current submodule pin: `34089081` (spw-workbench main, 2026-12-04)

### Runtime Bridge In lore.land

- `book/scripts/modules/spw-selector-parser.mjs`
  Port of the `spw-workbench` selector-expression parser for browser runtime use.
- `book/scripts/modules/spw-register-bank.mjs`
  Register and handle bank for structured Spw selection payloads.
- `book/scripts/modules/spw-interactions.mjs`
  Interactive Spw runtime (clickable braces/operators/chunks, geometry controls, Rubik's Cube semantic faces, register controls, plus LSP-inspired inspection controls: line/file code lens and inlay-style hints).
- `lore:spw-selection` event
  Shared runtime signal used by page-level UX to react to Spw handle/payload selections.
- `book/scripts/modules/spw-ethos.mjs`
  Shared ethos bridge for chapter + home surfaces. Encodes operator-phase roles, claim layers (`grammar`, `semantics`, `pragmatics`), and claim-chain UI (`claim -> spec -> impl -> probe`) inspired by `spw-workbench/.spw/harness/claim-protocol.spw`.
- `book/scripts/modules/load-lifecycle.mjs` + `book/scripts/modules/story-lexicon.mjs`
  Lifecycle bridge now emits `valence -> pipeline -> precipitate` mappings (for example `boon -> select -> desugar`) from `.spw/surfaces/index.spw` and `.spw/runtime/precipitates.spw`.
- `book/scripts/custom/spw-component-binding.mjs`
  Custom elements can fetch/apply `.spw` sources with declarative attributes:
  `data-spw-fetch`, `data-spw-select`, `data-spw-apply`, `data-spw-target`, and optional `data-spw-inline` fallback.
- `book/scripts/modules/spw-routing.mjs`
  Centralized Spw route resolver shared by bindings and interactive inspectors. Normalizes `spw/*`, chapter aliases, and workbench aliases (`workbench/*`, `_workbench/*`), while generating GitHub Pages-safe URLs via base-path detection.
- `book/scripts/custom/spw-style-library.mjs` + `book/scripts/custom/spw-behavior-library.mjs`
  Reusable style/behavior libraries for semantic component tuning (load-reactive, selection-reactive, interactive key handling).
- `book/scripts/custom/spw-advanced-runtime.mjs`
  Advanced custom-component runtime with explicit `priming -> resolution` cycles, event emission (`lore:spw-runtime-cycle`), and re-priming on runtime attribute changes.

### Operator Semantics (v0.2.0-alpha)

12 sigils — each with one semantic role. Declared in `OPERATOR_ROLES` (exported from `spw-interactions.mjs`); every rendered token carries `data-spw-role`.

**Spirit sequence:** `?~<#.>@(#.)&[#.]*{#.}^`

| Sigil | Role        | Phase | Polarity   | Meaning                                               |
|:-----:|-------------|------:|------------|-------------------------------------------------------|
| `!`   | action      | 0     |            | fire effect, inject                                   |
| `?`   | probe       | 1     |            | inspect, select, evaluate                             |
| `~`   | potential   | 2     |            | defer, name, superpose                                |
| `@`   | perspective | 3     |            | root scope / observer point — `@path` resolves from anchor |
| `&`   | confluence  | 4     |            | merge, combine frames                                 |
| `*`   | value       | 5     |            | collapse to concrete                                  |
| `^`   | integration | 6     |            | bind upward, emit                                     |
| `#`   | annotation  | meta  | extrinsic  | self-reference, resonance — projection / outward      |
| `.`   | ground      | meta  | intrinsic  | access, intrinsic state — reduction / inward          |
| `=`   | config      | bind  |            | constrain, bias state                                 |
| `%`   | measure     | obs   |            | quantify, observe depth                               |
| `$`   | substrate   | meta  |            | introspection, meta-access                            |

Accessor polarity: `#` → extrinsic/projection (outward-facing), `.` → intrinsic/reduction (inward-facing).
`.` is tokenized only when immediately before `[` (e.g. `.[property]`), preserving normal prose dots.
`@` carries `data-spw-direction`: `prefix` (path target right) or `postfix` (observer anchored left).

### Container Semantics (Brace-First)

Braces are primordial semantic constructs, not punctuation. Left brace = accumulate charge; right brace = discharge.

| Brace  | Name    | Role       | Spirit  | Left charge      | Right charge  |
|:------:|---------|------------|---------|------------------|---------------|
| `[ ]`  | frame   | selection  | `[#.]`  | +selection       | −release      |
| `{ }`  | body    | scope      | `{#.}`  | +tension         | −discharge    |
| `( )`  | scope   | grouping   | `(#.)`  | +containment     | −emission     |
| `< >`  | capsule | channel    | `<#.>`  | +channel         | −delivery     |

Container roles are exported from `spw-interactions.mjs` as `CONTAINER_ROLES`; every brace token carries `data-spw-container-role` and `data-spw-charge`.

### 3-Layer Kernel

Dependency flows inward: `pragmatics → semantics → grammar` (never reversed).

| Layer        | Owns                                | Surfaces                  |
|--------------|-------------------------------------|---------------------------|
| **Grammar**  | operators, containers, seeds, tokens | `src/seed/`, `core/*.md`  |
| **Semantics**| planes, axes, polarity, spirit seq  | `registries/`, `applications/` |
| **Pragmatics**| shelves, editing, biome, process   | `conventions/`, `patterns/`|

Surfaces are workbench paths: `src/seed/` at its root, `core/` under `lib/spw-v0.2.0-alpha/`, the rest under its `.spw/`.

Claim layers in the ethos panel map to this kernel: `grammar` → `.`, `semantics` → `^`, `pragmatics` → `!`.

### Model Ebook Navigation

- `book/scripts/modules/ebook-navigation.mjs`
  Chapter-level ebook architecture with section mapping, TOC handles, concept routes, persisted resume state, keyboard navigation, and reader/scribe register modes (`engineer` in code).
- `book/scripts/script.mjs`
  Composes chapter runtime: content mount -> chapter routes -> ebook navigation -> Spw runtime enhancement -> progression/effects.
- `book/styles/chapter/panels.css` + `book/styles/chapter/sections.css`
  Page grid, aside and section states (breadth/depth) for both software-heavy and book-heavy reading modes.

### Keyboard Shortcuts (Chapter Pages)

#### Chapter navigation
| Key            | Action                      |
|----------------|-----------------------------|
| `Alt+Left`     | Previous chapter            |
| `Alt+Right`    | Next chapter                |
| `Alt+H` / `Alt+Home` | Home (`/`)            |
| `Alt+T`        | Timeline                    |
| `Alt+P`        | Spw index (`.spw/index.spw`) |

#### Section navigation
| Key / Gesture        | Action                                            |
|----------------------|---------------------------------------------------|
| `PageDown` / `]`     | Next section                                      |
| `PageUp` / `[`       | Previous section                                  |
| `Alt+ArrowDown`      | Next section (alternate)                          |
| `Alt+ArrowUp`        | Previous section (alternate)                      |
| Hold `{`             | **Breadth mode** — reveals all sections and highlights concept rail / perspective switch |
| Hold `}`             | **Depth mode** — focuses active section, mutes others, foregrounds TOC |

#### Spw expression interaction
| Gesture                   | Action                                                    |
|---------------------------|-----------------------------------------------------------|
| Click on operator token   | Cycle to next operator in sequence                        |
| Click on brace token      | Highlight matched brace pair                              |
| Click on chunk            | Commit chunk as register handle                           |
| Click-and-drag (≥2 words) | Create a `(scope)` span — chip appears, commits to register, fades after ~3 s |

### Ethos Integration

- Claim protocol ethos from `spw-workbench` is surfaced in-runtime as selectable claim layers and testable claim cards.
- Chapter surfaces include an ethos panel in `aside`.
- Runtime events (`lore:spw-selection`, `lore:ebook-section-change`) update ethos probe status so claims stay tied to observable interaction.

### `.spw` Canon Surface

- Repository-local canon root: `.spw/`
- Prose source of truth: `book/content/chapters/*.json` (HTML embed via `chapters:build`)
- Chapter semantic mirrors: `.spw/chapters/NN.spw`, one per chapter (must stay in sync — workspace contract **c001**)
- Indexes, claims, process:
  - `.spw/index.spw` — mount + direction
  - `.spw/workspace.spw` — numbered contracts (`c001`…) + maintenance
  - `.spw/chapters/index.spw` — live titles index
  - `.spw/claims/chapter-claims.spw` — lore-cNNN probe chain (incl. platform/social claims)
- Runtime, surfaces, audits:
  - `.spw/runtime/precipitates.spw`
  - `.spw/state/observable.spw`
  - `.spw/surfaces/index.spw`
  - `.spw/surfaces/publish.spw` — projection + monument ship pipeline + social/PWA projection
  - `.spw/surfaces/editorial.spw` — scribe desk plan
  - `.spw/surfaces/platform.spw` — webdev / PWA / social / CSS-API ship plan
  - `.spw/surfaces/plugin-protocol.spw`
  - `.spw/surfaces/domains.spw`
  - `.spw/audits/platform-ship-audit-2026-07-16.spw` — findings + priority backlog
- Root long-arc plans (updated with audit overlays):
  - `PLAN.A.spw` — structure / Vite (public entry completeness owed)
  - `PLAN.B.spw` — ethos hydration + walkable refs
  - `PLAN.C.spw` — Shadow DOM / Chrome (sigils already lived)
  - `PLAN.D.spw` — Houdini / Firefox (P0 platform work outranks)
  - `PLAN.E.spw` — the living book: the season's direction and curriculum
  - `PLAN.F.spw` — how the serial keeps changing without wearing out its maker, its readers or its meaning (publishing dimensions)
- After chapter prose changes: `npm run spw:export` (regenerates `.spw/chapters/*` from HTML embeds; workspace **c001**)
- Public canon for Pages / Vite dist (claim hydration + walkable ethos refs):
  - `npm run spw:verify` — required lore paths present
  - `npm run spw:project` — emit allowlist → `dist/.spw/` (never `_workbench/` or `tools/`)
  - `npm run build` chains `chapters:build → spw:export → canon:build → vite build → spw:project → dist:static`
  - `npm run dist:verify` checks shell assets + public `.spw` allowlist under `dist/`
  - Spec: `.spw/surfaces/publish.spw#spw_public_projection`

Chapter `.spw` mirrors are long-form references for extension and semantic diffing. Titles must match JSON SoT after export.

**GitHub Pages:** lore.land is served from the `main` branch root, so committed lore `.spw` is already public; still export after prose edits. A `dist` deploy would need `spw:project`, or `fetch /.spw/claims/chapter-claims.spw` falls back and walkable lore refs 404.

### Cache + Release Coupling

Spw runtime assets are released through the shared cache profile:

- release token: the one under Release cadence above (`DEFAULT_CACHE_RELEASE` in `cache-context.mjs`)
- query key: `v`
- context key: `ctx`
- implementation: `book/scripts/modules/cache-context.mjs`

Use this when introducing new Spw routing/interactions/effects so chapters and home surfaces load coherent runtime behavior after deploy. Bump the release when shell CSS/JS or SW precache changes. Each file carries one `?v=` token wherever it is linked or imported: `npm run tokens:align` gives a file changed since the last commit the release token, and `-- --check` (a CI step) fails on drift.

### Seed Folder Convention

- Date-based seed folders under `seeds/` use canonical ISO ordering: `yyyy-mm-dd`.
- Example: `seeds/2026-03-01/`

### Asset Optimization Pipeline

- Pipeline entrypoint: `book/scripts/tools/assets/optimize-assets.mjs`
- NPM scripts:
  - `npm run assets:optimize`
  - `npm run assets:optimize:dry`
- Default source roots:
  - `book/images`
  - `book/media`
  - `book/pwa/icons`
  - `seeds`
- Output root: `dist/assets/microbundles/` (ignored by git)
- Generated microbundle artifacts:
  - `bundles/*.json` per-asset bundle records
  - `images/**` responsive WebP variants (+ preview)
  - `svg/**` minified SVG outputs
  - `index.json` bundle index + size report
  - `palette-fallbacks.css` fallback background colors per asset key
