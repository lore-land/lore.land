# Plan — Story Integration, Trope Development & Collectible Syntax Wonders

- **Status**: `active_iteration` (`2026-11-17`, owner `story-spw-wonders`, slices `f31`, `f34`, `f40`, `f42`)
- **Recent Landed Receipt**: `e96b885`
- **Primary Files**:
  - `book/scripts/modules/trope-strip.mjs`
  - `book/scripts/modules/trope-reveal.mjs`
  - `book/scripts/modules/almanac.mjs`
  - `book/scripts/modules/chapter-inventory.mjs`
  - `book/scripts/home/pie-story-lane.mjs`
  - `.spw/surfaces/elaboration.spw`

## What Is Landed

1. **Trope 5-Stage Syntax Ladder**:
   - `trope-strip.mjs` renders `.chapter-trope-ladder` (`~ seed -> ? hint -> # named -> & turned -> ^ paid`) when opening a trope chip and exposes a playable/copyable `renderSpell` for the trope's current expression.
2. **Collectible Wonder & Inventory Spells**:
   - `almanac.mjs` and `chapter-inventory.mjs` render playable (`▶`) and copyable (`⧉`) Spw expressions on wonder cards and found items.
   - `wonderSyntaxPlan` in `pie-sound.mjs` translates unfound `?kind{ … }` probes vs. answered `@ / . / * / $ / & / #` sigils and `{}` / `[]` / `()` / `<>` containers into distinct audio realizations.
3. **Story-Road Atom Gathering**:
   - `pie-story-lane.mjs` logs `.read`, `#marked`, and `*fed` syntax atoms as road words pass, minting a playable `#saying[cN]{ ... }` spell every 5th road word on the post-carry card.

## Next Work (`f34`, `f40`, `f42`)

### Thursday, considered over time

The real-world Thursday season already offers a reversible, optional place by the road and a dated line; the missing Thursday in Chapter 14 is a different event in the story. Keep those distinct. The Genie paid for Boof's wish with a Thursday in the book; playing on a Thursday must not imply the reader made that sacrifice or require anyone to play on a particular day.

Explore a small optional encounter at the kept place: a gesture of hospitality, a trace of the ants' work, or a question about the day, with a quiet way past it. First inspect the existing season and Chapter 14 together and choose one grounded gesture; then prototype it behind the season switch, check the wording and screen-reader path, and play it across different chapters, on and off Thursday, and after a kept line has been given away. Ask what readers noticed before extending the tradition. A dated line records a visit, not a claim that the reader experienced the missing day. No new canon, required streak, exclusive story, or fixed answer to the Genie's price is assumed by this proposal.

Leave room for referential jokes about where Thursdays come from: perhaps a disputed delivery schedule or an office with a form for a missing day. Let the joke remain a claim someone makes, not an explanation of the day or of how the Genie obtained his.

### Finding patterns and learning through play

The trope track already has 17 crossings and the day page and desk already expose the competency and formula work. Prefer an invitation attached to a thing the reader has just met over another always-visible lesson: a familiar trope can lead back to the passage where it turns; the music's four beats and sixteen steps can be counted; a pantry trade can show its ingredient costs and what remains. Ask a question before showing an optional explanation, and let the reader leave it alone. The ingredient gauges are supplies for carrying and serving, not fractions of the one pie: BoonWAP serving slices never makes the pie smaller.

For an iteration, try one trope route and one numerical question with readers, including with sound off and a screen reader. Check whether they find the connection without guidance and whether it crowds the carry; do not infer a reader's age or keep scores or wrong answers. The larger competency bands and their game hook remain proposals in `.spw/surfaces/competency.spw`, not claims that the game teaches a curriculum.

### Bestiary as field study

Give a creature something to eat or tend, a place it depends on, a repeated behavior, and a consequence for another inhabitant. Let a trope make that behavior inconvenient or funny to somebody: an ant street politely stops for one misplaced torch; a traveler mistakes one echo-wren for a laughing grove; a pane-snail's meal can remove a price. Keep the animal's business legible independently of the joke. Begin with a few entries, compare them against the chapters and their almanac misreadings, and play the encounters before expanding the rest. Distinguish observation from the characters' wrong explanations, and do not present invented biology as real-world fact.

- Complete `f34`: project emergent motifs (such as *the Thursday nobody kept*) from `.spw/surfaces/projection.spw` + chapter JSON into HTML builds without modifying canonical variant zero.
- Slice `f40`: unify road-word `#saying[cN]{ ... }` receipts, chapter inventory keepsakes, and carry provenance into one inspectable Spw expression card without adding clutter during active play.
- Slice `f42` (Cross-Host Semantics, Collectible Affordances & Extended Wonder):
  - Align `lore.land`'s `( )` gathering and `[ ]` vs `< >` slot semantics with `spwashi.com`'s `word[mode]{body}(scene)<concept>` model and `attention.productions` (`MARK_OP` / `BRACKET_OP` slot handles) + `texture.website` four-slot cards so tropes, wonders, and sayings serialize cleanly into `#spw64=` links for tactile mutation on `factshift.center` and structural comparison on `spw.quest`.
  - Pair extended wonders (`kept_open` / `never_closes` veiled questions and pre-reveal `~#expect` curiosity hooks) with `spwashi.com` `spw-inquiry-loop` and `spw-workbench` `inquiry-loop`.
  - Pair mathematical undercurrents (`frill_lichen`, `remainder_moths`, `sliver_tin` in `.spw/surfaces/fold-and-materials.spw`) and `mod 13` octave twins with `wap.mom` return doors carrying a single visible `^pie[...]{...}` key across `visit` and `browser` memory planes.
- Monitor Book Two progression (`ch14`, `ch15` already released; prepare stone tooling whenever `serial.next` is scheduled).
