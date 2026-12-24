# UI source layout and build contract

## Current verified state and consolidated roadmap — 24 December 2026

> This section is the authoritative current snapshot. Older r10 and r14–r30 records below are retained as history, not current measurements. The roadmap in this section supersedes earlier statements about what should be done next.

### Repository and branch baseline

- Repository: hgghjjjjhv555/M01. Active work branch: ui/group-editor-and-duel-polish.
- Current audited branch head: `7f891b2cda7207f46e0b6b3121be67a3eb2e3c47`. The application-source baseline remains the generated standalone sync `8dfb54c45fcc5939f7254ecc3b6d3e35773500c6`; subsequent commits consolidate documentation, make CI read-only, and correct the compact-rail tool's revision diagnostic rather than changing duel/UI runtime behavior.
- The branch is exactly 134 commits ahead of `main` and 0 behind it. The merge base is `main` at `62401e3fc66746d013bb882c9df48ef0c519634d`. The branch contains the main commit and its work on top; no merge into `main` was performed and no merge is authorized by this documentation.
- The original 130 branch-only commits were reviewed through their individual diffs in the initial audit. Four subsequent commits were then reviewed: `49f58a1` consolidates the audit findings into this document; `4496d89` deletes the temporary small plan file; `6f685c9` makes the workflow read-only and serialized; and `7f891b2` corrects the compact-rail diagnostic revision label. Generated-output synchronization commits were distinguished from source changes.
- The last application CSS/runtime cleanup in the original sequence is still the modal theme cleanup in `96eabb2786d9e02ad01ce2efb56feda0d1bd1e36`, followed by generated standalone sync `8dfb54c45fcc5939f7254ecc3b6d3e35773500c6`. The later changes are documentation/tooling/CI hardening, not new duel-engine features.

### What the branch contains now

The repository has one modular source system and one generated Android-delivery file. The manifest currently registers 22 ordered CSS assets and 11 ordered JavaScript assets (33 inline assets in the generated file). The source of truth is the template, manifest, source stylesheets/scripts and build tool; MTG-ENDLESS-v13-UX-v14-Final.html is generated output, not an independent source to edit by hand.

- Template: src/ui/index.template.html.
- Asset order and output destination: src/ui/manifest.json. Do not alphabetize it; CSS cascade order and JavaScript initialization order are behaviorally significant.
- CSS sources: src/ui/styles/00 through 21.
- JavaScript sources: src/ui/scripts/00 through 10.
- Builder/checker: tools/build-ui.mjs. Run node tools/build-ui.mjs to rebuild and node tools/build-ui.mjs --check to verify byte-for-byte output.
- Current standalone deliverable: MTG-ENDLESS-v13-UX-v14-Final.html.

No root server.js, package.json, package lock, or separate root index.html exists in the audited tree. The current standalone build does not require a new server or a second entry point. Do not create a competing 10+10 split or a second HTML entry point merely to increase modularity. If a development server or separate entry point becomes necessary later, design and test that requirement independently while preserving the standalone output.

### Current CSS ownership map

- CSS00 declares cascade layers. CSS01–CSS13 provide the foundation, responsive layout, controls, navigation, setup, touch and presentation rules.
- CSS14 (14-legacy-consolidated-overrides.css) remains the large legacy override block. It is smaller than the earlier snapshots but is not retired: latest verified size is 67,290 characters, 395 rules and 1,891 declarations, including 1,017 important declarations.
- CSS15 owns remaining theme/camera/board and duel HUD/layout corrections. CSS16 owns duel-board sizing.
- CSS17 owns the canonical component/theme correction layer, including settings switch and music-control geometry, setup life-point/Start ownership, reduced-motion handling and the surfaces moved out of CSS14. Keep the special layer-order behavior in mind: important declarations reverse cascade-layer priority.
- CSS18 owns the duel settings and exit-dialog card/row/action/select/volume presentation. CSS17 intentionally retains the nested switch and music-control geometry inside those rows.
- CSS19 owns the card-detail overlay panel, artwork/copy layout, theme and touch-sized close control. Duel HUD visibility while a detail sheet is open remains outside CSS19.
- CSS20 owns the compact-landscape setup character rail and the toast placement that keeps notifications clear of the Start action.
- CSS21 owns the custom-select shell, trigger, portalled listbox, options and selected markers. Filter-trigger base geometry remains in CSS13.
- JavaScript remains 11 ordered files: icons; pointer routing; navigation core; catalogue rendering; deck/character views; main application state/actions and in-app self-tests; navigation listeners; duel presentation; orientation controller; and the final custom-control/language helpers. Preserve order, shared globals, event ownership and persisted-state compatibility before moving code.

### Post-r30 work verified from commit diffs

The old validation history ends at r30. The following source/test work happened after that point and is part of the audited branch state:

1. The ownership audit was expanded to retain complete conflict and exact-repeat inventories, including CSS14-specific inventories, instead of only top-80 examples (14f8d2a0).
2. Canonical filter, HUD and home-action surfaces were moved from CSS14 to CSS17, then the filter-trigger theme surface was moved to CSS17 (5bf0ec24 and 93395e9b). The filter trigger geometry itself remains in CSS13.
3. Duel-header ownership checks were made context-aware so base rules and distinct @container rules are not incorrectly combined. The first check exposed this test-scoping defect; 839cccc9 corrected the ownership key to include the full container-condition path.
4. CSS14 cleanup removed advanced-filter and compact-layout duplicates, exact opponent-HUD duplicates, repeated catalog/portal surface declarations, and final repeated modal theme declarations (bda633dc, c36839d1, de3d2642 and 96eabb27). These commits remove declarations only where the later owner/context makes that safe; they do not prove that all remaining conflicts are defects.
5. The temporary 21-line plan-only commit (`0d30b0ff`) recorded the verified baseline, the fact that the standalone HTML is generated, the absence of a server requirement, the remaining CSS14 work and the intended verification order. Its useful decisions were consolidated into this architecture document, and the small plan file was removed in commit `4496d89`. This architecture document remains the single maintained UI status/roadmap document.
6. CI hardening in commit `6f685c9` adds a branch concurrency group, changes workflow permission to `contents: read`, removes the six automatic mutating refactor steps and generated-file commit/push step, and changes the builder step to `node tools/build-ui.mjs --check`. The workflow now validates committed content only. Commit `7f891b2` makes the compact-rail refactor script reuse one `m01-ui-20261224-r13` variable for both the template marker and printed diagnostic, removing the previous r13/r11 mismatch.

### Latest verified validation — GitHub Actions run #80

Run #80 (51655922661) ran on the audited head 0d30b0ff39a520e1d65ec5baa32159c120b53b85 and completed successfully. Its steps ran all six CSS refactor scripts, rebuilt the standalone HTML, verified the generated output, parsed the stylesheets, ran the ownership audit and ran the Chromium smoke suite.

- Build: 33 inline assets; standalone HTML was byte-for-byte current after generation.
- CSS parsing: all 22 stylesheets parsed successfully.
- Ownership result: selectors for custom selects, game-menu card, row and action surfaces were owned by their expected components/files.
- Latest ownership metrics: 231,009 total CSS characters; 1,658 rules; 7,457 declarations; 3,344 important declarations; zero unlayered rules; 7,067 selector/property groups; 234 conflicting groups; 143 exact repeated groups.
- The conflict and repeat totals are audit categories, not bug counts. They do not distinguish an intentional responsive, theme, state, media or container override from a harmful duplicate without examining its full cascade context and rendered effect.
- Chromium self-test result: pass. It included group/deck navigation, opening a group, new-group approval, custom group selection, a synthetic QA deck, select-all and delete cancel/confirm checks, life-point selection, portrait/landscape duel setup, the 844×390 compact-landscape rail and toast/Start non-overlap, duel board/mat/hand/HUD geometry, Dark/AMOLED surfaces, in-duel settings/exit dialog and card-detail open/close checks.
- Run artifact 17796496670 contains screenshots and the browser report. The artifact is short-lived and expires 31 December 2026; the workflow run page is the durable reference: https://github.com/hgghjjjjhv555/M01/actions/runs/51655922661.

Run history currently contains 80 workflow runs: 47 succeeded and 33 failed. The failures are historical iteration evidence, not 33 currently open defects. Several exposed real intermediate layout problems (including landscape mat/hand overlap and compact-rail sizing); others exposed test/runner issues (such as stale ownership expectations, missing container-context scoping, a self-test variable error, and a CDP long-press method that timed out). Later commits adjusted the implementation or corrected the test, and the latest run passed. The CDP long-press attempt in run #54 was replaced by a Playwright pointer hold in the passing run #55. Run #42 has no usable job detail in the retrieved Actions record, so its cause remains unknown and must not be guessed.

### What the passing tests do not prove

- The Chromium suite uses emulated mobile viewports and Playwright input. The long-press check uses a held Playwright pointer/mouse gesture, not a native Android touch-and-hold. This is not a physical Android hardware test.
- No physical-device verification has been recorded for native touch dispatch, scrolling, rotation/orientation locking, safe areas, screen sizes, or real-device rendering in portrait and landscape.
- The smoke suite is a UI regression suite, not an end-to-end game test. The audited tree does not contain a real duel-rules engine, card-effect engine, networking stack or AI opponent implementation. The standalone page itself describes those systems as outside this UI prototype.
- Deck import/export flows, persisted state after a full app/browser restart, recovery from interrupted writes and broader user-data compatibility are not established by the latest smoke run.
- The build tool checks template tokens, duplicate HTML IDs and generated-output equality; it parses classic JavaScript with new Function but does not execute application code. Runtime behavior coverage comes from the browser smoke/self-tests, not the builder.

### CI hardening and remaining reproducibility risks

The original audit found that the workflow mutated the branch and had no concurrency guard. This has now been corrected and tested:

- Commit `6f685c9` gives the workflow `contents: read` only, adds `concurrency.group: ui-validation-${{ github.ref }}` with `cancel-in-progress: false`, removes all six CSS refactor executions from CI, removes generated-output commit/push logic, and runs `node tools/build-ui.mjs --check` instead of rebuilding.
- The validator now checks only committed sources and their tracked standalone output. It does not rewrite CSS, template, manifest, docs, tests or HTML and cannot push to the branch.
- The workflow installs exact direct versions `playwright@1.66.1` and `postcss@8.5.35`. It still has no `package.json` or lock file; transitive dependency versions are therefore not fully frozen.
- The workflow still references `actions/checkout@v4`, `actions/setup-node@v4` and `actions/upload-artifact@v4` tags rather than immutable commit SHAs. Pinning action SHAs remains a supply-chain/reproducibility improvement.
- The six refactor scripts remain in the repository for deliberate, manually reviewed migrations; they are no longer run automatically during ordinary validation. Anyone intentionally running them must inspect the resulting diff, rebuild the standalone output and run the read-only checks before committing.
- Commit `7f891b2` fixes the compact-rail script's printed revision mismatch by using the same `m01-ui-20261224-r13` variable for its template update and JSON summary. Run #84 does not execute this migration script because migration scripts are intentionally excluded from CI; the correction is source-reviewed but the script's mutation behavior still needs a dedicated isolated test if this script is used again.

### Read-only CI validation records — 24 December 2026

- Run #83 (`51674204551`) on workflow commit `6f685c962edccfe8cb4f5fd922c96482055c8837` passed. The log shows 33 inline assets matched byte-for-byte, all 22 CSS stylesheets parsed, ownership audit passed, and Chromium self-test passed. There was no refactor step and no git push command.
- Run #84 (`51674248135`) on current head `7f891b2cda7207f46e0b6b3121be67a3eb2e3c47` also passed all nine workflow steps. It confirms the same 33-asset build check, 22 stylesheet parse, ownership report and Chromium smoke suite. Its audit metrics remain: 231,009 CSS characters, 1,658 rules, 7,457 declarations, 3,344 important declarations, zero unlayered rules, 234 conflict groups and 143 exact repeated groups.
- The two earlier runs #81 and #82 were both triggered by the two documentation commits before the workflow was hardened; both completed successfully. They did not move the branch beyond the commits that triggered them. The concurrency guard now ensures future runs on this ref are serialized rather than overlapping.
- Durable run references: https://github.com/hgghjjjjhv555/M01/actions/runs/51674204551 and https://github.com/hgghjjjjhv555/M01/actions/runs/51674248135.

### Completed, remaining and not-yet-proven

Completed and supported by the current source plus passing run #80: modular source extraction and ordered standalone builder; 22 CSS/11 JS asset manifest; the targeted component ownership moves through CSS21; current CSS parse/ownership checks; group/deck touch-navigation and delete-flow emulation; setup/duel portrait/landscape browser checks; compact landscape setup rail; theme/dialog/detail regression coverage; generated standalone output verified byte-for-byte.

Still incomplete: CSS14 remains 67,290 characters and has not been retired; the latest report still records 234 conflicting groups and 143 exact repeats needing contextual classification; some theme/board/HUD geometry is still distributed across CSS14–17; the workflow remains mutating and dependencies are unlocked; the compact refactor script has the stale revision label; physical Android validation is outstanding.

Not established by this branch: real game rules/card effects, AI, multiplayer/network services, comprehensive deck import/export verification, persistence after restart, or final product readiness. Do not describe the current UI smoke pass as proof of those systems.

### Roadmap from the audited state

1. **Protect the baseline and make CI predictable — core change completed.** Keep main untouched. The workflow is now read-only and serialized; direct Playwright/PostCSS versions are pinned; the compact-rail revision diagnostic mismatch is corrected. Remaining hardening is to add a project package manifest and lock (freezing transitive dependencies), pin GitHub Actions to immutable SHAs, and add a safe isolated execution check for the migration scripts if they remain in active use. Run #83 and #84 passed after the workflow change.
2. **Continue CSS14 reduction in small, evidence-backed batches.** Use the complete ownership report, not just aggregate counts. For each selector/property, record source file, layer, specificity, !important status, media/container condition and state selector; compare computed styles and screenshots in both themes and orientations. Transfer one component or property group at a time, add an assertion for its intended owner/context, then rebuild, parse, audit and run Chromium. Never delete a matching declaration solely because its text repeats. Keep CSS14 until its remaining declarations have known owners and verified behavior.
3. **Validate on actual Android hardware.** Test the generated standalone HTML on the intended phone(s), with real touch and long-press, nested scrolling, dropdown selection, orientation changes, safe areas, settings dialogs, card detail, group/deck workflows and both Dark/AMOLED themes. Record device/browser/version, viewport, screenshots and reproducible failures. Only then mark mobile layout/touch as physically verified.
4. **Add missing persistence and user-data coverage.** Test create/rename/delete/select group and deck, import/export, malformed import handling, app restart, and recovery without losing existing user data. Keep the synthetic QA deck isolated and confirm cleanup. Do not claim data safety based only on an in-session browser run.
5. **Define the real duel/runtime boundary before extending functionality.** The current branch is UI work. Before implementing game rules, card effects, AI or multiplayer, identify and integrate the intended engine/runtime and test real gameplay paths; do not simulate an engine success with UI-only tests.
6. **Reassess architecture and integration only after the above.** Decide from measured results whether CSS14 can be retired, whether JS responsibilities need further extraction, and whether any separate development entry point is genuinely needed. Keep the single-file Android output. Compare the finished branch to main and prepare a reviewable integration proposal only when explicitly requested; do not merge without the user's approval.

### Scope of the documentation update

The separate UI-CONSOLIDATION-PLAN.md duplicated these baseline facts and decisions. Its useful findings, execution order and limitations have been consolidated into this section. UI-ARCHITECTURE.md is now the single maintained UI architecture, validation history and roadmap reference. Older run-by-run sections below remain preserved as historical evidence.
## Purpose

The Android-delivered app remains a single self-contained HTML file. The repository now has separate source files for the page markup, CSS blocks and JavaScript blocks, with a deterministic builder that inlines them back into the portable file.

The first extraction preserved every original style/script block and its order. A subsequent targeted UI pass now also adjusts camera semantics, music/switch controls, duel fallback avatars, and hand-card sizing while retaining the single-file delivery output.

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

The output embeds all CSS and JavaScript. Keep the manifest ordered: CSS 17 deliberately follows legacy CSS 14–16 so same-layer important declarations can replace their earlier rules. It does not add external `<link>` or `<script src>` dependencies, preserving the one-file/offline workflow and Android Downloads content-URI launch.

The check mode verifies all template tokens, parses each classic script without executing the app, checks for duplicate HTML IDs, and compares the generated output with the tracked standalone HTML. The branch CI also parses every stylesheet, runs the in-app diagnostic suite in Chromium, and measures the duel board and HUD at portrait and landscape viewport sizes. This remains a browser smoke test, not a substitute for physical Android touch testing.

## r6 geometry refinement

Chromium r5 succeeded at both 390×844 portrait and 1280×720 landscape. The measured portrait mat projected about 6px beyond the viewport edges, and the landscape mat projected about 10px into the hand row. r6 scales only the portrait mat by 3%, lifts the landscape mat by 22px in stage padding, moving its centered projection up about 11px, and adds regression assertions for viewport containment and no mat/hand overlap.

## Compact landscape setup rail ownership extraction

`tools/refactor-compact-setup-rail-css.mjs` removes historical compact-landscape setup shell, opponent row, character track, character tile and portrait declarations from CSS14. `20-compact-setup-character-rail.css` becomes their single owner: a compact 78px opponent row/track, 70×68px character tiles, square 36px portraits and 8px names. The Start action is additionally required to remain at least 4px inside the viewport bottom. A real toast is also shown during the compact-landscape test; its rectangle must not intersect the Start action and it is positioned at the bottom-left instead of the bottom-center. Chromium validates this layout at 844×390 and confirms the LP choices and Start action remain separated.

## Card detail overlay ownership extraction

`tools/refactor-card-detail-css.mjs` moves card-detail overlay/panel/art/copy/close selectors and the `mtgDetailIn` keyframe from CSS14 into `19-card-detail-overlay.css`, while leaving duel HUD visibility rules in their original owner. CSS19 defines the responsive side-panel width/height, theme surfaces and a 44×44 close target. Chromium opens details in portrait and landscape, checks panel bounds and Dark/AMOLED colors, and closes the sheet by touch.

## Duel setup action ownership extraction

`tools/refactor-duel-setup-css.mjs` removes legacy setup-bottom, LP-panel, LP-choice, start-wrap and start-duel selector branches from CSS14/15. CSS17 is the sole final owner for the life-point selector and the Start action, including the neutral panel surface and hover state. Chromium now measures the LP panel and Start button in both 390×844 portrait and 1280×720 landscape before starting the duel.

## Duel settings dialog ownership extraction

`tools/refactor-game-settings-dialog-css.mjs` removes dialog-specific selector branches from CSS14 and CSS15, keeping unrelated selectors from mixed rules, then registers `18-game-settings-dialog.css` as the single owner for dialog shell, rows, actions, neutral surfaces, selects and the volume slider. CSS17 remains the sole owner for switch and circular music-control geometry. The Chromium suite now checks dialog bounds, Dark/AMOLED surfaces, exit confirmation and a real touch tap on the in-duel switch.

## Settings control ownership extraction

`tools/refactor-settings-control-css.mjs` removes switch/music selectors from CSS 14 and 15 and retains those controls in CSS 17 only. Mixed selector groups keep unrelated selectors. Reduced-motion behavior is re-declared in CSS 17. The workflow commits these source changes together with the rebuilt standalone HTML, then reruns browser checks.

## CSS ownership audit

`tests/ui-css-ownership.mjs` parses every manifest stylesheet and records selector/property ownership by file, cascade layer, and at-rule context. It reports conflicting values separately from exact repeated declarations, and uploads `artifacts/css-ownership-report.json`. The report is diagnostic: repeated selectors are not automatically deleted because responsive contexts, layer priority, and state selectors can make apparently duplicated declarations intentional.

## Automated validation

- `.github/workflows/ui-validation.yml` runs only on this working branch and on manual dispatch.
- `tests/ui-css-parse.mjs` parses each stylesheet listed in the manifest with PostCSS.
- `tests/ui-smoke.mjs` opens the generated standalone HTML in Chromium, runs the in-app diagnostics, and checks portrait/landscape geometry, HUD positions, settings control dimensions, and theme colors. It uploads screenshots as a short-lived workflow artifact.

## Current ownership map

- CSS 00-04: cascade declaration, foundations, responsive primitives, controls, theme and backgrounds.
- CSS 05-10: board foundation, icons, screen adjustments, touch behavior, duel presentation and orientation frame.
- CSS 11-13: control base, navigation/screen behavior, setup layout and motion.
- CSS 14: legacy consolidated override block. The switch/music control selectors are now retired from it; remaining declarations still need component-by-component consolidation.
- CSS 15-16: theme/camera/board overrides. CSS 15 no longer owns switch/music controls; board/camera and theme ownership still need consolidation.
- CSS 17: owner for settings switches and music controls, setup life-point/Start overrides, including touch target, visible track, icon geometry, and reduced-motion behavior.
- CSS 18: owner for the duel settings card, rows and actions; CSS17 retains switch geometry nested inside those rows.
- CSS 21: owner for custom-select shells, triggers, portalled listboxes, options, selected markers, theme and touch styling.
- JavaScript 00-08: icons, pointer routing, navigation, catalogue, deck views, application state/actions, navigation listeners, duel presentation and orientation.
- JavaScript 09-10: custom control/language helpers and localization.

## Changes already applied after extraction

- Camera choices are `20° / 25° / 30° / 35°`; the default is `25°`, and the CSS board tilt uses that same value directly. Previously saved values from the old `60°–75°` selector fall back to 25°.
- Settings switches use a single `42×24 CSS px` track/knob geometry in the general and in-duel settings views.
- Music is a circular `40×40 CSS px` icon-only button. The existing state renderer supplies a right-facing play triangle when off and two pause bars when on; the accessible label remains dynamic.
- Duel player/opponent avatars share a blue circular fallback (`#1D3558`) with a yellow generic bust (`#E8C369`) when no character image exists or its image fails to load.
- Player and opponent hand cards have larger responsive widths than the prior compact values.
- In landscape, the board stage now spans the full width and the bottom band shares its row between the player's HUD (left) and hand (right), instead of reserving two stacked rows. Portrait retains its separate stacked arrangement.
- Life-point choice remains state-driven: the setup choice updates `selectedLP`, duel start initializes both players from it, and both meters use the selected starting value as their denominator.

The r5 HUD selectors now enforce neutral charcoal in Dark and true black in AMOLED, even when a more specific legacy HUD rule was authored earlier. The latest palette audit found an additional source of teal: the legacy variables `--panel`, `--panel2`, `--line`, and the `--own/--green` control colors were still consumed by older buttons and HUD blocks. The component-fix layer now defines these values explicitly for both Dark and AMOLED and neutralizes interface chrome while leaving card art untouched. The first visible test showed that the previous overrides were in the wrong cascade layer: legacy `!important` rules were inside the first `base` layer, while attempted fixes were in the later `app-overrides` layer. Important cascade-layer priority reverses, so the old rules won. The dedicated `17-cascade-ownership-and-component-fixes.css` places the switch, music, gear, setup-order and landscape-layout repairs after the legacy rules in the same `base` layer. The landscape container query now covers app-frame heights up to 900px, not only 520px. It also gives the board-stage a viewport-relative minimum row height so the field cannot collapse into a narrow central strip when the player HUD and hand share the bottom band. The r4 delivery adds a viewport-relative minimum for the horizontal board-stage and completes neutral legacy theme tokens for both Dark and AMOLED. The r6 Chromium pass fixed three source-level issues: the setup dice now has an 88px transparent hit area while remaining icon-only, the new-deck primary action is excluded from neutral secondary-button overrides and stays white, and navigation/delete surfaces get explicit Dark/AMOLED backgrounds. The theme self-test now correctly treats the white new-deck button as a primary-action exception rather than demanding that it match secondary panels. These are targeted corrections, not the final arena redesign. Fine tuning board-stage proportions, HUD/hand overlap at real phone dimensions, and the full CSS de-duplication pass remain open.

## Historical static audit baseline — r10 snapshot

At the r10 source snapshot the manifest contains 20 CSS stylesheets and 11 JavaScript assets. The CSS ownership report parses 20 stylesheets: 233,528 characters, 1,693 rules, 7,739 declarations, and 3,548 `!important` declarations. The report now shows zero unlayered rules after placing the detail entrance keyframes inside the named `base` layer. CSS14 remains the largest legacy block at 83,587 characters, 507 rules, 2,439 declarations and 1,345 important declarations. The audit identifies 289 selector/property groups with differing values and 330 exact repeated groups; these are candidates, not defect counts, because state selectors and separate layers can be intentional. The settings-control, game-settings dialog, duel setup LP/start, and card-detail overlay ownership passes have all reduced the legacy file while preserving unrelated selector branches.

## Earlier refactor boundary — superseded by the current roadmap

The recommendations in this section were written before the later component-ownership work. Settings switches/music, duel setup actions, dialog surfaces, card-detail overlay, compact-landscape setup rail and custom-select components have since received targeted ownership migrations. The current remaining work, including CSS14 classification, physical Android validation, persistence coverage and runtime/engine boundaries, is listed in the authoritative roadmap at the start of this document. Do not use this historical paragraph as the current task list.

## Earlier validation boundary — retained as historical context

This note predates the r14–r30 ownership and smoke-test additions. The latest Chromium coverage and its precise limits are documented in the current verified state at the start of this document. Physical Android testing is still required before claiming real-device layout and touch verification.

## r14 component ownership and touch coverage

The new extraction pass is kept idempotent in `tools/refactor-custom-select-css.mjs` and runs before the standalone build:

- `18-game-settings-dialog.css` owns the duel settings card, rows and actions. CSS17 continues to own the switch geometry inside those rows.
- `21-custom-select-components.css` owns custom-select shells, triggers, portalled listboxes, options, selected markers and their theme/touch rules. Screen-specific layout remains with its containing screen unless it styles the custom-select component itself.
- CSS17 remains the final owner for setup life-point choices and the Start action; remaining LP/start selector branches are extracted from CSS14 into CSS17.
- Obsolete `.game-menu-row .toggle` scaling declarations are removed; CSS17 owns the switch hit box and track/knob geometry.

`tests/ui-css-ownership.mjs` now fails if the component selectors escape their designated owner files. The Chromium smoke flow uses actual touchscreen taps for opening the deck manager, opening a group, approving a new group, returning through back controls, opening/selecting a group dropdown option, selecting life points and starting the duel. Existing touchscreen checks for the in-duel switch and card-detail close control remain in place.

The expanded smoke path is Chromium device emulation, not a physical Android result. A real-device pass remains open for Android touch dispatch, dropdown scrolling, long-press selection, portrait/landscape behavior, and persistence after app restart.

## Historical source counts after the r15 manifest extension — not current

The manifest registers 22 CSS stylesheets and 11 JavaScript assets. The r10 numbers in the static audit section below remain historical and are not measurements of r15. A fresh CSS ownership artifact from the branch workflow is required before quoting current rule counts, conflict counts or CSS14 size.

## r15 base-layer game-menu ownership

The r15 ownership pass includes the original game-menu rules from CSS01 and CSS02, in addition to CSS11, CSS13, CSS14 and CSS17. Their selector groups are moved in manifest order into `18-game-settings-dialog.css`, preserving the original cascade order. The menu overlay backdrop remains in CSS01 because it is a separate overlay-shell component. Switch geometry remains in CSS17; obsolete `.game-menu-row .toggle` scale rules are removed rather than made part of the dialog surface owner.

The ownership assertion scans every manifest stylesheet and requires the game settings card, row surfaces, and action buttons to have CSS18 as their only owner. Nested switch selectors are excluded from row-surface ownership because CSS17 intentionally owns their geometry. The custom select listbox family remains exclusively in CSS21.

The workflow stages CSS01 and CSS02 because the extraction modifies those source files. The standalone output is rebuilt from the manifest after extraction. No user deck data or saved settings are migrated.

## Validation record — 24 December 2026

The r15 ownership extraction and expanded Chromium smoke flow passed GitHub Actions run `51503258186` on branch head `39d11dc7980ce1d360a46b8570e1f284e47d680e`:

- The five existing CSS refactor steps and the new custom-select/game-menu ownership step completed successfully.
- The standalone HTML rebuilt from the manifest; `node tools/build-ui.mjs --check` passed.
- All source stylesheets parsed successfully.
- The CSS ownership audit passed with custom-select components owned only by CSS21 and game-menu card/row/action surfaces owned only by CSS18. CSS17 intentionally retains nested switch geometry.
- Chromium portrait/landscape smoke tests passed, including touchscreen navigation into the deck manager, opening a group, approving a new group, back navigation, selecting a group through the portalled custom dropdown, life-point selection, starting the duel, the in-duel switch, and card-detail close control.

The r14 extraction reduced CSS14 from 81,377 to 73,761 characters (7,616 fewer, approximately 9.36%). The r15 extraction moved the remaining base game-menu selectors from CSS01/CSS02 into CSS18 and removed the obsolete game-menu-row toggle scaling rules. CSS14 contains no remaining selectors for the extracted custom-select family, game-menu card/row/action surfaces, or the setup LP/start component selectors.

The smoke run uses Chromium mobile/touch emulation. It is not a physical Android device test. Android testing remains open for hardware touch dispatch, scrolling/long-press behavior, portrait/landscape layout, and persistence after app restart.

## Validation record — 24 December 2026 (r16)

The r16 character-template geometry consolidation passed GitHub Actions run `51505680666` on source commit `609a9d10da2e07438a4962ef153db8216ae64f4d`. The workflow-generated standalone HTML sync is commit `d31a3256c7944d9ecf50cc5a63270b31687f1986`.

- All CSS refactor steps passed.
- The standalone HTML rebuilt from the manifest and `node tools/build-ui.mjs --check` passed.
- All 22 source stylesheets parsed; zero unlayered rules were found.
- The CSS ownership audit passed, including one-and-only-one CSS14 rule for each of the four character geometry selectors: the character-template tile, its artwork, the library tile, and its artwork.
- Chromium portrait and landscape tests passed. The test measured the rendered tile ratio (0.65:1), square image stage (1:1), and text placement below artwork in both the deck editor and character library, using touchscreen navigation to open and close the library.

The geometry cleanup merged the final 0.65:1 tile and 1:1 artwork values into the original component rules and removed two superseded override groups. CSS14 reduced from 73,761 to 72,466 characters (1,295 fewer), from 429 to 421 rules, and from 2,148 to 2,121 declarations. The full stylesheet audit changed from 270 to 258 conflicting selector/property groups and from 329 to 326 exact repeated groups; unlayered rules remain at zero.

The current CSS14 cleanup is partial, not a full rewrite. Other historical cascade conflicts remain and need to be separated into proven, obsolete, and intentional categories before any further removal. Chromium remains device emulation; physical Android validation is still outstanding.

## Validation record — 24 December 2026 (r17)

The r17 theme-token deduplication passed GitHub Actions run `51506349340` on source commit `6954b203acc596cfee7b95be483ba2653021b808`; the workflow then synchronized the standalone HTML in commit `017aadd919b9fe4301cc8d7ff35b89d8d21d6937`.

- All source CSS consolidation steps passed.
- Standalone HTML build and `node tools/build-ui.mjs --check` passed.
- All 22 stylesheets parsed; unlayered rules remain zero.
- CSS ownership assertions passed for CSS18/CSS21 components, character tile geometry, and root theme tokens.
- Chromium portrait/landscape and touchscreen smoke tests passed.

The duplicated standalone dark/AMOLED root-token blocks were removed from CSS14. `color-scheme:dark` now lives in the original root theme contract for both themes, with one definition per root token. The new audit assertion checks the root variables individually for both `html[data-theme="dark"]` and `html[data-theme="amoled"]`.

Compared with r16, CSS14 reduced from 72,466 to 71,742 characters (724 fewer), from 421 to 419 rules, and from 2,121 to 2,095 declarations. Across the 22 stylesheets, total size is 235,461 characters, 1,682 rules and 7,661 declarations; conflicting selector/property groups remain 258, exact repeated groups reduced from 326 to 299, and unlayered rules remain zero.

This pass only removes duplicate token declarations. It does not resolve the remaining 258 conflicting selector/property groups; several are intentional responsive/theme overrides and must be classified individually before further removal. Physical Android validation remains open; Chromium mobile/touch emulation is not a substitute for a hardware-device pass.


## Validation record — 24 December 2026 (r18–r19)

### r18 — deck tile cascade and touchscreen deletion flow

The deck-tile cascade cleanup is in source commit `c93d3e512d6e45ffea355be320a413766397f8c8`. It removes the earlier generic `.deck-tile`, `.deck-tile:hover`, and `.deck-tile.selected` declarations from the broad surface rules so the later canonical card-surface block is the only CSS14 owner. Library-item and character hover/selection rules remain intact. The ownership audit now requires exactly one CSS14 rule for each of these selectors: `#app .deck-tile`, `#app .deck-tile:hover`, `#app .deck-tile.selected`, `#app .library-item`, and `#app .character`.

Commit `b17643d1b5a5c958eaa071eef27ccaf35918f160` added touchscreen smoke coverage for the user-deck controls. GitHub Actions run `51613685433` passed all steps, including standalone build verification, all 22 CSS parses, ownership audit, and Chromium portrait/landscape. The touchscreen flow creates a synthetic `Chromium Touch QA` deck, selects all and clears selection, starts deletion of only the latest QA deck, cancels and verifies the group and selection remain, then confirms deletion and verifies the modal closes while the deck manager remains visible. It does not delete any pre-existing test fixture or user data.

### r19 — long-press pointer coverage

The first attempt used CDP `Input.dispatchTouchEvent`; run `51613916071` timed out waiting for the QA tile to become selected. The timeout occurred before the trash confirmation flow and does not demonstrate a delete-handler defect. The CDP method did not activate the pointer path in this runner, so it was removed from the test.

Commit `8bfaca387546a3d2ca3f5aa16096394965d92af8` replaced that attempt with a held Playwright pointer gesture over the same QA deck tile. Run `51614590271` passed all workflow steps, including Chromium portrait/landscape, deck long-press selection, select-all toggling, delete cancellation, and confirmed deletion.

Important limitation: the deck-manager button taps use Playwright's touchscreen input, but the long-press gesture currently uses Playwright's mouse/pointer input in a mobile viewport. This verifies the shared `PointerRouter` hold path, not a native Android touch-and-hold on physical hardware. Native Android long-press, scrolling, rotation, and persistence after app restart remain device-validation tasks.

### r18–r19 audit snapshot

From the generated `css-ownership-report.json` artifact of run `51614590271`:

- 22 stylesheets, 235,372 characters, 1,682 rules and 7,637 declarations (3,509 important declarations).
- Zero unlayered rules.
- 246 conflicting selector/property groups and 293 exact repeated groups. Compared with r17, this is 12 fewer conflict groups and 33 fewer exact-repeat groups.
- CSS14 is 71,653 characters, 419 rules and 2,071 declarations.
- One CSS14 owner rule for each of the five deck surface selectors listed above.
- One CSS14 rule for each of the four character geometry selectors (portrait tile 0.65:1; square artwork 1:1).
- All 48 tracked root-theme declarations across dark and AMOLED have a count of exactly one.
- Component ownership remains: custom selects in CSS21; game-menu card, row, and action surfaces in CSS18.

The remaining 246 conflict groups are not classified as defects. Some intentionally represent theme, orientation, or component-state overrides; they must be reviewed individually before any further deletion. The standalone HTML was regenerated from the manifest and its verification passed in both successful workflow runs.


## Validation record — 24 December 2026 (r20)

Commit `f4883d4020554edfac5ec237f8823c1dc4fdc985` removes the duplicate filter-trigger geometry rules from CSS14. The final layout rules (`.filter-trigger`, `.filter-trigger-icon`, and `.filter-count`) remain in CSS13; CSS01 continues to provide baseline component styles. CSS14 retains only the specific `.filter-trigger-icon .icon` glyph dimensions, which are not duplicated by CSS13. The ownership audit now verifies that CSS13 is present and CSS14 does not reintroduce these exact geometry selectors.

GitHub Actions run `51615483390` passed all steps: source consolidation, standalone HTML rebuild and verification, all 22 CSS parses, CSS ownership/repeat audit, and Chromium portrait/landscape.

The run's CSS audit reports 22 stylesheets, 235,278 characters, 1,679 rules, and 7,628 declarations (3,509 important). Unlayered rules remain zero. Conflicting selector/property groups decreased from 246 to 245 and exact repeated groups from 293 to 288. CSS14 is now 71,559 characters, 416 rules and 2,062 declarations — 94 characters, 3 rules and 9 declarations fewer than the preceding validated snapshot.

This is a targeted deduplication, not a blanket CSS reset. CSS01's baseline and CSS13's final filter layout remain separate cascade layers by design. Physical Android validation remains outstanding.


## Validation record — 24 December 2026 (r21)

Commit `19a8b43e9bf2f6242006001d1224bbf48c771be6` removes the second identical CSS14 surface rule for `#app .player-hud` and `#app .own-hud`. It does not alter opponent-HUD sizing, duel layout, or board geometry. The ownership audit now asserts exactly one CSS14 rule for each selector. GitHub Actions run `51616084608` passed the complete workflow, including the standalone rebuild/check, CSS parse and audit, and Chromium portrait/landscape tests.

The resulting audit snapshot: 22 stylesheets, 235,120 characters, 1,678 rules, 7,622 declarations, 3,503 important declarations, and zero unlayered rules. There are 245 conflicting selector/property groups and 288 exact repeated groups; those aggregate totals are unchanged from the previous validated snapshot, so the HUD cleanup is recorded as a source-level reduction rather than an aggregate conflict-count reduction. CSS14 is 71,401 characters, 415 rules and 2,056 declarations (158 fewer characters, one fewer rule and six fewer declarations than r20). The HUD owner checks report one rule each for `#app .player-hud` and `#app .own-hud`.

The workflow regenerated and verified the standalone `MTG-ENDLESS-v13-UX-v14-Final.html`. The repository's remaining conflicts still need individual review; no further broad selector deletion is implied by this pass.


## Validation record — 24 December 2026 (r22)

Commit `14f230a40bd8cb7aa241bd429cdd07e04fed6777` removed superseded generic surface declarations for `#app .filter-trigger` and `#app .catalog-category-tabs button`, leaving their later canonical theme surface rule as the single CSS14 owner. It also removed the earlier `#app #decks-screen #new-deck:hover` declaration because the later canonical hover rule sets the same white background. New assertions require exactly one CSS14 rule for each selector.

GitHub Actions run `51616819538` passed the complete workflow, including the standalone rebuild/check, all 22 CSS parses, CSS ownership audit, and Chromium portrait/landscape.

Audit snapshot: 22 stylesheets, 235,026 characters, 1,678 rules, 7,615 declarations, 3,496 important declarations, zero unlayered rules, 244 conflicting selector/property groups and 286 exact repeated groups. Compared with r21, this is one fewer conflict group and two fewer exact-repeat groups. CSS14 is 71,307 characters, 415 rules, 2,049 declarations and 1,169 important declarations (94 fewer characters, no rule-count change, and seven fewer declarations than r21).

This pass removes only declarations superseded later in the same CSS14 layer; the filter trigger's base geometry remains in CSS13, and the final theme surface styling remains in its canonical CSS14 rule. Standalone HTML was rebuilt and verified by the workflow.


## Validation record — 24 December 2026 (r23–r24)

### r23 — dark/AMOLED root background ownership

Source commit `6125c1f851968a99d4132b1f0c92dd0c4c451be7` deduplicates repeated dark/AMOLED background declarations in CSS14. The canonical `#app` and `body:has(#app[data-theme=...])` backgrounds remain in the root theme contract. Later repeated app/body background declarations were removed, while the separate `html:has(...)` fallback backgrounds were retained for the root-theme fallback path. A new ownership assertion checks exactly one CSS14 background declaration for each of six selectors (dark and AMOLED, each for #app/body/html). Workflow run `51617860124` passed the complete build, CSS audit and Chromium portrait/landscape validation.

Compared with r22, the r23 audit changed from 244 to 243 conflicting groups and from 286 to 283 exact repeated groups. CSS14 decreased from 71,307 to 71,128 characters, from 415 to 413 rules, and from 2,049 to 2,043 declarations. The complete stylesheet set reported 234,847 characters, 1,676 rules, 7,609 declarations, and zero unlayered rules.

### r24 — deck empty-state color/border ownership

Source commit `6da636e242aca614bfbcf3e73185ba3621d9955a` separates `#app .deck-empty-slot` border color from the broader deck heading color group. The text color is deliberately owned by the later muted-text declaration; the earlier main-text declaration was removed while the border-color declaration was retained as its own rule. The CSS ownership test now requires exactly one CSS14 `color` and one `border-color` declaration for that exact selector.

Workflow run `51618209395` passed all steps, including standalone rebuild/verification, all 22 CSS parses, ownership audit, and Chromium portrait/landscape.

The r24 audit reports 22 stylesheets, 234,897 characters, 1,677 rules, 7,608 declarations, 3,490 important declarations, zero unlayered rules, 242 conflicting selector/property groups and 283 exact repeated groups. Compared with r23, one conflict group was removed. CSS14 is 71,178 characters, 414 rules and 2,042 declarations. Its character/rule count increased slightly because the retained border declaration is now an explicit separate rule; this is an ownership clarity improvement, not a size reduction.

The six theme background ownership checks, one-rule deck-surface selectors, one-rule character geometry selectors, one-rule HUD surfaces, and component ownership checks continue to pass. The branch remains separate from `main`; no merge was performed.


## Validation record — 24 December 2026 (r25)

Commit `6969a5bbcc523c8de15095cac634f3fbe6c75c17` transfers the create-deck button's theme surface ownership to CSS17. CSS14 no longer sets the button's background, text color, or border color in either its normal or hover state; CSS17 is the only owner for those values. CSS14 retains exactly one shadow declaration for `#app #decks-screen #new-deck`, preserving the existing elevated appearance without competing with theme colors. The owner audit counts all properties separately for the normal and hover selectors and requires CSS17 count=1 / CSS14 count=0 for background, color, and border-color.

The first run `51619252507` exposed one stale assertion from r22 that still expected the hover selector in CSS14. The CSS implementation was not implicated: the ownership check failed before Chromium. That assertion was corrected in test-only commit `499c61aedd6442d2bf22d7cd578453f5d9496e0f`, and run `51619741912` passed every workflow step, including standalone HTML rebuild/verification, all stylesheet parses, ownership audit, and Chromium portrait/landscape.

The r25 audit reports 22 stylesheets, 234,853 characters, 1,677 rules, 7,599 declarations, 3,481 important declarations, zero unlayered rules, 240 conflicting selector/property groups, and 279 exact repeated groups. Compared with r24, this removes two conflict groups and four exact repeats. CSS14 is 71,134 characters, 414 rules, and 2,033 declarations (44 fewer characters and nine fewer declarations than r24). The report's `newDeckSurfaceCounts` confirms CSS14 owns only one box-shadow declaration and CSS17 owns each of the six theme surface declarations for normal/hover states.

The user's group creation button remains verified as white with dark text in the theme smoke checks. Standalone build and browser validation passed; no merge to main was performed.


## Validation record — 24 December 2026 (r26–r28)

### r26 — canonical active surfaces and HUD ownership

Commit `5bf0ec240b524b4045cd4b578b8cd4b90a8b6f2c` removed four superseded CSS14 rules for active filter/subfilter tabs, active duel phase, home-action icons, and generic player/own HUD surfaces. CSS17 already contains the later canonical rules for these exact selectors and values. The audit was changed to require CSS17 as the sole rule owner for all seven selectors and to reject a CSS14 duplicate. The initial source change passed all CSS/Chromium checks in run `51640313256`.

Audit snapshot from that run: 22 stylesheets, 234,305 characters, 1,673 rules, 7,580 declarations, 3,462 important declarations, zero unlayered rules, 237 conflicting selector/property groups, and 263 exact repeated groups. CSS14: 70,586 characters, 410 rules, 2,014 declarations, 1,135 important declarations; 137 conflict groups and 120 exact repeated groups.

### r27 — filter trigger theme surface ownership

Commit `93395e9b5986e116c3494af766d340d3c19001ee` removed `#app .filter-trigger` from the legacy CSS14 surface group. Its general background, text color and border now come from the canonical CSS17 neutral-chrome rule; the CSS14 `[aria-expanded="true"]` state remains because it is a separate expanded-state treatment. The owner assertion was moved from CSS14 to CSS17. Run `51640905515` passed the full build, CSS audit and Chromium portrait/landscape checks.

Audit snapshot: 22 stylesheets, 234,283 characters, 1,673 rules, 7,577 declarations, 3,459 important declarations, zero unlayered rules, 236 conflicts and 261 exact repeated groups. CSS14: 70,564 characters, 410 rules and 2,011 declarations. The conflict count decreased by one; exact repeats decreased by two.

### r28 — exact duel-header duplicates

Source commit `87222d4d7b303770dc24cc1d2535fd9ed81a3f3e` removes only declarations that were byte-for-byte equivalent in later source stylesheets:
- Base duel-top `display`, `grid-template-rows`, `align-items`, and `direction` now come from CSS15. The differing grid column width and gap declarations remain in CSS14.
- The duel gear's `padding`, `margin`, `background`, `border`, and `box-shadow` come from CSS17. Grid placement declarations remain in CSS14.
- The duel-turn-info placement, direction, minimum width and font size, plus the clock label's `display:none`, come from CSS15.

The first run `51641295760` failed in the new ownership test because its counter merged rules with different `@container` contexts. The failure exposed an assertion scoping issue, not a runtime style regression: a separate horizontal-container `align-items` declaration in CSS14 is intentionally retained. Test-only commit `839cccc9bc0c46fb721eb555613c759fd1bdeabf` made the ownership key include the full container-condition path. It does not remove that separate horizontal override. Run `51641961705` then passed every step, including Chromium portrait/landscape.

r28 audit snapshot: 22 stylesheets, 233,787 characters, 1,671 rules, 7,560 declarations, 3,442 important declarations, zero unlayered rules, 236 conflict groups and 244 exact repeated groups. CSS14: 70,068 characters, 408 rules, 1,994 declarations and 1,115 important declarations. Compared with r27, this removes 17 exact-repeat groups, two CSS14 rules, and 17 declarations; the number of conflicting groups is unchanged.

The duelCascadeOwnerCounts report records the owner file and container condition separately, so base-layout ownership assertions cannot mask retained horizontal-container rules. No merge to `main` was performed.


## Validation record — 24 December 2026 (r29–r30)

### r29 — advanced filters, transition and compact container ownership

Commit `bda633dceb4584a5d42589b481e743ad010c1552` removed legacy duplicate sizing declarations from advanced filter labels/selects and the duplicate `backface-visibility` property on `.screen.active`. It also removed exact compact-container duplicates for duel-top `flex-direction` and duel-bottom `justify-content`, keeping the remaining grid placement/alignment declarations. Dark/AMOLED delete-icon styling was split: CSS17 owns the theme background, color, background-image and box-shadow; CSS14 keeps the explicit one-pixel solid border so the icon's border width and style remain defined.

Run `51643274757` passed all workflow checks, including CSS ownership, generated standalone HTML verification, and Chromium portrait/landscape. Its audit reported 22 stylesheets, 233,693 characters, 1,672 rules, 7,546 declarations, 3,432 important declarations, zero unlayered rules, 235 conflict groups and 231 exact-repeat groups. CSS14 measured 69,974 characters, 409 rules, 1,980 declarations, 1,105 important declarations, 135 conflict groups and 88 exact-repeat groups.

### r30 — opponent HUD duplicate declarations

Commit `c36839d14f89b1738cccef6ca63e41731b04a56e` removed 20 exact duplicate declarations from CSS14's opponent HUD block. These included grid placement, min-width, margin and direction, avatar display/place-items, player-info grid setup, duplicated text display/line metrics, LP readout line/white-space/direction, HUD meter width/height, and context-orb justification. It deliberately kept different width/max-width, gaps, dimensions, padding, font sizing, border radius and meter positioning values, since those define distinct compact/landscape geometry.

Run `51643941395` passed every workflow step, including all CSS ownership assertions and Chromium portrait/landscape. The report now shows 22 stylesheets, 233,189 characters, 1,672 rules, 7,526 declarations, 3,412 important declarations, zero unlayered rules, 235 conflicting selector/property groups and 211 exact repeated groups. CSS14 is 69,470 characters, 409 rules, 1,960 declarations and 1,085 important declarations, with 135 conflict groups and 68 exact-repeat groups.

Compared with r29, r30 removed 504 characters and 20 declarations from CSS14, and reduced total exact repeated groups by 20; conflict groups were unchanged because this pass only removed identical values. The generated standalone HTML was rebuilt and verified by the workflow.
