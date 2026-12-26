# `book/scripts/home/AGENTS.md` — *Exactly One Pie* Architecture

Loaded when working on the home page or *Exactly One Pie* (`pie-game.mjs`, `pie-sound.mjs`, and `pie/`).

## Module layout

### Top-level coordinators & canon data
- `pie-game.mjs` — simulation loop, collision & trajectory physics, trope crossings, chapter voyages, and `initPieGame` composition root. Re-exports declarative registries (`registerRecipe`, `registerThingRenderer`, `registerCarrierRenderer`).
- `pie-sound.mjs` — Web Audio graph, CC0 sample loader, ambience/chord bed, beat scheduler, and public audio API. Re-exports declarative audio planners & registries from `pie/audio/`.
- `pie-world.mjs` — world catalogue (scenes, hazards, carriers, whimsy, horn games, schemes).
- `pie-rhythm.mjs` — beat conductor, tempo/swing steps, and rhythm discovery.
- `pie-frame.mjs` — board geometry, hold layouts, `^board{}` line serialization.
- `pie-powers.mjs` / `pie-spw.mjs` — Spw power spells, provenance cards, `.spw/runtime/pie-rules.spw` live reader.
- `pie-live.mjs`, `pie-story-lane.mjs`, `pie-draw.mjs`, `pie-setup-ui.mjs`, `pie-show.mjs`, `pie-heights.mjs`, `pie-panels.mjs`, `pie-pacing.mjs`, `pie-mimes.mjs`, `pie-ants.mjs`, `pie-jokes.mjs`, `pie-seasons.mjs`, `pie-finds.mjs`, `pie-reactions.mjs`, `pie-reasons.mjs`, `pie-cards.mjs`, `pie-tropes.mjs` — focused game mechanics and overlays.

### `pie/audio/` — Modular Web Audio planner & synth kit
- `harmony.mjs` (`// @ts-check`) — pentatonic scales, chapter keys, harmonic arc/debt/foreshadow plans, `harmonicBridgePlan`, `motifArcPlan`, `shelfColorParams`, `roomPlan`, `rhythmFoundPlan`.
- `jazz.mjs` (`// @ts-check`) — `JAZZ_STYLES`, `JAZZ_LEANS`, `registerJazzStyle`, `registerJazzLean`, `jazzPhrasePlan`, `compVoicingPlan`, `walkingBassPlan`, `beatPocketPlan`.
- `story-plans.mjs` (`// @ts-check`) — `WONDER_SYNTAXES`, `registerWonderSyntax`, `wonderSyntaxPlan`, `composePhraseVariation`, `characterCounterpointPlan`, `chapterIncipitPlan`, `registerThemeFlourish`, and story cue plans.
- `scored-plans.mjs` (`// @ts-check`) — room acoustics (`ROOMS`, `COLOUR_FALL`), `approachCuePlan`, `laneWarningPlan`, `landPulsePlan`, `landQualityPlan`, `feelSamplePlan`.
- `synth-kit.mjs` — browser Web Audio voice primitives, panner/reverb bus, `registerMaterialSound` (knocks/slips), `registerAmbience` (scene soundscapes).

### `pie/render/` — Canvas 2D vector rig & scene rendering
- `vector-parts.mjs` (`// @ts-check`) — shared `Path2D` vector part grammar (`VECTOR_PARTS`), `computeCarrierPose` (beat-coupled articulated rig; Figure stays plain ink lines; reduced motion zeroes bob/sway), and `createStampCache` (palette-aware LRU `OffscreenCanvas`/canvas stamp cache).
- `things.mjs` — `BUILTIN_THING_RENDERERS` table + `registerThingRenderer` / `unregisterThingRenderer`, plus `drawThing`, `drawMime`, `drawClown`, `drawWedge`, seal loading.
- `cast.mjs` — `registerCarrierRenderer` / `unregisterCarrierRenderer`, `drawFigure` (canon plain-line ink), `drawBody` (articulated carrier rig), `drawPie` (recipe crust/glaze rendering), `drawHat`, `drawSpill`, `drawBoof`, `drawBoonWAP`, `drawBaneWAP`, `drawEscorts`, `drawFlight`, `drawBursts`.
- `hour.mjs` (`// @ts-check`) — the board's hour: `hourOfLight` reads a scene sketch's `light` line into an hour of the day, `HourMode` is the closed set `HOUR_MODES` (and the Hour row, and its teaching lines), `hourModeOf` reads a stored choice back into that set, `hourFor` picks the hour (the passage, the chapter as a day, an hour held, the reader's clock) and does not type-check until every mode is handled, `hourWash` returns palette weights, stars, lamps and the sun or moon's place. Draws nothing. A name of the day (`morning`, `day`, `afternoon`, `twilight`) is not a mode.
- `fauna.mjs` (`// @ts-check`) — the almanac's creatures: a body for each (`BODIES`), a chapter's residents and whoever the passage names (`residentsOf`, `namedBy`), and `planFauna`, pure, for who is at the road's edges, in the far sky or under the paving and what they are doing. Habits come from the almanac's own notes. Nothing it draws can be knocked into or kept; a new creature needs a body here (the test says so).
- `specimen-card.mjs` — the card over the lanes when something is kept: its specimen (or kind medallion), the almanac count, and its chapter's set (`modules/almanac-sets.mjs`), gold when the set completes. `fauna.mjs` `drawSpecimen` is the one drawing of a creature the lanes' side list, this card and the almanac page (`home/almanac-shelf.mjs`: chapter sets, tiles or cards, filters) all use.
- `hud.mjs` — corvid flock, lane bands, place lights, scene backdrop, aim needle, dust, section rules, rain, shelves, HUD chrome, foretold banners, depth guides, dimension flash, land quality, carrier tune, hop gauge, whimsy.

### `pie/sim/` — Simulation data, accessibility & input
- `garden.mjs` (`// @ts-check`) — the garden's numbers and decisions: how a sprout grows and what it ripens into (pollinated → boonberry, untended → baneberry), who a dusted carrier pollinates, bee targeting and steps, planting intervals, pollen odds by place. `garden-run.mjs` moves the ants, sprouts and bees through a carry (Setup › Company › The garden, or a garden drill) and draws `sprout` and `pollen`.
- `challenge.mjs` (`// @ts-check`) — every dial of how hard a carry is, read through `challengeOf(view, { heart, drillBusy })`: road busyness and row cap, clowns, knocks, settling and jostle (with the heart), the edge's time and cool, pace, and the motive (`carry` | `song`). `PRESETS` are kinds of day (walk home · as written · a full day · everything at once), drawn in Setup › Company › The day. The game keeps no challenge numbers of its own (challenge.test.mjs holds it to that). Add a dial here, in SETUP and in HANDLES, never inline.
- `timing.mjs` (`// @ts-check`) — a maneuver graded on the conductor's swung grid (`gradeOf(swungMoment)`: on · and · loose), and the phrase a song carry keeps (`phraseAfter`). `maneuver(action)` in pie-game.mjs is the one seam every committed move passes (step, climb, hop, throw): grade, song phrase, jazz swing; new moves call it, new listeners hook there.
- `supply.mjs` (`// @ts-check`) — how the road's goods come (berries, boneberries, baneberries, flour piles, pollen): each keeps a credit, so a good comes as often as its chance says with no long droughts (`createSupply(rand).due(good, chance)`), and `laneFor` gives it a lane no other good took that row, leaning toward or away from the way through by the good. New goods go through it; don't gate a good on a bare `Math.random() < p` in `spawnRow`. Measure with a seeded headless probe and say it is a probe.
- `tastes.mjs` (`// @ts-check`) — a clown's appetite in two dimensions (Setup › Company › Clowns' tastes): how many slices (`want`) and what kind (sweet · savoury · crisp, each a family of recipes). `deliveryOf(taste, recipe, portion)` decides the portion; a slice of the clown's own kind fills `OWN_TASTE` times as much, and nothing is taken for another kind. Every built-in recipe must belong to exactly one taste (tastes.test.mjs).
- `sequences.mjs` (`// @ts-check`) — recipes made in order (Setup row `recipes`: `moments` | `order`). `bowlAfter(bowl, caught, open)` makes the longest recipe the bowl ends with, or reduces it to the longest tail that still begins one. Every catch site calls `catchInto(item)` in pie-game.mjs (berry, flour, bone, bane, furrow); the moment-triggers (steep catch, furrow tilt, …) run only with `byMoments()`. A new recipe gets an order here, distinct from every other (sequences.test.mjs).
- `sill.mjs` — the question at a chapter's sill (Setup row `sill`): `sillQuestion(legCaught, rand)` asks for the nth catch; `poseSill` sets three `answer` medallions in lanes other than the carrier's, and a step into one answers. `SILL_GIFT` is the reward; a wrong answer costs nothing.
- `ground.mjs` — holes and ditches shake rather than move: `fallOf(kind, carrier)` tips further and halves the edge for a few seconds, unless fed, steadied, heavy-crusted or footwork-Journeyed.
- `neighbour.mjs` — the bread neighbour remembers (`record.neighbourly`, in the save line's carry counts): flour lift, visits in other chapters with a heel of her loaf, a savoury preference.
- `render/bubbles.mjs` — speech, thought and action bubbles (Setup row `bubbles`). `bubblesOf()` decides who shows what (pure, tested); speech only with words the game already uses, and a mime only ever acts.
- `tune/guide.mjs` and `render/panes.mjs` — the game explaining itself: `GUIDE` notes (title, plain, wry, pane) said by `guide(id)` in pie-game.mjs when a working first matters, paced through the caption pacer with an SVG pane beside the words. Setup rows `explains` (quiet · once · along) and `voice` (plain · wry); the record's `guide` counts what was said, and the save line's `guide` scope begins it again. A new mechanic gets a note and a pane here (guide.test.mjs holds every note to both voices and a drawable pane). Notes are the narrator's: never a character's line, never a mime's.
- `tune/recap.mjs` — the carry's end told in at most three lines (`carryRecap(counts, { voice })`), all of it to the live region.
- `pie-sound.mjs` `uiSound(kind)` — Setup, pantry and guide sounds (row `menuSounds`); tired like every other sound.
- `pantry.mjs` `pantryNeeds()` — what each pantry choice still needs, said beside it before a tap; pie/ui/pantry.mjs draws it.
- Ditches: across every lane with no way round, so they rest `DITCH_EVERY` rows between them, tip the pie the way it already leans, and never set the carrier back a row (that read as the ditch moving). Outside the field another obstacle takes their place.
- Canvas colour rule: a surface that words or marks sit on is `raised(colors, t)` (sim/record.mjs), never `mix(colors.paper, white, t)`, so it stays dark on dark boards; light itself (stars, moon, highlights) may mix toward white. Words over the lanes take a `colors.paper` halo.
- `heart.mjs` (`// @ts-check`) — the carrier's heart (contentment, 0–1, raised and lowered by the same events `lean()` counts, drifting back to the middle) and what it does to the hands (settle, jostle, how long the edge holds); the edge of a spill: a pie tilted all the way teeters in slowed time, a step toward the lean catches it (`stepAtEdge`), and the edge cools after a catch. `render/edge.mjs` draws the heart's arc at the feet and the teeter.
- `../../modules/save-line.mjs` (`// @ts-check`) — the game as one `^save{ … }` line of Spw (carries, crafts, dares, almanac, recipes, met, cards, the board line), read back without trusting it (counts held, ids shaped, chapters kept to the book, the rest said); `SCOPES` to begin again in part; every change sets the old game aside in `lore.pie.setaside.v1` first, and `putBack` restores it exactly. `ui/ledger-io.mjs` draws it in Setup › Ledger › Yours; a pasted `^save{` opens there and is never taken by the paste. Taking or beginning again freezes the record writer (`freezeRecord`) and reloads.
- `crafts.mjs` (`// @ts-check`) — six crafts, each taught by a character (poise · porter, aim · Genie, footwork · clerk, gardening · torch-ants, rhythm · Boof, kindness · clown), counted from events the lanes already raise; four rungs, and the perks the third and fourth lend when Practice grows; drills (how a visit's road bends toward one craft); and one dare a chapter, from its place. `practice-run.mjs` counts, keeps, says and runs the dare; Setup › Ledger › Practice draws it.
- `recipes.mjs` (`// @ts-check`) — `BUILTIN_RECIPES`, `RECIPES`, `registerRecipe`, `unregisterRecipe`, `listRecipes`, `recipeVisualFor`, `INGREDIENT_ROOMS`, `resolveRecipeBake`.
- `aria-mirror.mjs` (`// @ts-check`) — standard polite `role="status"` DOM readout mirror (`formatBoardReadout`, `createAriaMirror`, triggered on `R` or significant board shifts; zero Origin Trials).
- `record.mjs` — board geometry constants (`W`, `H`, `LANES`, `LANE_W`, `PLAYER_Y`, `ROWS`, `rowY`), `localStorage` record helpers, discovery counts, palette/channel mixing.
- `input.mjs` — keyboard (including `R` ARIA readout), pointer drag/flick/tap, touch buttons, `ResizeObserver`, theme `MutationObserver`, sound toggle.
- The closure modules (2026-12-04), moved out of `pie-game.mjs` without changing behaviour, each `init…(deps)` returning the names the game calls. Values come in by value; the game’s changing state (`run`, `state`, `record`, `colors`, …) and anything made later in `pie-game.mjs` come in as getters (`getRun()`) or lazy calls. To move another section, keep that rule: nothing the module reads may be captured before it exists.
  - `rows-run.mjs` `initRowsRun` — `difficulty`, `makeThing`, `spawnRow` (every row leaves a way through; a ditch at most once in `DITCH_EVERY` rows), `hits`.
  - `recipes-run.mjs` `initRecipesRun` — the recipe now, the sill (`poseSill`, `answerSill`), the bowl, `catchInto`, `bakeRecipe`, `creditIngredient`, and the jazz side (`maneuver`, motif tension, `tickMotifInterpreter`).
  - `stepping.mjs` `initStepping` — `step`, `climb`, the hop (`jump`, `hopPhase`, `inHang`, `jumpLift`, `airborne`), `shove`.
  - `berries-run.mjs` `initBerriesRun` — `laneAt`, the berries’ foretelling (`foretell`, `tickForetold`, `FORETOLD`, `BOON_GLIMPSES`, `boneFlavour`), `applyPower`, `tickEcology`, and a wonder’s sway, reach, keeping and the Egg met.

### `pie/ui/` — Interactive chrome & workbench
- `setup.mjs` — Setup drawer/sheet: its chapters (`SETUP_CHAPTERS` in `pie-frame.mjs`) and sections, the find field, every row with its own way back, layout presets, hold selection, `^board{}` line UI, sound clusters, cabinet/story-strip resize grips, pinch/wheel zoom. `setChoice(key, value)` is the one path a choice takes.
- `setup-tabs.mjs` — the drawn sections: the reading specimen, palette cards and the hour's readout, the company under the hat, tropes as far as the reader has come, the trials the lanes read, and `applyLook` (the voyage's reading and palette attributes). `LIVE_DIALS` lists the tuning dials something reads; a dial with no reader is not shown.
- `cards.mjs` — `SPRITES` legend & recipe previews, lore shelf, almanac/QA cards, Ask mode inspection, card reveal queue, start card modes.
- `flows.mjs` `initFlows` — the chapter’s words going by and its wonders beside them (`paintFlows`, `markWonder`, `marked`), the now panel (`paintNow`, `leanWhyText`), `tickFlows`, and what a pie says next (`speak`); `flowProse` and the flow measure’s getter and setter for Setup.
- `workbench.mjs` — Spw power-up bench, scrubbable tuning desk, universal `pasteSpell` router, thumbs pad, view/show/bias/points panels, fullscreen manager, asset manifest sheet.

### Grounds, parcels, folios, guests
- `modules/grounds.mjs` — the one table of twelve materials: the road (`render/grounds.mjs`, brought to the board's paper so marks stay readable), its feel (`sim/footing.mjs`, about a tenth either way, read by `sim/challenge.mjs`), and a copy's lining (`modules/endpapers.mjs`, chosen in `bindery.mjs`). Rows `boardGround`, `groundShow`, `footing`.
- `story/parcels.mjs` (the ring of thirteen, pure), `sim/parcels-run.mjs` (on the road), `ui/parcel-shelf.mjs` (labels put right). Row `parcels`.
- `sim/folios-run.mjs` — a mime at the press, once a chapter, with a piece from `content/world/worktable.json`. `modules/folio-reasons.mjs` picks which, there and on the folio wall. A new piece needs `because`, `out` and `paint`. Row `folios`.
- `modules/guests.mjs` — somebody here for some days: carrier, cast card and portrait from one entry, gone by date. Read the company through `carriersNow()` and a character through `characterOf()`, never `CARRIERS` alone.

### `pie/tune/`, `pie/story/`, `pie/menu/`
- `pie/story/level-sheet.mjs` — `^chapter[n]` binds the score and road to one chapter. The game and ecology generator consume the same data. `book:check` checks the typed frame and fields against the Workbench AST. Author one `#>level_n` anchor per chapter so the ecology can cite its score.
- `pie/tune/scene.mjs` & `personality.mjs` — scene physics vectors and carrier voice plans (with `.test.mjs` suites).
- `pie/story/eggs.mjs` & `thresholds.mjs` — Egg warmth/hush marks and shelf threshold branches.
- `pie/menu/teach.mjs` — teaching lines, jokes, and nudge copy.

## How to extend creatively

- **New pie recipe**: call `registerRecipe({ id, name, need, gives, note, crust, fill, glaze, crustColor, fillColor, glazeColor })` from `pie-game.mjs` or `pie/sim/recipes.mjs`. `drawPie` automatically renders its crust, filling, and glaze.
- **New lane obstacle / wonder renderer**: call `registerThingRenderer(kind, (t, ctx, helpers) => { ... })` from `pie-game.mjs` or `pie/render/things.mjs`.
- **New carrier visual**: call `registerCarrierRenderer(carrierId, ({ ctx, x, y, tilt, pose, ... }) => { ... })`. Never alter the Figure's plain-line ink canon (`drawFigure`).
- **New jazz style or material sound**: call `registerJazzStyle(name, spec)`, `registerWonderSyntax(kind, spec)`, `registerMaterialSound(kind, fn)`, or `registerAmbience(scene, fn)` from `pie-sound.mjs` / `pie/audio/`.

- **New Setup row**: add it to `SETUP` and a section of `SETUP_GROUPS` in `pie-frame.mjs`, and its teaching lines to `HANDLES` in `pie/tune/scene.mjs`. That is all it needs to be drawn, found by the find field, written on the `^board{}` line, listed in the ledger and kept across visits (`pie/sim/record.mjs` `readView` keeps every row's value by the table). A default a returning player should not be moved off goes in `NEWCOMER` there, not in the table.
- **New board palette**: a `[data-board-ink='…']` block in `pie.css` (the nine tones the canvas reads), an option on the `boardInk` row, a card in `INKS` (`setup-tabs.mjs`).
- **New place's roadside**: a branch in `drawRoadside` (`pie-draw.mjs`); keep it to the road's outer few pixels so nothing at the side reads as something in a lane.

## Invariants checked by tools

`npm run pie:test` (a CI step, so `npm run check` runs it) holds the unit tests beside the modules. `pie/tune/substrate.test.mjs` fails when a tuning dial is declared that nothing reads and is not listed in `UNREAD_DIALS` (`modules/pie-tuning.mjs`), or a Setup row loses its teaching lines.

Do not move these declarations out of `pie-game.mjs`:
- `trope-wiring.mjs`: `spill`, `passageHref`, `returnAnchor`, `closeLeg`, `tickMargins`, `keepDeeds`, `foil`, `speak`, `lean`, `fresh`, `onPassage`, `knock`, `tickThursday`, `castIfRoomAsks`, `shortArm`, `keep`.
- `elaboration-check.mjs`: `metAt('<moment>')` call sites.
- `browser-smoke.mjs`: the exact line `  const update = (rawDt) => {` (test hook injection point).
