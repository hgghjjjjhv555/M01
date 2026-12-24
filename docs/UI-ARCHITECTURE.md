# UI source layout and build contract

## Purpose

The Android-delivered app remains a single self-contained HTML file. The repository now has separate source files for the page markup, CSS blocks and JavaScript blocks, with a deterministic builder that inlines them back into the portable file.

This extraction preserves every original style/script block and its order. It is intentionally a structural change, not a visual redesign.

## Source of truth

- `src/ui/index.template.html`: page markup and resource insertion points.
- `src/ui/styles/`: the original CSS blocks, one source file per block.
- `src/ui/scripts/`: the original JavaScript blocks, one source file per block.
- `src/ui/manifest.json`: authoritative resource order, original HTML tag attributes and source paths.
- `tools/build-ui.mjs`: portable build and verification command.
- `MTG-ENDLESS-v13-UX-v14-Final.html`: generated standalone file to open on Android.

Do not alphabetize the manifest. CSS order affects the cascade, and JavaScript order affects initialization.

## Build

Requires Node.js 22 or later:

```sh
node tools/build-ui.mjs
node tools/build-ui.mjs --check
```

The output embeds all CSS and JavaScript. It does not add external `<link>` or `<script src>` dependencies, preserving the one-file/offline workflow and Android Downloads content-URI launch.

The check mode verifies all template tokens, parses each classic script without executing the app, checks for duplicate HTML IDs, and compares the generated output with the tracked standalone HTML. It is not a substitute for a Chrome Android visual/touch test.

## Current ownership map

- CSS 00-04: cascade declaration, foundations, responsive primitives, controls, theme and backgrounds.
- CSS 05-10: board foundation, icons, screen adjustments, touch behavior, duel presentation and orientation frame.
- CSS 11-13: control base, navigation/screen behavior, setup layout and motion.
- CSS 14: legacy consolidated override block. It is frozen for new work; it remains the largest source of overlapping selectors.
- CSS 15-16: later theme/control/camera/board overrides. These still need consolidation into component-owned rules.
- JavaScript 00-08: icons, pointer routing, navigation, catalogue, deck views, application state/actions, navigation listeners, duel presentation and orientation.
- JavaScript 09-10: custom control/language helpers and localization.

## Next refactor boundary

The next styling pass should retire overlapping declarations from CSS 14-16 and assign one owner to each component: settings switches and music, duel setup actions, duel shell, board geometry, opponent HUD, player HUD, and both hands. Shared size/spacing tokens and responsive layout rules should replace append-only overrides.

The next behavior pass should separate settings state, duel state/engine adapter, and view rendering while preserving existing events and persistent user data. No card/deck data migration is part of this extraction.

## Validation boundary

This extraction deliberately leaves the visual appearance unchanged. It does not claim the issues in the supplied Android screenshots are fixed. Chrome Android testing is still required in portrait and landscape, including bounding-box overlap checks and actual touch interaction checks, before the layout can be called fixed.
