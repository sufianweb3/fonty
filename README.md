# KERNEL — Typography Intelligence

KERNEL is a deterministic brand typography studio. Press **Space** and it composes a
complete, defensible pairing system from 52 real Google Fonts: a display face, a reading face,
an optional third accent only when it earns its place, ten fluid hierarchy tokens, derived
tags, real explanations, a palette and editable specimen copy.

No paid AI services, no network calls at generation time, no black box. The same request
(filters, recency, seed) always produces the same system.

## Quick start

```powershell
npm.cmd install
npm.cmd run dev        # http://localhost:5173
npm.cmd run build      # type-check + production bundle in dist/
npm.cmd run preview    # serve the production build on http://localhost:4173
npm.cmd test           # Vitest suite (engine, exports, library)
npm.cmd run typecheck
```

Use `npm.cmd` in PowerShell. Prototype previews load Google Fonts directly (network required
for live specimens); the UI fonts are Inter and Instrument Serif, also from Google Fonts.

## Using KERNEL

| Key | Action |
| --- | --- |
| `Space` | Generate a new compatible typography system inside the active filters |
| `←` / `→` | Step back / forward through this session's history |
| `S` | Save / unsave the current system (Personal Favorites) |
| `I` | Inspect the primary typeface |
| `E` | Open the export dialog (CSS or JSON) |
| `F` | Jump to Explore |
| `Esc` | Close a dialog, menu or overlay; leave an editable field |

Shortcuts are ignored while typing in inputs, textareas, selects, or editable specimen copy.

- **Studio** — the hero is the specimen. Every text on the sheet is editable in place: click,
  type, and the hierarchy ledger samples update live. `Reset copy` restores the generated bank
  copy. The right rail explains why the pairing works, shows component bars and the directional
  index, lists the strongest fits with reasons, and links to the two typefaces.
- **Explore** — seven filter groups (industry, mood, visual style, positioning, typography
  classification, personality, pairing complexity). Changes regenerate immediately; the live
  card shows the current result. Clearing everything returns to the full catalogue (827
  compatible systems at the time of writing).
- **Library** — saved systems, collections, generation history and side-by-side comparison of
  2–3 systems. Quick save toggles Personal Favorites. The caret next to Save opens a collections
  popover. Custom collections can be created, renamed and deleted; built-ins are protected.
  Removing a system from its last collection unsaves it. Deleting a custom collection removes
  that membership but keeps systems that still live in another collection.
- **Font Inspector** — verified metadata, source/license, personality profile (0–100
  editorial calibration), letterforms and usage for every typeface.
- **Export** — CSS custom properties and utility classes, or a JSON token document, with copy
  and download actions, license notes and the runtime `@import` disclosure.

State persists to `localStorage` (`kernel.session.v1`, `kernel.history.v1`,
`kernel.library.v1`). History holds the last 60 systems; the session stack holds 40.

## How generation works

Everything lives in `src/engine/` as pure TypeScript:

1. **Catalogue** (`fonts.ts`, `data/`) — 52 fonts. Identity, weights, styles, subsets, axes,
   licenses and source URLs come from Google Fonts' public metadata. Editorial profiles
   (category, contrast, x-height, proportions, character, personality, industry and style
   affinities) are curated in `data/*Profiles*.ts`.
2. **Pair evaluation** (`scoring.ts`) — every heading-capable × body-capable pair is scored on
   six weighted components and rejected outright when it misses a minimum bar (visual
   compatibility, hierarchy, readability, technical fit, personality coherence, overall
   index). The current dataset yields **827 compatible candidates**.
3. **Fit** — weighted total ≥ 0.900 is **Strong**, ≥ 0.865 is **Good**, otherwise
   **Experimental**. The displayed index is `round(total × 100)`. It is a directional
   editorial aid for comparing systems inside KERNEL, not a scientific measure.
4. **Tags** (`tags.ts`) — industry fit (Strong / Good / Experimental with reasons), moods,
   visual styles, positioning and personality are all derived from profile data and the
   pairing's persona vector. Nothing is random or hand-assigned per pair.
5. **Filters** (`engine.ts`) — OR within a group, AND across groups. Industry, classification
   and complexity are hard constraints. When no candidate satisfies every selected filter, the
   search relaxes tone filters first, then industry, and finally everything, always reporting
   the relaxed labels and never dropping below the compatibility thresholds.
6. **Diversity** — the last 20 pairings are excluded while alternatives exist; recently used
   fonts, strategies and personas receive small penalties, and the winner is drawn from a
   shortlist (top 12 within 0.042 of the best rank) using a deterministic hash of seed, filters
   and recent picks. Optional accents are gated by context and rotated across near-equal
   candidates so no single accent becomes a house default.
7. **Assembly** (`scale.ts`, `palette.ts`, `copy.ts`) — ten hierarchy tokens
   (Display / Hero, H1, H2, H3, Body Large, Body Regular, Body Small, Caption, Button, Label)
   with fluid `clamp()` sizes, only weights the families actually ship, a scale ratio chosen
   from the pairing's character (1.25, 1.333 or 1.414), deterministic palette selection and
   industry-aware specimen copy.

### Scoring weights

```ts
brandPersonality       0.25
visualCompatibility    0.25
hierarchyAndContrast   0.20
readability            0.15
technicalCompatibility 0.10
versatility            0.05
```

Overrides passed in `GenerationRequest.weights` are normalized to sum to one. The weights in
effect are stored with each system and included in the JSON export.

### Why these fonts

- 52 families: 17 serif/slab/display-serif, 31 sans/display-sans, 4 monospace.
- Every family is verified against Google Fonts metadata (record in
  `src/engine/data/officialMetadata.ts`, regenerated with `npm.cmd run fonts` from the cached
  Google Fonts metadata JSON in `.cache/google-fonts-metadata.json`).
- Licenses: 51 families under **SIL Open Font License 1.1**; **Roboto Slab** under
  **Apache License 2.0**. The UI and exports state the practical obligations: commercial use is
  permitted; self-hosting requires shipping the license (and NOTICE for Apache-2.0); fonts may
  not be sold by themselves; Reserved Font Names must be respected when modifying. This is
  guidance, not legal advice.
- `@import` in the CSS export is a prototyping convenience. Production sites should self-host
  from the official repositories recorded in each font's metadata.

## Project layout

```
src/
  engine/            pure rules engine: types, taxonomy, fonts, tags, scoring,
                     scale, copy, palette, export, generation & filters
    data/            official metadata + curated editorial profiles
  hooks/             useFontLoader (single managed Google Fonts stylesheet)
  lib/               library/collection logic, history, storage, formatting,
                     token helpers, clipboard/download
  components/        Header, StudioView, SpecimenSheet, EditableText, SystemBar,
                     SystemRail, HierarchyLedger, ExploreView, LibraryView,
                     CompareView, FontInspector, ExportDialog, SaveMenu,
                     Overlay, Toasts
  styles/            base.css, app.css, specimen.css, overlays.css
  __tests__/         Vitest suites
scripts/             build-font-metadata.mjs (regenerates official metadata)
```

## Design notes

Warm bone paper `#F3EFE6`, ink `#151412`, muted `#6F6A60`, hairlines `#D7D0C2`, surface
`#FBF8F2`, signal vermilion `#F0522D`. Interface type is Inter; editorial headings use
Instrument Serif. Layouts are ruled and editorial — the specimen is always the largest, loudest
object on the page. Each generation chooses its own palette; those colours dress the specimen
sheet and preview card only.

## Testing

`npm.cmd test` runs 56 Vitest tests covering:

- catalogue integrity (52 fonts, licenses, source records, weights) and the compatible pool;
- weight normalization and score recomputation;
- determinism, validity of every system (tokens, supported weights, accent hygiene, tags),
  a 40-generation diversity run with a 20-pair recency window;
- filter sanitisation, OR/AND semantics, exact matching, threshold enforcement and relaxation;
- Google Fonts URL building, CSS/JSON export content, licensing notes and file names;
- library and collection operations, persistence sanitising, and history handling.

Playwright was used for end-to-end browser checks during development (keyboard shortcuts,
editable copy, overlays, export copy/download, mobile and tablet layouts, reload persistence).

## Known limits

- Scores and profiles are calibrated editorials judgements, intentionally transparent and
  bounded; treat the index as a comparison tool, not a verdict.
- `localStorage` only: clearing site data resets saved systems, collections and history.
- Prototype specimens depend on Google Fonts being reachable; exports document how to
  self-host.
- Metadata was verified on 20 December 2026. Re-run `npm.cmd run fonts` and the test suite if
  Google Fonts changes a family.
