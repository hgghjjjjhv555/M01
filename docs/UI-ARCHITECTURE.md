## Latest verified follow-up — Card action-sheet motion ownership moved to CSS19 (26 December 2026, Run #318)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `1ba131f263d0ab46cab0b5332e74b8068b5668fa`.
- Validation: [Run #318](https://github.com/hgghjjjjhv555/M01/actions/runs/51942680923) passed the complete workflow: standalone HTML equality (39 inline assets), all 28 stylesheet parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape touch-emulation tests and artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51942680923/artifacts/17910202334).
- The card action sheet in CSS19 already invokes `mtgActionSheetIn`; its sole keyframe definition had remained in CSS14. The definition was moved into CSS19's `app-overrides` layer. The animation declaration, duration, easing, fill mode, and all four `from/to` opacity/transform endpoint values remain unchanged. This is an ownership move only; no interaction behavior or visual timing was changed.
- CSS14 also contained an empty `#app[data-theme="dark"]` style-rule shell with no declarations. That no-op was removed. The nine empty style-rule shells naming duel HUD/arena selectors were intentionally preserved, as in the previous pass. The ownership audit now allows exactly those nine protected empty shells and rejects any other empty CSS14 style rule; the existing empty-at-rule guard remains active.
- The ownership test asserts the CSS19 action-sheet animation declaration and verifies the four keyframe endpoint declarations exist exactly once in CSS19's `app-overrides` layer. The generated standalone HTML was synchronized for both CSS14 and CSS19 and passed byte-for-byte build verification.
- Run #318 reports 28 stylesheets, 234,345 total CSS characters, 1,626 rules, 7,062 declarations, 3,247 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. CSS14 is now 14,294 characters, 65 rules, 309 declarations and 149 important declarations. CSS19 is 12,559 characters. The total stylesheet size decreases by 7 characters because the keyframe block was moved with equivalent content and one empty rule was removed.
- The remaining active CSS14 rules were reviewed. The root Dark/AMOLED theme tokens and portal-facing theme contract, shared `.glass` Dark/AMOLED skins, and duel HUD/arena presentation remain intentionally in CSS14: they span global theme inheritance or board presentation and are not safe page-component extraction candidates in this pass. No duel HUD or arena rule was moved, edited, or deleted.
- No JavaScript, template markup, control wiring, saved data, deck import/export behavior, duel HUD geometry, phase controls, arena geometry, card zones or board sizing changed. Chromium remains Playwright touch-emulation; physical Android-device QA is still outstanding.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No PR or merge was created.

## Latest verified follow-up — Empty CSS14 responsive placeholders removed (26 December 2026, Run #316)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `3196df8c633a103e7134235c8db9d51e5ce3277b`.
- Validation: [Run #316](https://github.com/hgghjjjjhv555/M01/actions/runs/51941075149) passed the complete workflow: standalone HTML equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeated-declaration audit, Chromium portrait/landscape tests and artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51941075149/artifacts/17909283486).
- Removed 24 truly empty `@media` / `@layer` placeholders from CSS14. They contained no declarations or nested rules and were remnants of earlier page-component moves; the layer/cascade declarations, breakpoints with actual content, and every active style rule were left unchanged. A new ownership-test guard rejects empty CSS14 at-rule placeholders from returning.
- Nine empty style-rule shells naming duel HUD / arena selectors were deliberately left untouched in this pass. They contain no declarations and have no computed effect; this cleanup did not edit or relocate any HUD, phase-control, board-stage, arena, card-zone or board-sizing declarations.
- The standalone HTML's embedded CSS14 was synchronized and passed byte-for-byte build verification.
- Run #316 reports 28 stylesheets, 234,352 total CSS characters, 1,627 rules, 7,062 declarations, 3,247 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. CSS14 is now 14,477 characters, 68 rules, 313 declarations and 149 important declarations. Compared with Run #314, the change removes 1,138 CSS characters with no change to declaration, rule, or conflict counts.
- No markup, JavaScript, saved data, deck import/export behavior, shared theme tokens, shared glass surfaces, duel HUD geometry, arena geometry or card zones changed. Chromium remains browser/touch emulation; physical Android-device QA is still outstanding.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No PR or merge was created.

## Previous verified follow-up — Generic icon-button ownership removed from CSS14 (26 December 2026, Run #314)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source cleanup commit: `29f7ea339a80444d7d47d935bfe6fef0815926b4`; ownership-test correction: `72ab146b97343c3357b5d6ac54cdba45b95dc46a`.
- Validation: [Run #314](https://github.com/hgghjjjjhv555/M01/actions/runs/51940697148) passed the complete workflow: generated standalone HTML equality (39 inline assets), all 28 stylesheet parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape touchscreen tests and artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51940697148/artifacts/17908709106).
- The source/template and all 11 application scripts were checked for live `.icon-btn` use. The generic CSS14 border-color override and generic graphite base surface (color, background, border and shadow), plus its redundant child-icon color/stroke rule, had no remaining live owner role: screen-header back controls are owned by CSS12; shared in-app chrome controls are owned by CSS17; the Deck Manager add button is owned by CSS23; the duel settings gear retains its dedicated CSS14 base styling. Overlay close buttons are portals outside `#app` and were never matched by these selectors.
- The generic hover rule was narrowed to `#app .duel-gear .icon-btn:hover`, preserving the existing graphite hover background, border and shadow for the duel settings gear only. CSS17 continues to own the normal neutral hover state for shared interface icon buttons. No button dimensions, touch targets, click handlers or navigation behavior changed.
- Ownership tests now reject the old generic CSS14 icon-button and icon-child selectors and assert the duel-gear hover values exactly once. Run #313 first failed at the ownership stage because three historical `css14DominatedCascadeContracts` snapshots still declared CSS14 as owner of the removed generic color/background/box-shadow. The standalone build and all 28 CSS parses had passed; Chromium was skipped because the ownership gate failed. Test-only commit `72ab146b97343c3357b5d6ac54cdba45b95dc46a` removed those obsolete snapshot entries while retaining the new no-regression guard. No CSS rollback was made; Run #314 then passed all steps.
- Run #314 reports 28 stylesheets, 235,490 total CSS characters, 1,627 rules, 7,062 declarations, 3,247 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. CSS14 is now 15,615 characters, 68 rules, 313 declarations and 149 important declarations.
- No markup, JavaScript, stored data, deck import/export flow, HUD geometry, phase controls, arena geometry, card zones or board sizing changed. Chromium results remain Playwright touch-emulation, not physical Android QA.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No PR or merge was created.

## Previous verified follow-up — Dark Settings audio surface ownership moved into CSS25 (26 December 2026, Run #311)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `09045768b952d7f75def36167ed255a6f2557672`.
- Validation: [Run #311](https://github.com/hgghjjjjhv555/M01/actions/runs/51939247320) passed the complete workflow: generated standalone HTML equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeated-declaration audit, Chromium portrait/landscape tests, and artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51939247320/artifacts/17907529723).
- The remaining Dark Settings rule in CSS14 grouped two selectors. The `#app[data-theme="dark"] .setting-row` branch was redundant for the Settings page: CSS25 already owns `#app #settings-screen .setting-row { background:transparent !important; }` in the same `app-overrides` layer, with higher ID specificity. That existing page rule therefore remains the sole row-surface owner.
- The `.settings-audio` branch could not simply be dropped: its old Dark selector was more specific than the base CSS25 selector. Its exact `transparent !important` behavior is now owned in CSS25 by the page-scoped selector `#app[data-theme="dark"] #settings-screen .settings-audio`. The template has this audio panel inside `#settings-screen`; the move preserves the visual value and priority while preventing the legacy global rule from owning a Settings-only surface.
- Ownership tests now require CSS14 to contain no Dark `.setting-row` / `.settings-audio` surface declarations, require the CSS25 row and Dark audio-panel owners exactly once with the expected value/layer/importance, and expect 84 CSS25 rules. The standalone HTML was synchronized and verified byte-for-byte.
- Run #311 reports 28 stylesheets, 235,901 total CSS characters, 1,630 rules, 7,069 declarations, 3,254 important declarations, zero unlayered rules, zero conflicting selector/property groups, and zero exact repeated groups. CSS14 is now 16,026 characters, 71 rules, 320 declarations and 156 important declarations.
- No JavaScript, template markup, control wiring, saved data, HUD, phase controls, arena geometry, card zones or board sizing changed in this pass. Chromium results are Playwright browser/touch emulation; physical Android-device QA remains outstanding.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — CSS14 shared panel ownership audit and test correction (26 December 2026, Run #309)

- Working branch: `ui/group-editor-and-duel-polish`.
- Test commit: `9df0893bc106ab36afb2c6280e9e2abecd6950b1`.
- Validation: [Run #309](https://github.com/hgghjjjjhv555/M01/actions/runs/51938109136) passed the complete workflow: standalone HTML equality (39 inline assets), all 28 CSS parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape smoke tests, and screenshot/report upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51938109136/artifacts/17907808361).
- Run #308 had passed the standalone build and all 28 CSS parses, then failed on one obsolete assertion in `css14ExactSingleContracts`: it still required `#app .player-info small { color }` to remain in CSS14. The rule had intentionally been removed; the opponent and own HUD secondary-text colors already have explicit CSS17 owners. The obsolete requirement was removed while keeping those explicit CSS17 ownership checks. No CSS, selector, markup, runtime behavior, or duel geometry was changed.
- **Shared glass panel ownership:** CSS01 owns the reusable `.glass` base surface (background, border, shadow and blur). CSS14 owns only its Dark and AMOLED theme skins and the corresponding global theme tokens. New exact-owner assertions protect the CSS01 base and CSS14 theme declarations, including their layer and `!important` status.
- **Setup life-point panel ownership:** the `.lp-panel` surface remains owned by CSS17, including neutral, Dark and AMOLED variants. New assertions prevent the panel surface from drifting into CSS14 or a page stylesheet.
- **Other panel/form boundaries:** shared search/input/textarea surfaces remain in CSS11; Setup opponent/player panels in CSS20; Deck Manager in CSS23; Character Library in CSS24; Settings page components in CSS25; Catalog surfaces in CSS26; the card/action overlay in CSS19; and the modal-backdrop shell in CSS27. Shared character-art primitives remain in CSS01.
- CSS14 itself was not edited. Its global theme contract and shared glass-panel theme skins remain in place. HUD, player identity, LP layout, phase control, arena geometry, card zones and board sizing were not changed in this pass.
- Run #309 reports 28 stylesheets, 235,847 total CSS characters, 1,630 rules, 7,070 declarations, 3,255 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- Chromium portrait/landscape checks passed. Physical Android-device QA remains outstanding; these results are browser touch-emulation only.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — CSS14 Setup themes and navigation ownership cleanup (26 December 2026, Runs #297–#306)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commits covered: `85e59edf869bcde628533b9e0bbf2223f25ec058` moves in-app primary-button surface into CSS11; `29243344170d36713e3e4392f266170ef429c336` moves shared search/text-entry surfaces into CSS11 and shared character-art primitives into CSS01; `eb63f8cc74c4d87dc6e3650ea81112f310377ad2` moves Dark/AMOLED Setup and Catalog theme surfaces into CSS20/CSS26; `83e799c79fe9b006dd5a155c8a067e26c1b2be15` moves the base screen-header back-button rules into CSS12; `045ab951354ebeb426848524ac70cac385af6eb0` corrects the remaining back-button owner references in the tests; `c0e03cd76bb5588894e2b2a2c04fa7f20811f5a6` removes the last back-button selector branch from the grouped CSS14 icon rule; `4633298022129b1f3d722fb34df4f1e182814426` removes the duplicate Dark Setup opponent-panel background from CSS14.
- Documentation-only [Run #297](https://github.com/hgghjjjjhv555/M01/actions/runs/51903492325) passed after the preceding #292–#296 record.
- Documentation commit `d0c93ead533405f6cda8a8b371b3ce6f19938b9d` recorded the #297–#304 implementation and failure/fix history; [Run #305](https://github.com/hgghjjjjhv555/M01/actions/runs/51905351710) passed the complete workflow on that documentation update.
- Test-only commit `0194e2346a2e51b312e6b10a64e04b4afa6b5786` corrected the back-button ownership failure message to print the actual CSS12 owner counter. It did not change CSS, selectors or ownership behavior. [Run #306](https://github.com/hgghjjjjhv555/M01/actions/runs/51905562142) passed the complete workflow, including Chromium portrait/landscape and report upload.
- **Primary action ownership:** Run #298 moved the in-app `#app .btn.primary` normal and hover surfaces from CSS14 into CSS11, preserving the #f4f5f6 fill, no gradient, dark text, white border, shadow and white hover. CSS14 retains no primary-button surface rule.
- **Shared forms and art:** Run #299 moved search/input/textarea surface declarations into CSS11 and `.character-art-slot`, its image and monogram primitives into CSS01. Exact values and importance were preserved; tests require the new owners and reject a return to CSS14.
- **Setup and Catalog theme ownership:** the Dark/AMOLED selection-bar and filter-drawer surfaces moved to CSS26; Dark/AMOLED `.opponent-panel`, `.selected-opponent-card` and `.you-panel` surfaces moved to CSS20. A first attempt in [Run #300](https://github.com/hgghjjjjhv555/M01/actions/runs/51904192672) failed because the Dark `.opponent-panel` declaration was mistakenly left in CSS14 while the new test already required CSS20. The CSS20 owner itself was already present with the same value. Commit `4633298022129b1f3d722fb34df4f1e182814426` subsequently removed that duplicate from CSS14; [Run #304](https://github.com/hgghjjjjhv555/M01/actions/runs/51905086874) confirms the final ownership state.
- **Back-button navigation ownership:** the shared screen-header back-button base surface, dimensions, focus outline, icon color/stroke and reduced-motion transition moved from CSS14 into CSS12. Runs #301–#303 surfaced stale audit expectations in sequence: #301 still assigned most of the base declarations to CSS14; #302 corrected six owner-file references but the generic CSS14 icon-border group still included the back-button selectors; #303 failed because the separate Dark Setup opponent rule remained in CSS14. The follow-up commits corrected the test owner references, separated the back-button selectors from the generic icon-button rule, and removed the final Dark Setup duplicate. The generic `.icon-btn:not(.add-deck-icon)` border treatment remains in CSS14 for other icon buttons; only the back-button branches were removed.
- [Run #298](https://github.com/hgghjjjjhv555/M01/actions/runs/51903659184), [Run #299](https://github.com/hgghjjjjhv555/M01/actions/runs/51903956278), and [Run #304](https://github.com/hgghjjjjhv555/M01/actions/runs/51905086874) passed the complete workflow, including standalone HTML equality (39 inline assets), all 28 CSS parses, ownership audit, Chromium portrait/landscape and report upload.
- Run #304 reports 28 stylesheets, 235,911 total CSS characters, 1,631 rules, 7,071 selector-expanded declarations and 3,256 important declarations. Unlayered rules, conflicting selector/property groups and exact repeated groups are all zero.
- CSS14 is now 16,208 characters, 73 rules, 323 declarations and 159 important declarations. Compared with Run #299, this is a reduction of 1,479 characters, six rules and 61 selector-expanded declarations (61 important).
- The standalone HTML was synchronized with CSS01/CSS11/CSS12/CSS14/CSS20/CSS26 and passed byte-for-byte verification. No JavaScript, DOM markup, deck import/export behavior or duel/arena geometry changed.
- Physical Android-device QA remains outstanding; Chromium is touch-emulation, not a real-device test. `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — CSS14 portal, Setup, Character Library and home-action ownership (26 December 2026, Runs #292–#296)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commits: `1a8ad0e3c0d094ad6c352986c03bb6d3ad1a43a6` removes unreachable overlay selectors; `0da5ffdb6c5d2ff735bd4960632e427eac092436` moves live Setup panel surfaces into CSS20; `8aeebf963452ac772cfc3c901164d526cf535b28` moves the Character Library create action into CSS24; `6d6fef43d379c420fa6e9c9f5b991f1290846bca` removes a superseded home-action border override. Test-only correction: `f39edaca7ff126c50d0d98d8e1a17169262944ac`.
- **Portal surfaces:** `#action-overlay`, `#detail-overlay` and `#modal-backdrop` are siblings of `#app`. The unreachable CSS14 selectors `#app .sheet`, `#app .detail-panel`, `#app .modal-card` and `#app[data-theme="amoled"] .modal-card` were removed. CSS19 continues to own the action sheet and card-detail panel; CSS27 owns the modal-backdrop card.
- [Run #292](https://github.com/hgghjjjjhv555/M01/actions/runs/51902382617) passed standalone build and CSS parsing, then stopped in the ownership test because the new test expected the Detail Overlay's Dark/AMOLED background rules in `app-overrides`; CSS19 correctly places those rules in `base`. Test-only commit `f39edaca7ff126c50d0d98d8e1a17169262944ac` corrected the layer expectations. [Run #293](https://github.com/hgghjjjjhv555/M01/actions/runs/51902614850) then passed the complete workflow.
- **Setup panels:** the live `.you-panel` and `.opponent-panel` surfaces moved from CSS14 into CSS20. The player panel retains its neutral `--surface-1` background, `--surface-border` border, shadow and disabled backdrop filters. The opponent panel retains its transparent surface, zero border/shadow and disabled backdrop filters, with `--text-main` text. Ownership tests require CSS20 for these values and reject the legacy CSS14 selectors.
- The names `.deck-summary`, `.deck-overview-card` and `.active-deck-panel` were removed from the CSS14 group as unused legacy selectors, not transferred to another file: none appears in the current template, the 11 application scripts, UI smoke tests or CSS23.
- [Run #294](https://github.com/hgghjjjjhv555/M01/actions/runs/51902708157) passed the full workflow after the Setup panel migration.
- **Character Library create action:** the normal and hover surfaces for `#new-character-deck` moved into CSS24 under `#app #character-library-screen`. CSS14 retains the general `.btn.primary` fallback. The button keeps its dark text, pale-white surface, white border, shadow and white hover fill; no event handler, DOM structure or deck-creation behavior changed. Ownership tests reject the old CSS14 selectors and assert all five CSS24 declarations.
- [Run #295](https://github.com/hgghjjjjhv555/M01/actions/runs/51903018893) passed standalone HTML equality (39 inline assets), all 28 CSS parses, ownership/repeated-declaration audit, Chromium portrait/landscape and screenshot/report upload.
- **Home match action:** CSS14's `#app .match-action { border-color:var(--surface-border-strong) !important; }` was removed because CSS12 already owns the more-specific `#home-screen .home-nav .home-action` border-color (`transparent`). The new assertion requires CSS12 and prevents the legacy override from returning. Button text, background, size and navigation action were not changed.
- [Run #296](https://github.com/hgghjjjjhv555/M01/actions/runs/51903227812) passed the complete workflow, including Chromium portrait/landscape and report upload.
- Run #296 reports 28 stylesheets, 234,886 total CSS characters, 1,629 rules, 7,072 selector-expanded declarations and 3,257 important declarations. Unlayered rules, conflicting selector/property groups and exact repeated groups are all zero.
- CSS14 is now 18,633 characters, 85 rules, 417 declarations and 234 important declarations. Compared with Run #295, this removes 77 characters, one rule and one declaration (important).
- The standalone HTML was synchronized with the CSS14/CSS12/CSS20/CSS24 changes and passed byte-for-byte verification. Physical Android-device QA remains outstanding; Chromium results are touch-emulation, not a device test.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — CSS14 theme ownership and obsolete-state cleanup (26 December 2026, Runs #283–#289)

- Working branch: `ui/group-editor-and-duel-polish`.
- Documentation commit: `d5b25266201cf782c4d9a2fe743ac03f9d9998ad`; [Run #290](https://github.com/hgghjjjjhv555/M01/actions/runs/51898685499) passed the complete workflow on this documentation update, including standalone HTML equality, all 28 CSS parses, ownership audit, Chromium portrait/landscape and report upload.
- Source changes covered by this record:
  - `c89cc86f0dc54d9a642cd4e0eb50a44a35c5c76f` removes the Settings-only `#app .setting-row small` branch from CSS14. CSS25 already owns the more-specific Settings text color, and the ownership audit now prevents the shared CSS14 selector from returning.
  - `e1f2db173943897862b86c41702863b3c1a2b30d` moves the shared focus-ring `outline-color` from CSS14 to CSS17 under `app-overrides`. CSS08 remains the owner of the actual focus outline and offset; selector, theme token and `!important` behavior are unchanged.
  - `18e72b8e6f5f59c8bf4baceb3a9a8da10b9eab04` removes the generic active/inactive filter-tab surfaces from CSS14 while retaining the CSS14 dice selector at that point. CSS17 already owns the neutral active/inactive tab states; ownership checks require the CSS17 values and preserve the three dice-surface declarations until the subsequent Setup-specific review.
  - `93f54cea76812784199edf5b8c031d86b388e9a6` removes the old normal-priority AMOLED inactive-tab background fallback. CSS17's more-specific important state declarations already win the cascade, so the fallback could not change the rendered color.
  - `e30f482dc9867756e9937efab4fd9c991abed99c` removes the generic `#app .dice-btn` surface rule from CSS14. The only template instance is the Setup random-opponent control, whose transparent surface, text color and zero border are already owned by the stronger CSS20 `#app #setup-screen .opponent-row .dice-btn` rule. No button behavior, animation or sizing changed.
  - `2c44d8b8d7e4c7467d7ec13ac7fe2248247be93d` removes the obsolete `.catalog-card.added` and `::after` rules. The current Catalog renderer creates `.catalog-card` and toggles `.is-selected`; the 11 application scripts, template and test files contain no use of the old `.added` state. The live selected-card surface remains owned by CSS11.
- Validation history is retained rather than hidden:
  - Run #282 stopped at the ownership test after the build and stylesheet parsing passed; a malformed arrow in the new Settings leak guard prevented Node from parsing the test file. Test-only commit `3b59370906765b01b0928419b21b14d2b76ccc4c` corrected that syntax, and [Run #283](https://github.com/hgghjjjjhv555/M01/actions/runs/51897084207) passed the complete workflow.
  - [Run #284](https://github.com/hgghjjjjhv555/M01/actions/runs/51897286693) passed after the focus-ring owner move.
  - [Run #285](https://github.com/hgghjjjjhv555/M01/actions/runs/51897519057) passed after the filter-tab selector split.
  - [Run #286](https://github.com/hgghjjjjhv555/M01/actions/runs/51897733634) passed after removing the ineffective AMOLED fallback.
  - Run #287 reached the ownership audit but failed because two stale test assertions still expected the removed dice background and border in CSS14. Test-only commit `81201978622f67b24af9e59d2f24a7c9b389b241` removed those assertions and retained the CSS20 owner checks; [Run #288](https://github.com/hgghjjjjhv555/M01/actions/runs/51898173727) passed the complete workflow.
  - [Run #289](https://github.com/hgghjjjjhv555/M01/actions/runs/51898386421) passed on the catalog dead-state removal commit, including standalone build equality, all 28 CSS parses, ownership/repeated-declaration audit, Chromium portrait/landscape tests and artifact upload.
- Run #289 reports 28 stylesheets, 234,766 total CSS characters, 1,629 rules, 7,119 selector-expanded declarations and 3,304 important declarations. Unlayered rules, conflicting selector/property groups and exact repeated groups are all zero.
- CSS14 decreased from the Run #280 baseline of 19,872 characters, 92 rules, 494 declarations and 309 important declarations to 19,214 characters, 87 rules, 476 declarations and 293 important declarations. This is a net reduction of 658 characters, five rules and 18 declarations (16 important).
- The generated standalone HTML was synchronized with each CSS14/CSS17 source change and passed byte-for-byte builder verification. No JavaScript, DOM markup, stored state, import/export flow, Settings behavior, or duel/arena CSS was modified by these follow-ups.
- The current CSS14 boundary remains deliberate: its root theme tokens and genuinely shared panel/form surfaces stay cross-cutting; duel HUD, phase control, card zones and arena rules remain untouched. Physical Android-device QA remains outstanding; Chromium results are touch-emulation, not a device test.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Catalog and Settings group surfaces moved into page owners (26 December 2026, Runs #278–#280)

- Working branch: `ui/group-editor-and-duel-polish`.
- Catalog surface migration: `5a0501fb4a7c9030a23f78081e89424d04e88c14`; Catalog ownership-test corrections: `125f4c9093da44dfcf9933cac09d3e3ae168766b` and `6437a8e101d6dc6bd9364aa0c2420c5978803648`.
- Settings group migration: `fa7bf8602689412977e8ab392f0ef90ed366ac3c`; final ownership-test syntax correction: `15ee12f5ee77033efbeac6f7812540e5319be482`.
- Validation: [Run #278](https://github.com/hgghjjjjhv555/M01/actions/runs/51894437211) passed the complete workflow after the Catalog migration. [Run #280](https://github.com/hgghjjjjhv555/M01/actions/runs/51894704465) passed again after the Settings migration: standalone build equality (39 inline assets), all 28 source stylesheet parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape smoke tests and screenshot/report upload. Run #280 artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51894704465/artifacts/17890727611).
- Catalog ownership: page-specific surfaces for `.catalog-selection-bar`, `.catalog-filter-drawer`, `.catalog-target-pill`, `.catalog-category-tabs button`, `.catalog-meta` and `.catalog-advanced-filters label span` moved from CSS14 into CSS26. Original selector specificity, `@layer app-overrides`, values and `!important` behavior were preserved. Two stale, currently unused selectors (`.catalog-panel` and `.filter-popover`) were removed from those grouped declarations. CSS26 now has 15 rules and 2,773 characters; the ownership audit rejects these rules returning to CSS14 and checks the 20 moved declarations.
- Settings ownership: four `.settings-group` / `.settings-group-title` base and AMOLED border rules moved from CSS14 into CSS25. The template confirms these classes are used within the Settings screen. Original selectors, values, layer and importance were preserved; CSS25's later short-landscape title-margin override remains later in the cascade. CSS25 now has 83 rules and 9,788 characters; the ownership audit rejects these selectors returning to CSS14 and checks all moved properties.
- Run #279 exposed a malformed JavaScript test prefix in the new Settings leak guard; the CSS build and parsing passed, but the ownership test could not parse. Commit `15ee12f5ee77033efbeac6f7812540e5319be482` repaired only that test syntax. Run #280 then passed the full workflow; no application CSS rollback was needed.
- CSS14 decreased from 20,305 to 19,872 characters (−433), from 96 to 92 rules, from 507 to 494 declarations and from 310 to 309 important declarations. The reduction combines the Catalog and Settings group extractions.
- Run #280 reports 28 stylesheets, 235,256 total CSS characters, 1,633 rules, 7,136 selector-expanded declarations, 3,319 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- The standalone HTML was synchronized with CSS14/CSS25/CSS26 and passed byte-for-byte builder verification. No JavaScript, DOM markup, stored data, deck import/export behavior or duel-board rules changed.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Setup page shell and back-control ownership moved into CSS13 (26 December 2026, Run #274)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `0f0e60c399100def5852d34ad82a94755a139d98`.
- Validation: [GitHub Actions Run #274](https://github.com/hgghjjjjhv555/M01/actions/runs/51893316357) passed the complete workflow: standalone build equality (39 inline assets), all 28 source stylesheet parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape smoke tests, and screenshot/report upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51893316357/artifacts/17890072411).
- The Setup screen's `#setup-screen.screen` scroll owner and `#setup-screen .setup-shell` sizing/overflow declarations moved from CSS14 to CSS13 under the same `@layer app-overrides` context, with the original values and `!important` flags preserved. The Setup back-icon `color:inherit` / `stroke:currentColor` rule also moved to CSS13.
- The older CSS14 Dark/AMOLED Setup back-button rules were removed because CSS17 already owns the more-specific `button[data-back].icon-btn` theme surfaces for both themes. Ownership assertions now require those CSS17 declarations and reject the old CSS14 selectors.
- CSS14 decreased from 21,910 to 20,917 characters (−993), from 104 to 99 rules, from 558 to 539 declarations and from 361 to 342 important declarations. CSS13 increased from 10,087 to 10,631 characters (+544), from 84 to 89 rules and from 240 to 289 important declarations.
- Run #274 reports 28 stylesheets, 235,017 total CSS characters, 1,633 rules, 7,148 selector-expanded declarations, 3,331 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- The standalone HTML was synchronized with CSS13/CSS14 and passed byte-for-byte builder verification. No JavaScript, DOM markup, stored data, deck import/export behavior or duel-board geometry changed.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Shared character-art and card surfaces moved to component owners (26 December 2026, Runs #271–#272)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source migration commit: `0c48ee012dc054b78e7c13a0491f3059295e3c11`. Ownership-test follow-up: `92d9ab866ad6d17be73446bd434a4e674896597d`.
- Validation: [Run #272](https://github.com/hgghjjjjhv555/M01/actions/runs/51892969813) passed the complete workflow on the current branch head: standalone build equality (39 inline assets), all 28 source stylesheet parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape smoke coverage, and screenshot/report upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51892969813/artifacts/17890073752).
- Run #271 initially passed the standalone build and all 28 CSS parses, then exposed a stale assertion that still expected the generic `#app .library-item` surface to remain in CSS14. The ownership test was corrected to require one Setup card owner in CSS20 and one Character Library owner in CSS24; no application CSS was rolled back. Run #272 then passed the ownership audit and Chromium checks.
- Shared presentation rules were separated by their actual use: Deck Manager template/saved-deck art surfaces are owned by CSS23; Setup opponent cards, portraits and secondary labels are owned by CSS20; Character Library card base/hover/secondary-label surfaces are owned by CSS24. CSS14 no longer owns the generic `.library-item`, `.character`, `.character-deck`, `.character-portrait` or `.deck-tile-art` surfaces.
- CSS14 decreased from 22,798 to 21,910 characters (−888), from 108 to 104 rules, from 592 to 558 declarations and from 395 to 361 important declarations. The values, border/hover behavior and neutral theme tokens were preserved in component-specific rules. The CSS23 header comment was corrected to match the actual manifest order.
- Ownership tests now reject these shared selectors returning to CSS14 and assert the exact owner and surface values in CSS20, CSS23 and CSS24. The generated standalone HTML was synchronized with all four changed CSS assets and the builder verified it byte-for-byte.
- Run #272 reports 28 stylesheets, 235,466 total CSS characters, 1,635 rules, 7,158 selector-expanded declarations, 3,341 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- No JavaScript, DOM markup, stored data, deck import/export behavior or duel-board rules changed. CSS14 remains a legacy file for cross-cutting theme, catalog, shared panel and duel/arena rules; it is not retired.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

# UI source layout and build contract

## Previous verified follow-up — Neutral fallback states for active filters and toggles (26 December 2026, Run #269)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `d58a531924e7f3faa359c4f4c828f212597c074a`.
- Validation: [GitHub Actions Run #269](https://github.com/hgghjjjjhv555/M01/actions/runs/51892196824) passed the complete workflow: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage and screenshot/report upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51892196824/artifacts/17889927286).
- Consistency correction: the lower-priority CSS11 fallback for active filter/subfilter tabs still specified a mint fill and shadow, and the fallback `.toggle.on` state still specified mint track/knob values. CSS17 already supplies higher-priority neutral surfaces for the actual Settings/Game Settings switches and active filter tabs in the application; CSS11 is now aligned with those canonical surfaces so an older green fallback cannot reappear on a component that does not receive the stronger page-specific selector.
- CSS11 now uses `#f2f3f4` with `#111315` text and no shadow for active filter/subfilter tab fallbacks, and neutral graphite values (`#30373d`, `#596168`, `#46515a`) for the `toggle.on` fallback track, border and knob. No toggle geometry, state wiring, transition, accessibility attribute or application behavior changed.
- Seven exact-owner assertions were added for the fallback declarations in CSS11. The old mint fallback values `#a5d5ce`, `#d8f4ee`, `#e8f4f2`, `#bde6df22` and `#15323a` no longer appear in CSS11.
- Run #269 reports 28 stylesheets, 234,962 total CSS characters, 1,634 rules, 7,171 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. The declaration count is unchanged from Run #267; only fallback values changed. Standalone HTML and CSS11 were synchronized byte-for-byte.
- No JavaScript, DOM markup, stored data, imports/exports or duel-board styles changed. Chromium checks are Playwright emulation, not physical Android QA or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Neutral interface controls and Deck Manager import button (26 December 2026, Runs #264–#267)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commits: `4a0a6d9c861b74fc475181162b908980b6a9c0a1` standardized the primary action surface; `0806c9caee1a85146f7e461de18a7962f9257afd` standardized the selected Card Catalog marker; `1db446dfffb775d9a90d559281cd048e4703d9c7` normalized the Deck Manager YDK import icon button.
- Validation: [Run #264](https://github.com/hgghjjjjhv555/M01/actions/runs/51890370837), [Run #266](https://github.com/hgghjjjjhv555/M01/actions/runs/51891005530), and [Run #267](https://github.com/hgghjjjjhv555/M01/actions/runs/51891463903) passed the complete validation workflow. The documentation-only Run #265 also passed. The workflows verified the standalone build (39 inline assets), all 28 source stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage, and screenshot/report upload. Run #267 artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51891463903/artifacts/17890082324).
- Primary actions: CSS11 no longer gives every `.btn.pill` a pale mint gradient. `.btn.primary` alone now owns a flat white surface, dark text and white border; its existing rounded shape, sizing, transitions, shadows, focus behavior and actions remain unchanged. Non-primary pills retain the neutral `--surface-2` surface and shared hover treatment from CSS17.
- Selected Catalog cards: the checkmark badge and outline for the live `.catalog-card.is-selected` state changed from pale green to neutral white/gray. The state continues to be added/toggled by the existing Catalog selection behavior; no selection or save logic changed.
- Deck Manager import action: the `.add-deck-icon` YDK import button retains its circular shape and 40×40 sizing, but its mint gradient and fixed green text color were removed. CSS17 now includes it in the shared neutral icon-button surface selector; `.deck-add-button` remains excluded because it has its own white/Dark/AMOLED treatment in CSS23. Its import action and markup are unchanged.
- Ownership tests now assert primary-button fill/text/border, non-primary pill surface, selected-card marker/outline, and all five neutral import-icon properties. The test suite therefore prevents the old mint colors or the old import-button exclusion from returning silently.
- Run #267 reports 28 stylesheets, 234,978 total CSS characters, 1,634 rules, 7,171 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. The reduction from Run #264's 7,174 declarations is the removal of three redundant mint surface declarations from the import icon; no CSS rule was added or deleted by these changes.
- No JavaScript, DOM markup, stored data, deck import/export handling, card-selection behavior or duel-board styling changed. The standalone `MTG-ENDLESS-v13-UX-v14-Final.html` was synchronized with CSS11/CSS17 and passed byte-for-byte build verification. Chromium checks are Playwright emulation, not physical Android QA or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Primary action surfaces standardized to neutral white (26 December 2026, Run #264)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commit: `4a0a6d9c861b74fc475181162b908980b6a9c0a1`.
- Validation: [GitHub Actions Run #264](https://github.com/hgghjjjjhv555/M01/actions/runs/51890370837) passed the complete workflow on `4a0a6d9c861b74fc475181162b908980b6a9c0a1`: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage and screenshot/report upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51890370837/artifacts/17890100144).
- Consistency finding: CSS11 used the selector pair `.btn.primary, .btn.pill` for a mint-tinted gradient. This also gave non-primary pill buttons the same mint fill, even though CSS17 already defines the neutral `--surface-2` treatment and hover state for non-primary pills. The primary buttons did not match the solid white new-deck action in CSS17.
- Correction: CSS11 now assigns the solid white surface (`background:#fff`, `background-image:none`, `color:#111315`, `border-color:#fff`) to `.btn.primary` only. The pill shape remains in its existing geometry rule; non-primary pills continue to receive the neutral theme surface from CSS17. Button dimensions, existing transitions, shadows, active behavior, focus behavior and application actions were not changed.
- Six CSS ownership assertions now verify the exact primary-button surface properties in CSS11 and the neutral background/image properties for non-primary pill buttons in CSS17. The old `#d5e7e5` mint-gradient value is no longer present in CSS11.
- Run #264 reports 28 stylesheets, 235,072 total CSS characters, 1,634 rules, 7,174 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. The generated standalone HTML matches the CSS11 source exactly.
- No JavaScript, page markup, saved data, YDK/JSON import/export or duel-board styling changed. Chromium validation is Playwright emulation, not physical Android-device QA or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Filter counter and expanded-trigger states consolidated into CSS13 (26 December 2026, Runs #260–#261)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source commits: `2e2ffff6c10a9c9aae953bebcf4ee5fd62397272` moved `#app .filter-count` surface colors; `d5d14d6d471b94fb13fbe85f3eaabffd2af86439` moved `#app .filter-trigger[aria-expanded="true"]` surface colors.
- Validation: [GitHub Actions Run #260](https://github.com/hgghjjjjhv555/M01/actions/runs/51882723080) and [Run #261](https://github.com/hgghjjjjhv555/M01/actions/runs/51883164957) both passed the complete workflow: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage and screenshot/report upload. Run #261 artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51883164957/artifacts/17887135591).
- Extraction: two rules (four important declarations) moved from CSS14 into the existing filter-component owner, CSS13, under `@layer app-overrides`. The moved declarations are the neutral counter surface (`background:#f1f3f4`, `color:#111315`) and the expanded-trigger surface (`background:var(--surface-hover)`, `border-color:var(--surface-border-strong)`). Selector strings, values, `!important` flags and layer context are preserved.
- CSS14 decreased from 23,021 to 22,798 characters, from 110 to 108 rules, from 596 to 592 declarations and from 399 to 395 important declarations. CSS13 increased from 9,941 to 10,087 characters and now owns these rules beside filter-trigger geometry, icon sizing and screen motion.
- Run #261 reports 28 stylesheets, 235,015 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. The source-level selector/declaration signature comparison across CSS13 and CSS14 found zero missing and zero added records.
- The test collector and canonical owner checks now include the explicit `#app .filter-trigger[aria-expanded="true"]` selector; exact-owner contracts require both of its properties and both filter-counter properties to be owned by CSS13 app-overrides and absent from CSS14.
- The two older `.catalog-card.added` / `::after` CSS14 rules were deliberately left in place because the current JavaScript sources do not reference that state class. Shared theme/catalog panel styles and shared character-art surfaces also remain in CSS14; the remaining duel/arena rules are intentionally left untouched.
- A final read-only classification of the remaining 108 CSS14 rules found no further isolated component group safe to move in this pass. Remaining selectors are cross-cutting theme/surface rules, general form/focus and back-navigation controls, shared character-art/portrait styling used by more than one screen, shared settings-group surfaces, mixed catalog/theme selectors and duel/arena presentation. These remain in CSS14 to preserve shared scope and avoid changing the duel board; no attempt was made to delete the currently unreferenced `.catalog-card.added` legacy state.
- No JavaScript, application behavior, card selection logic, stored data, import/export, duel-board CSS or multiplayer behavior changed. The generated standalone HTML is synchronized byte-for-byte with CSS13/CSS14 by the successful Run #261 build. Chromium checks are Playwright emulation, not a physical Android-device test or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Deck tile secondary-text ownership moved into CSS23 (26 December 2026, Run #258)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source consolidation commit: `793e67805fe68d626d91fa99d5de5da7555cc789`.
- Validation: [GitHub Actions Run #258](https://github.com/hgghjjjjhv555/M01/actions/runs/51881831807) passed the complete workflow on `793e67805fe68d626d91fa99d5de5da7555cc789`: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact-viewport smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51881831807/artifacts/17886131740).
- Consolidation: the single legacy rule `#app .deck-tile-copy small { color:var(--text-muted) !important; }` moved from CSS14 into the existing Deck Manager owner, CSS23, under the same `@layer app-overrides` context. The class is created by `deckTile()` in `src/ui/scripts/04-deck-views.js` for preset and saved Deck Manager tiles; the rule controls only their secondary text color.
- CSS14 decreased from 23,090 to 23,021 characters, from 111 to 110 rules, from 597 to 596 declarations and from 400 to 399 important declarations. CSS23 increased from 17,826 to 17,997 characters, from 83 to 84 rules, from 387 to 388 declarations and from 234 to 235 important declarations.
- Run #258 reports 28 stylesheets, 235,011 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. A source-level selector/declaration multiset comparison across CSS14 and CSS23 recorded zero missing and zero added selector/property/value/importance/layer/media-context records.
- The existing `css14ExactSingleContracts` now routes this color declaration to CSS23; the Deck Manager leak allowlists now explicitly accept `.deck-tile-copy`. The audit still rejects other unrelated selectors entering CSS23 and ensures the color declaration does not remain in CSS14. No markup, deck rendering, JavaScript behavior, persisted data, import/export logic or duel-board styling changed.
- The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` was synchronized byte-for-byte with CSS14/CSS23 and passed the build check. Chromium portrait/landscape and compact viewport smoke coverage passed; this is Playwright emulation, not a physical Android-device test or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Navigation, scrolling and screen/modal motion ownership (26 December 2026, Run #256)

- Working branch: `ui/group-editor-and-duel-polish`.
- CSS extraction commit: `c6044cbdccd10a77dec40dcc46f6def9d61fb6e8`. Test-only contract corrections: `7fd5b1c401cd68e8c94f6c44b52949cf7379dfeb`, `2dcfe1484d689897868185438859a5f33d971263`, and `6a25ff883c2dbae6b4c8d00946f4ccf911bdac89`.
- Validation: [GitHub Actions Run #256](https://github.com/hgghjjjjhv555/M01/actions/runs/51880580216) passed the complete workflow on `6a25ff883c2dbae6b4c8d00946f4ccf911bdac89`: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact-viewport smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51880580216/artifacts/17885268435).
- Extraction: 14 CSS rules were transferred out of CSS14 while preserving their selector branches, declarations, priorities, `@layer app-overrides` context, and original media conditions. Five content-screen scrolling rules moved to CSS02; the advanced-select override moved to CSS11; six Home navigation/settings-gear rules moved to CSS12; filter-icon sizing and the canonical screen-entry animation moved to CSS13; the screen-entry `ux-screen-enter` keyframes and `prefers-reduced-motion` override moved with it; and the modal-entry `mtgDialogIn` keyframes moved to CSS27. No new stylesheet or manifest-order change was needed.
- A source-level selector/declaration multiset comparison across all six affected stylesheets found zero missing and zero added selector/property/value/importance/layer/media-context records.
- CSS14 decreased from 25,401 to 23,090 characters, from 130 to 111 rules, from 654 to 597 selector-expanded declarations, and from 427 to 400 important declarations. Current touched-file metrics are: CSS02 7,972 characters / 111 rules / 282 declarations / 2 important; CSS11 9,786 / 121 / 395 / 0; CSS12 4,027 / 29 / 118 / 24; CSS13 9,860 / 84 / 276 / 13; CSS27 3,514 / 22 / 67 / 45.
- The Run #256 ownership report records 28 stylesheets, 234,909 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- Ownership boundaries: CSS02 owns the general content-screen scroll behavior; CSS11 owns the moved advanced-select dimensions while CSS02 retains its pre-existing advanced-select height declaration; CSS12 owns the Home navigation action surfaces and theme-specific settings gear; CSS13 owns filter-icon sizing and screen-entry animation/reduced-motion while CSS01 retains the active screen's display rule; CSS27 owns the modal entry keyframes alongside the shared modal shell. CSS14 no longer contains the transferred navigation, scroll, filter-icon or motion rules.
- The ownership tests now check the declaration-level owners rather than incorrectly requiring every selector to appear in only one stylesheet where its properties are intentionally split. They verify the moved advanced-select properties in CSS11, screen animation and reduced-motion in CSS13, keyframe frames in CSS13/CSS27, and reject these moved selectors remaining in CSS14.
- Chromium smoke coverage passed for portrait and landscape, including compact-landscape Home, Settings, About, Catalog, Card Detail, Character Library, Deck Manager/Deck Detail, Setup, Duel, Action Sheet and Detail states. The build verified that the generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with all modular assets. These are Playwright Chromium emulation checks, not a physical Android-device test or a before/after pixel-diff.
- Validation trail: Run #253 passed standalone build and CSS parsing but its ownership test treated the advanced-select selector as having one stylesheet owner, overlooking its pre-existing CSS02 height rule plus CSS11 declarations. Run #254 then exposed the CSS27 modal-leak guard not allowing the `from`/`to` records inside `@keyframes mtgDialogIn`. Run #255 exposed a stale supplemental-owner collector that still tracked only `width`/`min-width` for the advanced select. These were test-contract/collector corrections; the extracted CSS declarations were not changed to bypass the tests. Run #256 passed every workflow step, including Chromium.
- No JavaScript, application logic, stored data, settings handlers, card data, YDK/JSON import/export, duel-board layout or multiplayer behavior was changed.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Card Detail overlay stylesheet consolidation (26 December 2026, Run #251)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source consolidation commit: `22090db82c71824a3582313f4a820984eb8dc84b`.
- Validation: [GitHub Actions Run #251](https://github.com/hgghjjjjhv555/M01/actions/runs/51874726736) passed the complete workflow on `22090db82c71824a3582313f4a820984eb8dc84b`: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact 811×384 smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51874726736/artifacts/17883167815).
- Consolidation: three legacy Card Detail rules (`#detail-art`, `#detail-art img`, and `.detail-top .detail-copy`) were moved from CSS14 into the existing Card Detail portal owner, `src/ui/styles/19-card-detail-overlay.css`. The rules retain their exact original declarations and `@layer app-overrides` context; no style values, priorities or media conditions were changed.
- CSS14 decreased from 25,711 to 25,401 characters, from 133 to 130 rules, from 666 to 654 selector-expanded declarations, and from 428 to 427 important declarations. CSS19 increased from 11,954 to 12,383 characters, from 48 to 51 rules, from 248 to 260 declarations, and from 239 to 240 important declarations.
- The Run #251 ownership report records 28 stylesheets, 234,634 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- The ownership test now requires the three exact legacy artwork/copy selectors and their 12 properties to exist only in CSS19 under `app-overrides`; it also requires the Card Detail component to have one owner, CSS19, and rejects any of those selectors remaining in CSS14. The markup confirms `#detail-art` and `.detail-top .detail-copy` are inside the single `#detail-overlay` portal. Existing CSS19 detail-panel rules remain the higher-priority presentation for the portal.
- The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` was synchronized with the CSS14/CSS19 source files and passed the build's exact inline equality check. No JavaScript, card data, detail-modal behavior, import/export logic, saved decks, persisted data, or duel-board styling was changed.
- Chromium artifact `card-detail-landscape-811x384.png` was inspected: the portrait art, card title/text and close control fit within the detail panel in the tested landscape viewport. This is a Playwright Chromium emulation check, not a physical Android-device test or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Modal backdrop component stylesheet extraction (26 December 2026, Run #249)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source extraction commit: `2df03de62606e5d29f4f65d19626855f0db98b97`.
- Validation: [GitHub Actions Run #249](https://github.com/hgghjjjjhv555/M01/actions/runs/51874090035) passed the complete workflow on `2df03de62606e5d29f4f65d19626855f0db98b97`: standalone build equality (39 inline assets), parsing all 28 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact viewport smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51874090035/artifacts/17882872065).
- Extraction: 20 rules exclusively scoped to `#modal-backdrop` were moved from CSS14 into `src/ui/styles/27-modal-backdrop-components.css`. CSS27 owns the shared modal backdrop, modal card, form fields, actions/buttons and Dark/AMOLED modal presentation, preserving the `prefers-reduced-motion:reduce` rule. It contains 63 selector-expanded declarations, including 45 important declarations.
- CSS14 decreased from 28,717 to 25,711 characters, from 153 to 133 rules, from 729 to 666 selector-expanded declarations, and from 473 to 428 important declarations. CSS27 measures 3,362 characters, 20 rules, 63 declarations and 45 important declarations.
- The Run #249 ownership report records 28 stylesheets, 234,515 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- Modal ownership is intentionally split: CSS22 retains the specialized YDK import dialog content and controls; CSS27 owns the shared generic modal backdrop/card/form/action presentation. CSS14 no longer contains any `#modal-backdrop` selector. The ownership audit checks the exact CSS22/CSS27 owner set, the 20-rule count, and rejects modal selectors leaking back into CSS14 or unrelated rules entering CSS27.
- Manifest and template place CSS27 after CSS26 and before CSS23; CSS22 remains at the established final stylesheet position. No JavaScript, modal behavior, YDK import handling, import/export behavior, persisted data, duel-board CSS, or game-settings dialog styles were changed. The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with all modular assets according to Run #249.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Card Catalog page component stylesheet extraction (26 December 2026, Run #247)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source extraction commit: `2645843b9ee67ed2b2694d071e11167aa8646b99`.
- Validation: [GitHub Actions Run #247](https://github.com/hgghjjjjhv555/M01/actions/runs/51873641316) passed the complete workflow on `2645843b9ee67ed2b2694d071e11167aa8646b99`: standalone build equality (38 inline assets), parsing all 27 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact 811×384 smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51873641316/artifacts/17882753217).
- Extraction: 12 rules whose selector branches are exclusively scoped to `#editor-screen` moved from CSS14 into `src/ui/styles/26-card-catalog-page-components.css`. CSS26 owns the catalog page's inner shell, page header/search/filter rows, filter drawer, results scroll region, card grid, end note and card touch behavior, including the three short-landscape adjustments. It contains 50 selector-expanded declarations, including nine important declarations.
- CSS14 decreased from 30,310 to 28,717 characters, from 165 to 153 rules, from 779 to 729 selector-expanded declarations, and from 482 to 473 important declarations. CSS26 measures 1,990 characters, 12 rules, 50 declarations and nine important declarations.
- Run #247 reports 27 stylesheets, 234,159 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. The source-level declaration-multiset comparison between pre-extraction CSS14 and combined post-extraction CSS14+CSS26 found zero missing and zero added selector/property/value/importance/layer/media-context records.
- Catalog page ownership is intentionally split between CSS02, which retains the outer `#editor-screen` frame/overflow rule, and CSS26, which owns the page's inner content and result scrolling. CSS14 no longer contains any `#editor-screen` selector. Shared catalog filters, generic controls and theme variants remain in their existing owners; the new sheet contains no selectors outside `#editor-screen`. The ownership test checks the exact two-file page boundary and the 12-rule count.
- Manifest and template place CSS26 after CSS25 and before CSS23; CSS22 remains the final stylesheet. No JavaScript, card data, filter logic, saved decks, import/export behavior, persisted data, duel-board CSS or YDK dialog styles were changed. The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with all modular assets according to Run #247.
- Chromium artifacts include `card-catalog-filters-landscape-811x384.png`. This is a Playwright Chromium emulation check, not a physical Android-device test or a before/after pixel-diff.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Settings Screen component stylesheet extraction (26 December 2026, Run #245)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source extraction commit: `a456e85d48e88ec55761425ed2e58fec1b886317`. Follow-up test-only correction: `7c9919c414da0d3b5e68a6aaceb09580a4e92003`.
- Validation: [GitHub Actions Run #245](https://github.com/hgghjjjjhv555/M01/actions/runs/51872943835) passed the complete workflow on `7c9919c414da0d3b5e68a6aaceb09580a4e92003`: standalone build equality (37 inline assets), parsing all 26 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape and compact 811×384 coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51872943835/artifacts/17882028982).
- Extraction: 79 Settings Screen page rules were moved from CSS14 into `src/ui/styles/25-settings-screen-components.css`, preserving 232 selector-expanded declarations including 15 important declarations. CSS25 owns the settings page's grid, row layout, labels, audio/music presentation, volume slider layout and responsive page adjustments.
- CSS14 decreased from 38,500 to 30,310 characters, from 244 to 165 rules, from 1,011 to 779 selector-expanded declarations, and from 497 to 482 important declarations. CSS25 measures 9,287 characters, 79 rules, 232 declarations and 15 important declarations.
- The Run #245 ownership report records 26 stylesheets, 233,762 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups. A source-level declaration-multiset comparison between pre-extraction CSS14 and the combined post-extraction CSS14+CSS25 found zero missing and zero added selector/property/value/importance/layer/media-context records.
- Settings Screen ownership is deliberately split by component responsibility: CSS10 retains the orientation-specific height for the language/direction row; CSS17 retains the settings toggles and music-play controls; CSS21 retains the custom-select shell/trigger/listbox; CSS25 owns the 79 page-layout/presentation rules. CSS14 retains the generic shared `.settings-group` surfaces, but no longer contains a `#settings-screen` page selector. The ownership test checks this exact four-file boundary and rejects Settings Screen page rules leaking back into CSS14 or unrelated selectors entering CSS25.
- The 79 extracted rules preserve their original `@layer app-overrides` and responsive contexts: short landscape, max-width 380px and max-width 420px. The manifest and template place CSS25 after CSS24 and before CSS23; CSS22 remains the final stylesheet and retains the Character Library scroll handoff.
- No JavaScript, application logic, settings persistence, select/toggle handlers, import/export behavior, persisted data, duel-board CSS, or YDK dialog styles were changed. The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with all modular assets according to Run #245.
- Chromium artifacts include `settings-landscape-811x384.png` and `duel-settings-landscape-811x384.png`. These are Playwright Chromium emulation checks, not a physical Android-device test or a before/after pixel-diff.
- Validation trail: Run #244 passed standalone build equality and parsing all 26 stylesheets, then failed in the ownership audit because one legacy `css14SupersededContracts` assertion still expected `#settings-screen .screen-scroll` to remain in CSS14. Chromium was skipped. The application CSS was not changed in response; test-only commit `7c9919c` corrected that contract to resolve `#settings-screen` entries to CSS25 while retaining explicit owners for other components. Run #245 passed every workflow step.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Character Library component stylesheet extraction (26 December 2026, Run #241)

- Working branch: `ui/group-editor-and-duel-polish`.
- Source extraction commit: `ef7c5368a6b1e55804f6c9dd2b407cc8ffab3402`. Follow-up commits corrected the generated standalone HTML's embedded stylesheet text and separator spacing (`1943845af80b5421b478bcf5ccc5a8824376a713`, `93af6bea983bc9a6d6f165b1dff43a27850f340c`); the final ownership-test contract commit is `cb69769e822522c6041af694d8b1159c3a8104b6`.
- Validation: [GitHub Actions Run #241](https://github.com/hgghjjjjhv555/M01/actions/runs/51871638884) passed the complete workflow on `cb69769e822522c6041af694d8b1159c3a8104b6`: standalone build equality (36 inline assets), parsing all 25 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51871638884/artifacts/17881048609).
- Extraction: 11 Character Library page rules were moved from CSS14 into `src/ui/styles/24-character-library-components.css` (51 selector-expanded declarations, including 30 important declarations). CSS24 owns the 41-character library's selected card surface, responsive grid, card geometry, character artwork sizing, title/metadata text, and page-shell content sizing.
- CSS14 decreased from 40,579 to 38,500 characters, from 255 to 244 rules, from 1,062 to 1,011 selector-expanded declarations, and from 527 to 497 important declarations. CSS24 measures 2,622 characters, 11 rules, 51 declarations and 30 important declarations. CSS23 remains the Deck Manager/Deck Detail owner at 17,826 characters, 83 rules, 387 declarations and 234 important declarations.
- The Run #241 ownership report records 25 stylesheets, 232,665 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups and zero exact repeated groups.
- The Character Library grid's four rules are intentionally distinct cascade contexts: one base rule and three responsive variants (wide viewport, compact landscape, and larger/portrait viewport). The ownership test validates each context in CSS24 and separately asserts that the base `display:grid` and two-column grid declaration have exactly one owner. This avoids treating legitimate responsive variants as duplicates.
- Ownership boundaries preserved: CSS22 remains the owner of Character Library page scrolling; CSS14 retains generic shared `.library-item` / `.character` surfaces; CSS20 retains the Setup opponent rail and player identity; CSS23 retains Deck Manager character-template tiles. No JavaScript, application logic, import/export handlers, persisted data, duel-board rules, or YDK dialog styles were changed in this extraction.
- Chromium artifacts include the 811×384 built-in Character Library and custom-library empty/populated states. The library screenshot shows five columns in compact landscape; the UI smoke workflow passed. These are Playwright Chromium touch-emulation checks, not a physical Android-device test or a before/after pixel-diff.
- Validation attempts are retained: Run #238 failed the standalone check because the first generated CSS24 block omitted a word from its source comment; Run #239 still failed because the inserted block lacked the two template-prescribed line breaks before CSS23. Both generated-file differences were corrected without changing CSS declarations. Run #240 then passed standalone build and CSS parsing but exposed an ownership-test assumption that counted all four responsive grid rules as one geometry rule; the test now records their media contexts and checks the single base rule separately. Run #241 is the complete passing validation after these corrections.
- The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with the modular source files according to Run #241.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

## Previous verified follow-up — Deck Manager stylesheet extraction (26 December 2026, Run #236)

- Working branch: `ui/group-editor-and-duel-polish`.
- Application/source extraction commit: `136f284e3a823a74b6e6706d45e3cc7ade543e3d`. The final ownership-test-only follow-up is `bbf65955fe11d408964f08fee78decbfe2f48251`.
- Validation: [GitHub Actions Run #236](https://github.com/hgghjjjjhv555/M01/actions/runs/51869603156) passed the complete workflow on commit `bbf65955fe11d408964f08fee78decbfe2f48251`: standalone build equality (35 inline assets), parsing all 24 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape smoke coverage, and screenshot/report artifact upload. Artifact: [mtg-endless-ui-validation](https://github.com/hgghjjjjhv555/M01/actions/runs/51869603156/artifacts/17881665046).
- Extraction: 83 CSS rules (102 selector branches) were moved from CSS14 into the new `src/ui/styles/23-deck-manager-components.css`. CSS23 owns the Deck Manager and Deck Detail presentation. Mixed rules were split by selector: character-library page rules, setup controls and other unrelated selectors remain in their previous owners rather than being moved as a group.
- CSS14 decreased from 53,500 to 40,579 characters, from 329 to 255 rules, from 1,449 to 1,062 selector-expanded declarations, and from 761 to 527 important declarations. CSS23 measures 17,826 characters, 83 rules, 387 declarations and 234 important declarations.
- The ownership report for Run #236 reports 24 stylesheets, 232,122 total CSS characters, 1,634 rules, 7,176 selector-expanded declarations, 3,354 important declarations, zero unlayered rules, zero conflict groups and zero exact-repeat groups.
- A source-level declaration-set comparison between the pre-extraction CSS14 and the combined post-extraction CSS14+CSS23 found 1,449 expanded declarations on each side, with no missing or added selector/property/value/importance/layer/media-context records. The ownership tests now require the two manager and detail screens to be owned by CSS23; the 41-character library geometry remained in CSS14 at that Run #236 snapshot and was subsequently moved to CSS24 by Run #241.
- At this snapshot, manifest and template registered CSS23 immediately after CSS14; subsequent CSS24 and CSS25 extractions placed the dedicated Character Library and Settings Screen files before CSS23 while preserving the established cascade order. The generated standalone HTML contains one CSS23 block, and the successful build check confirms it is byte-for-byte synchronized with the modular sources.
- Boundaries preserved: no JavaScript, import/export handlers, persisted data logic, duel-board selectors, CSS17 duel geometry, or CSS22 YDK-import dialog rules were changed. CSS17 retains canonical new/delete button theme surfaces; CSS23 owns the extracted manager layout and detail presentation. Existing YDK and JSON import/export smoke flows remain in the Chromium suite and passed Run #236.
- The first validation attempts exposed stale CSS14-only ownership expectations for declarations intentionally moved to CSS23. These were corrected in the tests; no application style was changed to make a failing assertion pass. The passing Run #236 is the complete validation after those contract corrections.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No merge or pull request was created.

## Previous verified follow-up — card action sheet ownership (26 December 2026, Run 51859016276)

- Working branch: `ui/group-editor-and-duel-polish`.
- Verified source commit: `5a639e36ee3be1216d1db5aad6952efe432a6f7b`.
- Validation: [GitHub Actions Run 51859016276](https://github.com/hgghjjjjhv555/M01/actions/runs/51859016276) passed the complete workflow: standalone build equality (34 inline assets), parsing all 23 stylesheets, CSS ownership/repeat audit, Chromium portrait/landscape/compact viewport checks, and in-app `selfTest: pass`.
- Latest CSS report: 23 stylesheets, 227,217 characters, 1,625 rules, 7,176 declarations, 3,354 important declarations, zero unlayered rules, zero conflicting selector/property groups, and zero exact repeated groups.
- Action-sheet ownership: 22 action-sheet rules (23 selector branches) were moved from CSS14 into `src/ui/styles/19-card-detail-overlay.css`. CSS19 now owns the real `#action-overlay` portal, sheet, header, actions, theme variants, portrait/landscape sizing, and reduced-motion behavior. CSS17 continues to own the close button's separate hit target; the existing HUD visibility rule remains outside this component migration.
- Dead selector cleanup: 11 short-landscape rules from CSS22 used `#app #action-overlay`, but the template places `#action-overlay` after the closing `#app` element as a body sibling. These selectors could never match. They were removed rather than retained as dead CSS, and a new ownership assertion rejects any future `#app #action-overlay` selector in CSS19/CSS22.
- CSS14 reduced from 57,579 to 53,500 characters (4,079 fewer), from 347 to 329 rules, and from 1,550 to 1,449 declarations; important declarations decreased from 857 to 761. CSS19 now measures 11,954 characters / 48 rules / 248 declarations; CSS22 is 3,675 characters after removing the unreachable action-sheet rules.
- Visual verification: the Chromium `811×384` action-sheet screenshot was reviewed. The dialog remains centered with its close control and both actual card-action buttons visible; the duel field is not dimmed or blurred. Standard portrait and landscape browser checks also passed.
- The first action-sheet migration audit found remaining CSS22 ownership; inspection showed those were unreachable `#app`-scoped portal rules, so they were removed. The complete passing run is Run 51859016276 after this cleanup. No test expectation was weakened to accommodate the migration.
- The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is byte-for-byte synchronized with modular sources.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No merge was performed.

## Previous verified follow-up — setup character component ownership (26 December 2026, Run 51856667001)

- Working branch: `ui/group-editor-and-duel-polish`.
- Verified source commit: `0c08404772b136ec226267f5fe7ca95f0db581e2`.
- Validation: [GitHub Actions Run 51856667001](https://github.com/hgghjjjjhv555/M01/actions/runs/51856667001) passed all stages: standalone build equality (34 inline assets), parsing all 23 stylesheets, CSS ownership/repeat audit, and Chromium portrait, landscape, and compact-landscape UI tests. The in-app `selfTest` result is `pass`.
- Current CSS report: 23 stylesheets, 227,389 characters, 1,632 rules, 7,218 declarations, 3,396 important declarations, zero unlayered rules, zero conflicting selector/property groups, and zero exact repeated groups.
- Component migration: 56 setup-character/player-identity rules were moved out of the legacy/dispersed stylesheets into `src/ui/styles/20-compact-setup-character-rail.css`: 43 from CSS14, one from CSS15, nine from CSS17, and three from CSS22. CSS20 is now the sole audited owner of the setup opponent rail/dice/character-card component and the setup player-avatar/identity component. CSS17 continues to own the separate LP-choice and duel-start controls.
- CSS14 decreased from 64,309 to 57,579 characters (6,730 fewer), from 390 to 347 rules, and from 1,722 to 1,550 declarations. Its important declarations decreased from 949 to 857. The file remains a legacy override stylesheet and still needs further classification; this pass does not claim it is retired.
- Updated component file sizes: CSS15 1,929 characters; CSS17 39,805; CSS20 15,511; CSS22 5,392. The responsive compact-rail rules, dice styling, character tile/portrait typography, selected state, player identity stack and avatar image presentation now live together in CSS20 with their original cascade-layer and media/container contexts retained.
- Visual verification: Chromium screenshots for Setup at portrait, landscape, and 811×384 compact landscape were reviewed. The horizontal rail still shows the character-specific initials/images, the selected character remains distinct, and the player's circular default avatar remains the blue background/yellow silhouette. This preserves the earlier JS fallback separation; the 41 built-in roster entries still have no individual image URLs, so initials remain their fallback until portraits are supplied.
- The first two migration attempts exposed additional stylesheet owners in CSS15/CSS17 and then CSS22; those ownership-audit failures were corrected by moving the remaining dice and player-avatar rules. Chromium did not run during those failed audit attempts. Run 51856667001 is the complete passing run after all four stylesheet sources were consolidated.
- The generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html` is synchronized byte-for-byte with the modular sources.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No merge was performed.

## Previous verified follow-up — character-avatar fallback isolation (26 December 2026, Run 51851616622)

- Working branch: `ui/group-editor-and-duel-polish`.
- Current verified source commit: `11b7e5ee6d9cf22e15f53e8eacebb83b5aa83a4e`.
- Validation: [GitHub Actions Run 51851616622](https://github.com/hgghjjjjhv555/M01/actions/runs/51851616622) passed the complete workflow: standalone build equality (34 inline assets), parsing all 23 stylesheets, CSS ownership audit, and Chromium portrait/landscape UI tests.
- Latest CSS report: 23 stylesheets, 225,448 characters, 1,631 rules, 7,218 declarations, 3,396 important declarations, zero unlayered rules, zero conflicting selector/property groups, and zero exact repeated groups. CSS14 remains the largest legacy stylesheet at 64,309 characters, 390 rules and 1,722 declarations.
- Character-art regression diagnosis: commit `15a2fdf` changed the shared `characterArtSlot()` fallback to use the blue/yellow profile silhouette. That renderer is reused by the 41-character horizontal setup rail and character-library/preset art, so an avatar-specific fallback leaked into all generic character-art slots when no image URL was present.
- Correction in `src/ui/scripts/04-deck-views.js`: generic character art again prefers a supplied image and falls back to the character's own `.character-art-monogram` initial (including image-load failure). The separate `createDefaultProfileAvatar()` / `setDefaultDuelAvatar()` path remains responsible for circular player/opponent profile avatars.
- Data limitation: the 41 built-in roster records currently provide IDs, names, themes and initials, but no individual image URLs. Therefore the restored behavior is the prior character-specific initial for records without art; the renderer still displays an individual image if an image URL is later supplied. Do not substitute the shared profile silhouette for the 41 character slots.
- Regression coverage: the in-app self-test checks all 41 setup entries against their own image/initial and verifies the profile silhouette still exists on the avatar path. The Chromium smoke test checks the horizontal setup rail contains 41 entries and none inherits `.default-profile-avatar`; the character-library check now enforces the same separation.
- Updated files: `src/ui/scripts/04-deck-views.js`, `src/ui/scripts/05-application.js`, `tests/ui-smoke.mjs`, and the generated standalone `MTG-ENDLESS-v13-UX-v14-Final.html`. The build step verified the standalone is byte-for-byte current.
- `main` remains unchanged at `62401e3fc66746d013bb882c9df48ef0c519634d`. No merge was performed.

## Previous verified baseline and consolidated roadmap — 25 December 2026 (Run #177)

> The current application/source baseline is commit 7a2f1cc555f4d9135f3b2a9b5ccda8c119366697, validated by Run #177. It includes the Run #171 CSS ownership cleanup plus a narrowly scoped compact-landscape duel-board sizing correction for 811×384. The CSS ownership artifact from Run #177 is the current metrics source. The earlier Run #104/Run #112/Run #115/Run #124 snapshots and Runs #123–#127 remain historical validation evidence, not current totals.

### Compact-landscape viewport validation — Runs #173–#177

Run #176 introduced exact 811×384 Chromium coverage for the character library, deck manager, deck detail, setup, duel board, ordinary-tap card-action sheet and in-duel settings. Run #177 re-ran the complete suite after the compact-board correction; **Run #177 passed**. This is browser emulation at the requested viewport size, not a physical Android-device test.

- Character Library at 811×384: 41 character-group tiles, three columns, the screen owns vertical scrolling, the list itself stays overflow-visible, and document width remains 811px.
- Deck Manager: 45 deck tiles are present. `#decks-screen` is the sole vertical scroll owner; `.decks-shell` intentionally remains overflow-visible and grows to content height (6,454px in this fixture). The last tile is reachable at the bottom; no horizontal page overflow.
- Deck detail: the 788px content/header frame stays within the 811px viewport; its content does not overflow horizontally.
- Setup: compact landscape was changed from the prior 844×390 test size to 811×384 and passed the existing layout/touch assertions.
- Card action sheet: the test advances through the real phase control to MAIN1 before tapping a hand card, because an END-phase hand monster correctly has no legal actions. A normal tap opens the sheet with two actual actions; both are 56px high. The close target is 36×36px with graphite background and light icon. The screenshot waits for the 180ms entrance animation.
- In-duel settings: the dialog remains inside the viewport at x=185.5, y=4, width=440 and height=376px. Its content is 459px high inside a 374px scroll client, so the Exit control remains reachable by internal scrolling; compact setting rows retain at least 38px height.
- Duel board: Run #176 diagnosed an effective 74px board-stage top padding caused by the more-specific landscape rule overriding the intended compact rule. The resulting projected mat was 148.4×123.2px. Run #177 corrected the selector precedence in CSS17 so the short-landscape override is effective at 60px. The new mat measures 170.9×135.8px (layout box 167×148px), remains inside the stage, does not overlap the player hand, and the page has no horizontal overflow.
- Regression comparison: Run #177 portrait duel, 1280×720 landscape duel, portrait card detail and landscape card detail screenshots are pixel-identical to Run #176. The board sizing change is restricted to the landscape short-height container query; these four comparison images confirm the other tested layouts did not change.

Validation trail:
- Run #173 failed because the first new test incorrectly expected `.decks-shell` itself to scroll; inspection proved the screen is the intended scroll owner. No application CSS defect was found.
- Run #174 failed an over-strict 240×160px duel-mat minimum. The measurement exposed the compact board-stage specificity issue; it was not a regression in other layouts.
- Run #175 reached the action sheet in END phase, where no legal hand-monster actions exist, so the test expectation was invalid. The test now advances using the real phase button to MAIN1 and checks that actions are populated.
- Run #176 passed the complete 811×384 suite before the board sizing correction. Run #177 passed again with the correction and the generated standalone HTML synchronized.

### Repository and branch baseline

- Repository: hgghjjjjhv555/M01. Active work branch: ui/group-editor-and-duel-polish.
- Latest application/source commit validated: 15ee12f5ee77033efbeac6f7812540e5319be482 (Run #280); Catalog surface migration: 5a0501fb4a7c9030a23f78081e89424d04e88c14; Settings group migration: fa7bf8602689412977e8ab392f0ef90ed366ac3c. The merge base and unchanged main HEAD are 62401e3fc66746d013bb882c9df48ef0c519634d.
- No merge, branch deletion, or change to main has been performed. No pull request is open. Keep this branch as the working source until a separate integration proposal is requested and explicitly approved.
- Latest application validation: GitHub Actions Run #280, commit 15ee12f5ee77, success. Run URL: https://github.com/hgghjjjjhv555/M01/actions/runs/51894704465. Build equality, all 28 CSS parses, CSS ownership audit, Chromium portrait/landscape checks, and artifact upload passed.
- Run #177 also passed the full 811×384 interaction/layout suite. Its standard portrait/landscape duel and card-detail screenshots are pixel-identical to Run #176; only the targeted short-landscape board sizing changed.

### What the branch contains

The project still has one modular source system and one generated standalone delivery file. The manifest registers 28 ordered CSS assets and 11 ordered JavaScript assets (39 inline assets in the standalone output). The template, manifest, source files and builder are the source of truth; do not edit the standalone HTML by hand.

- Template: src/ui/index.template.html.
- Asset order: src/ui/manifest.json. Do not alphabetize it; CSS cascade order and JavaScript initialization order are behaviorally significant.
- CSS sources: src/ui/styles/00 through 27. The manifest order is authoritative; CSS24–CSS27 are inserted after CSS14 and before CSS23, while CSS22 remains at its established final position.
- JavaScript sources: src/ui/scripts/00 through 10.
- Builder/checker: tools/build-ui.mjs. Use node tools/build-ui.mjs to rebuild and node tools/build-ui.mjs --check to verify byte-for-byte output.
- Standalone deliverable: MTG-ENDLESS-v13-UX-v14-Final.html.
- There is no root server.js, package.json, package lock, or separate root index.html. The standalone build does not need a new server or a second entry point. Preserve the single-file output and manifest order.

### Functional reliability and persisted group data

The functional hardening and compact-landscape CSS correction remain in place. The Deck Manager (CSS23), including secondary tile text, neutral YDK import action and character-template art; Setup layout/back-icon ownership (CSS13) and opponent-card surfaces (CSS20); Character Library card surfaces (CSS24); Settings group surfaces and Settings page presentation (CSS25); Card Catalog page layout and page-specific surfaces (CSS26); Modal backdrop (CSS27); navigation; content-screen scrolling; screen/modal motion; filter counter/expanded-trigger; neutral primary-action/selected-card surfaces; and neutral active-filter/toggle fallbacks are implemented directly on this branch. Shared character art, Catalog page surfaces, Settings group surfaces and Setup shell/icon rules were removed from CSS14 and assigned to their component owners; no JavaScript or import/export behavior changed, and Run #280 verified the generated HTML against modular sources.

- saveState now reports a local-storage write failure instead of failing silently. Critical group operations do not report success after a rejected write.
- Group creation and rename roll back their in-memory changes when persistence fails. Bulk group deletion also restores the previous groups, custom-character links, active group and selection state when storage rejects the write.
- Deleting a card from a deck, emptying a deck, adding catalogue cards, selecting the active deck, and selecting/creating character decks now restore their previous data/state when persistence fails.
- YDK file import and shared-YDK import remove the provisional group if the active-deck save fails.
- JSON library import is validated before replacing live data: supported format/version, non-empty deck list, non-empty and unique deck IDs/names, valid Main/Extra/Side arrays and 60/15/15 limits, usable card IDs, and custom-character references that point to a known deck without duplicate links. The imported library is committed only after a successful local write; a failed write restores the previous arrays and active deck.
- The browser smoke test now creates and renames a group, imports a real YDK payload, downloads and inspects the YDK export including all three piles, exports and re-imports the JSON library, rejects an over-limit JSON library without replacing the existing groups, reloads the page, and verifies the groups and imported cards remain.
- Reload navigation is normalized to the screen actually shown at startup. This fixes a real stale-history case: after reload, the app previously started at Home while the browser history still pointed at an older screen such as Character Library. Startup now replaces the current history entry with the current screen, while shared YDK links are resolved before the navigation listener runs.
- The application contains 89 internal self-tests. The current browser suite also verifies the new rename/import/export/reload and navigation flows. Storage-write failures are simulated for library import, deck card removal, empty-deck actions, catalogue selection and active-deck switching.

### CSS ownership map and verified metrics — refreshed 26 December 2026

CSS source and ownership metrics are verified by Run #280 (51894704465). Its artifact reports:

| Measure | Current value |
|---|---:|
| Stylesheets | 28 |
| Total CSS characters | 235,256 |
| CSS rules | 1,633 |
| Selector-expanded declarations | 7,136 |
| Important declarations | 3,319 |
| Unlayered rules | 0 |
| Selector/property groups | 7,136 |
| Conflict groups | 0 |
| Exact repeated groups | 0 |

- CSS00 declares cascade layers. CSS01–CSS13 provide foundation, responsive layout, controls, navigation, setup, touch and presentation rules. CSS11 owns the solid neutral-white primary-action surface, neutral selected-card marker, and neutral active-filter/toggle fallback values; CSS17 owns the canonical page-level neutral active-filter/toggle surfaces plus non-primary button/pill and icon-button surfaces, including the Deck Manager YDK import action, with the deck-add action separately themed in CSS23.
- CSS14 (14-legacy-consolidated-overrides.css) remains a legacy override file; it is not retired. After the character-art/library extraction (Run #272), Setup shell/back-icon extraction (Run #274), Catalog page-surface extraction (Run #278) and Settings group extraction (Run #280), it reports 19,872 characters, 92 rules, 494 declarations and 309 important declarations. Generic Deck Manager art surfaces are owned by CSS23, Setup shell/back-icon rules by CSS13, Setup opponent-card surfaces by CSS20, Character Library card surfaces by CSS24, Catalog page-specific surfaces by CSS26 and Settings group surfaces by CSS25. Four contextual differences remain documented and explicitly whitelisted by the ownership test:
  1. .catalog-card>b display: block versus -webkit-box, retaining the WebKit line-clamp fallback.
  2. .catalog-filter-drawer max-height: base 27cqh versus CSS14 45cqh !important.
  3. .catalog-advanced-filters grid-template-columns: fixed five-column base versus CSS14 responsive auto-fit columns.
  4. .deck-card-thumb img object-fit: base cover versus CSS14 contain !important.
  Preserve these differences unless the actual design intent changes; do not remove them merely to force a zero-conflict report.
- CSS15 reports 1,929 characters after the setup dice alignment rule moved to CSS20. CSS16 reports 3,255 characters. CSS17 reports 39,805 characters after the setup dice controls and short-landscape opponent-rail sizing moved to CSS20; it remains the owner for shared switch/music, theme, setup LP/Start controls and the short-landscape duel-board correction.
- CSS18 owns the game-settings/exit-dialog surfaces, rows, actions, selects and volume presentation; Run #124 reports 12,001 characters, 58 rules and 277 selector-expanded declarations. CSS17 retains switch/music-control geometry.
- CSS19 (11,954 characters, 48 rules, 248 declarations) owns both card-detail and card-action-sheet portals, panels, theme surfaces, content layout and responsive variants. CSS17 retains the action-sheet close-target hit area. CSS20 (15,511 characters) is the sole audited owner of the setup opponent rail, dice action, character cards/portraits, responsive compact rail, player identity stack and setup avatar image styling; it also owns setup toast placement. CSS21 owns the custom-select shell, trigger, portalled listbox, options and selected markers. CSS23 (17,997 characters, 84 rules, 388 declarations) is the audited owner of Deck Manager and Deck Detail presentation, including the secondary text color for `.deck-tile-copy small`; CSS24 (2,622 characters, 11 rules, 51 declarations) owns Character Library page presentation; CSS25 (9,788 characters, 83 rules) owns Settings Screen page layout/presentation and the Settings group surfaces; CSS26 (2,773 characters, 15 rules) owns Card Catalog page layout/scroll presentation plus its page-specific surfaces; CSS27 (3,514 characters, 22 rules, 67 declarations) owns the shared modal backdrop/card/form/action presentation and its `mtgDialogIn` keyframes, while CSS22 retains specialized YDK import dialog content. CSS19 (12,383 characters, 51 rules, 260 declarations) owns Card Detail and Card Action Sheet portal presentation, including the three transferred artwork/copy rules. CSS17 retains settings toggles/music controls and canonical new/delete button theme surfaces; CSS21 retains settings custom-select controls; CSS10 retains the orientation-specific settings-row height; CSS22 retains Character Library scrolling and YDK import-dialog styling.
- The CSS ownership audit now requires zero exact-repeat groups and explicitly whitelists the four contextual differences above. Run #171 reduced the conflict count from 41 to 4. Run #177's scoped CSS17 correction changes only the short-landscape board-stage top padding; CSS05 and the standard portrait/landscape duel layouts remain unchanged in pixel comparison.
- CSS02 owns general content-screen scrolling; CSS03 owns root theme tokens and icon-button theme geometry; CSS06 owns global icon dimensions; CSS08 owns button focus and touch hit-area defaults; CSS11 owns advanced-select dimensions; CSS12 owns Home navigation actions and theme-specific settings-gear presentation; CSS13 owns button spacing, active-filter neutrality, filter-trigger layout/icon sizing, counter and expanded-state surfaces, and screen-entry animation with reduced-motion coverage; CSS22 owns the character-library scroll handoff and deck-import polish, not the setup player avatar or action sheet; CSS27 owns modal entrance keyframes. CSS19 is the sole owner of action-sheet surfaces; CSS23 is the sole audited owner of Deck Manager/Deck Detail extraction. Tests reject action-sheet surface rules in CSS14/CSS22, unreachable `#app #action-overlay` selectors, Deck Manager selectors left in CSS14, Settings Screen presentation selectors left in CSS14, and `#editor-screen` / `#modal-backdrop` page selectors left in CSS14. The navigation/scroll/motion migration checks ensure its selectors are owned by CSS02/CSS11/CSS12/CSS13/CSS27, including screen and modal keyframes. The Card Detail owner check keeps its artwork/copy selectors in CSS19 only. The character-library page and its artwork belong to CSS24; CSS20 continues to own the setup player/character rail.
- Historical Run #104/Run #112/Run #115/Run #124 measurements and registers remain below as dated snapshots. Do not quote their older conflict totals as current.

### Validation history after Run #115 — functional and navigation hardening

The intermediate failed runs are retained here so that the validation record explains the corrections rather than hiding failed attempts.

- Run #116 (commit b212b617): failed the standalone build check because the modular JavaScript sources had changed without synchronizing the generated HTML.
- Run #117 (commit 504efd35): same generated-output mismatch; this was still a build-sync issue, not a CSS or runtime failure.
- Runs #118–#119 (commits 3c5eb045 and 738c15d): build, CSS parsing and ownership passed; Chromium exposed a faulty YDK test assertion that looked for a literal backslash-n instead of a line break. The YDK export itself had produced a file; the test was corrected and the export dialog was explicitly closed.
- Run #120 (commit c3544aed): build and CSS checks passed; the browser test pressed Back twice before the existing 520ms repeated-press guard had elapsed. The test timing was corrected rather than weakening the app guard.
- Run #121 (commit cd24796e): the revised back test exposed a real reload/history mismatch. The application displayed Home after reload but retained a previous Character Library browser-history entry. The startup route initialization was corrected in Run #123.
- Run #122 (commit bba8ded1): the generated HTML was out of date because the updated application.js block was not synchronized alongside navigation.js. The generated file was synchronized before Run #123.
- Run #123 (commit 4fbbb5bf): passed all workflow stages after the navigation fix and complete standalone synchronization.
- Run #124 (commit 77c880d5): passed all stages after adding rollback for the remaining high-impact deck-edit/storage-failure paths.
- Run #125 (commit ffacf617): passed all stages after correcting the active-deck selector and deck-tile behavior when a storage write is rejected.
- Run #171 (commit 21118704): passed all stages after consolidating global icon, theme-token, button, screen-scroll and character-library CSS ownership outside the duel board. The audit reports four intentional conflict groups and zero exact repeats. Duel portrait/landscape and card-detail portrait/landscape screenshots are pixel-identical to Run #170.
- Run #172 (documentation commit f5788ff3): documentation-only update passed the regular validation workflow.
- Runs #173–#175 (compact viewport test development): these failures exposed test assumptions, not app regressions—the manager's root screen is the scroll owner, the original duel-mat minimum was too high, and a hand monster in END phase correctly has no legal actions. The corrections and precise findings are recorded in the Compact-landscape viewport section at the start of this file.
- Run #176 (commit 89a7c926): passed full Chromium coverage at 811×384 for library, manager, deck detail, setup, ordinary-tap action sheet and in-duel settings.
- Run #177 (commit 7a2f1cc5): passed all stages after correcting the compact landscape board-stage selector precedence in CSS17 and synchronizing the standalone HTML. Current totals: four contextual conflict groups and zero exact-repeat groups. Standard portrait/landscape and card-detail screenshots are pixel-identical to Run #176.


### CSS14/CSS15 work completed in this pass

1. In \`4814681\`, one earlier \`transform: translateY(-4px)\` for the deck-library back button was removed because the same selector/property/layer/context was later assigned \`translateY(-2px)\`. An ownership contract guards the surviving declaration.
2. The first 39-declaration pruning attempt in \`a8bb97d\` failed validation. Grouped-selector declarations caused the same source offset to be removed repeatedly; run #87 failed CSS parsing in CSS14's settings region. Ownership and Chromium were skipped. No successful runtime claim is based on that commit.
3. \`25666d9\` repaired that attempt from the clean parent source. It removes each physical declaration once, while its test records 43 selector/property contracts (some physical declarations contain multiple selectors). Run #88 passed all stages.
4. \`ee13cce\` used the manifest's actual stylesheet order and cascade context to remove 32 CSS14 declarations owned later by CSS15/CSS16. The tests assert each later owner. Run #89 passed.
5. \`3e3fd74\` evaluated the actual layer order from CSS00 and the winning cascade declaration for every selector in each grouped rule. It removed 46 physical CSS14 declarations that lost to an important declaration or a higher-priority layer/source-order winner. It added 54 selector/property/owner contracts. Run #92 passed.
6. \`4a9047b\` removed only the back-button selector from CSS15's shared icon rule; it retained the deck-add, delete-deck and add-deck selectors. The test asserts that the CSS15 back-button declarations are absent and that the CSS14 base-layer important owner remains. Run #93 passed.
7. Screenshot artifacts were compared across successful cleanup stages: all nine matching PNGs were pixel-identical between #89 and #92, and again between #92 and #93. This covers the captured card-detail, deck-back, duel and setup portrait/landscape states. It does not prove untested states or physical Android rendering.

At the end of the historical CSS14 cleanup sequence, CSS14 had fallen from 67,195 to 64,691 characters. The later Run #171 ownership consolidation reduced it to 64,579 characters, still the current size in Run #177. The four remaining conflicts are preserved because they represent active design differences, not dead declarations.

### CSS15/CSS16/CSS21 and same-file cleanup after run #93

1. **Run #95 / commit 57e8967:** removed 71 CSS15 declarations and one CSS16 declaration that lost the cascade; deleted 11 now-empty rules; added 25 owner-contract groups covering 87 selector/property records. Source styles and standalone HTML were synchronized in the same commit.
2. **CSS21 / runs #96–#97:** removed earlier Dark and AMOLED custom-select menu rules and an old settings-row flex declaration. Run #96 passed build equality and CSS parsing but failed the CSS21 ownership assertion: the old and final values could be textually identical, so the value-only guard falsely counted the owner as stale. Commit 3aabd52 changed the assertion to require exactly one selector/property record at the winning source line; run #97 passed.
3. **Run #98 / commit 8e91d30:** removed one earlier identical homeAurora keyframe block, the duplicate landscape .card-grid gap declaration under the same container condition, and the redundant .screen-scroll selector from a later multi-selector min-width rule. Four explicit owner assertions were added; other selectors in the shared rule were retained.
4. **Run #99 / commit f1c4854:** removed five earlier CSS05 values superseded by later declarations in the same file, layer and condition: .arena-mat --cw, --ch and grid-template-columns; .zone-row grid-template-columns; and compact-landscape .duel-shell grid-template-columns. Five assertions verify the surviving value and owner source line.
5. Pixel comparisons showed all nine screenshots identical between #95 and #97, #97 and #98, and #98 and #99. These cover card detail, deck-back navigation, duel and setup in portrait/landscape. This evidence applies to captured states, not physical Android verification.

The #99 statement above is historical. The run #112 snapshot is superseded by Run #115's zero-exact-repeat audit; the current CSS measurements are recorded at the start of this document.

### Validation records through #93 — 24 December 2026 UTC

- **Run #87** — \`51687883194\`, commit \`a8bb97d\`: failed during CSS parsing. The parser reported an invalid token in CSS14's settings declarations. Build equality had passed, but CSS parsing failed; ownership and Chromium were skipped. This failure led to the corrected source-offset handling in \`25666d9\`.
- **Run #88** — \`51688078438\`, commit \`25666d9\`: passed all stages: standalone equality (33 inline assets), all 22 CSS files parsed, ownership tests and Chromium smoke.
- **Run #89** — \`51688413521\`, commit \`ee13cce\`: passed all stages. It verified the CSS14 later-owner contracts, parsed all 22 stylesheets and passed Chromium smoke.
- **Run #90** — \`51688484309\`, commit \`5e3212c\`: passed all stages after action pinning. Its log confirmed the three immutable action SHAs:
  - checkout: \`11d5960a326750d5838078e36cf38b85af677262\`
  - setup-node: \`49933ea5288caeca8642d1e84afbd3f7d6820020\`
  - upload-artifact: \`ea165f8d65b6e75b540449e92b4886f43607fa02\`
- **Run #91** — \`51688845978\`, commit \`7b5618f\`: passed validation after the previous architecture-document update.
- **Run #92** — \`51689240061\`, commit \`3e3fd74\`: passed build equality, CSS parse, ownership and Chromium. The report measured 110 overall conflicts and six CSS14 conflicts before the CSS15 back-button selector was removed.
- **Run #93** — \`51689534839\`, commit \`4a9047b\`: passed all stages. Build equality (33 inline assets), 22 stylesheet parse, ownership and Chromium \`selfTest\` passed. The report now measures 108 overall conflicts and four CSS14 conflicts.
- Durable run pages: https://github.com/hgghjjjjhv555/M01/actions/runs/51687883194, https://github.com/hgghjjjjhv555/M01/actions/runs/51688078438, https://github.com/hgghjjjjhv555/M01/actions/runs/51688413521, https://github.com/hgghjjjjhv555/M01/actions/runs/51688484309, https://github.com/hgghjjjjhv555/M01/actions/runs/51688845978, https://github.com/hgghjjjjhv555/M01/actions/runs/51689240061 and https://github.com/hgghjjjjhv555/M01/actions/runs/51689534839.

### CSS cleanup after run #99

1. **CSS02/CSS09/CSS13 — commit 11b7a9d, run #101:** removed four superseded compact-landscape catalog declarations, the earlier context-orb border that was overridden later in the same rule, and the stale unicode-bidi isolation on filter tabs. The direction rule remains; isolation still applies to buttons and filter triggers, while filter tabs keep plaintext bidi handling. Nine owner contracts were added.
2. **CSS05 shared-rule separation — commit 870bc23:** the opponent token now belongs only to .player-hud, while .own-hud keeps var(--own). Pile width remains var(--cw) on .pile-btn, while zone width remains var(--ch) on .zone. Four ownership contracts protect these selector/property owners.
3. **Test hardening — commit 0a553fa, run #103:** the first #102 attempt passed standalone equality and CSS parsing but stopped at an old ownership guard that used hard-coded line numbers. The added pile-button rule had shifted the relevant CSS05 source lines. The guard now checks the unique selector/property/context/layer/value instead of a fixed line number. The CSS source change itself was not reverted.
4. Pixel comparison found all nine matching screenshots identical between #101 and #103: card detail (portrait/landscape), deck-back before/after, duel (portrait/landscape), setup compact landscape, and setup landscape/portrait. This evidence covers captured states, not physical Android rendering.

The #103 report contains 73 conflict groups and 70 exact-repeat groups across all stylesheets. This is the frozen historical snapshot used to assign the row IDs in the classification register. At that time, the one same-file conflict was .catalog-card>b display block / -webkit-box in CSS01, retained as a WebKit compatibility fallback. The 70 exact-repeat groups were cross-file. The Run #112 post-cleanup report at that time was 65 conflicts and 31 exact repeats; it is a historical snapshot. Run #115 later reduced exact repeats to zero, as recorded in the current-state section at the start of this document.

### Validation records through run #104 — 25 December 2026 UTC (historical baseline)

- **Run #95** — 51690630477, commit 57e8967: passed standalone equality (33 inline assets), all 22 CSS parses, ownership audit and Chromium portrait/landscape.
- **Run #96** — 51691024691, commit 3ff0837: build equality and CSS parsing passed; ownership failed on the CSS21 assertion because equal old/final values were counted together. Chromium was skipped. The guard was corrected in 3aabd52.
- **Run #97** — 51691133249, commit 3aabd52: passed all stages after the CSS21 owner-line assertion fix.
- **Run #98** — 51691579789, commit 8e91d30: passed all stages after same-file exact-repeat cleanup.
- **Run #99** — 51691930007, commit f1c4854: passed all stages after CSS05 base-geometry cleanup.
- **Run #100** — 51692621523, commit ace716a: passed the read-only validation workflow after the #99 architecture update.
- **Run #101** — 51693118479, commit 11b7a9d: passed standalone equality, all 22 CSS parsers, ownership assertions and Chromium. Metrics: 224,769 CSS characters, 1,638 rules, 7,215 selector-expanded declarations, 3,198 important declarations, 75 conflicts and 70 exact repeats.
- **Run #102** — 51693605938, commit 870bc23: standalone equality and CSS parse passed; ownership failed only because an earlier test was tied to source line numbers which shifted after the CSS05 split. Chromium was skipped. This was test brittleness, not a CSS parse failure.
- **Run #103** — 51693875996, commit 0a553fa: passed all stages after the test correction. Log confirms 33 inline assets byte-for-byte current, all 22 stylesheets parsed, ownership passed and Chromium selfTest passed. Metrics: 224,794 CSS characters, 1,640 rules, 7,213 selector-expanded declarations, 3,198 important declarations, 73 conflicts and 70 exact repeats.
- **Run #104** — 51694467226, commit a6a71f3: documentation-only update; the read-only validation workflow passed. Its artifact reproduced the same 22-file CSS ownership report and unchanged #103 metrics. No CSS or JavaScript source changed in #104.
- Pixel comparison found all nine screenshots identical between #101 and #103.
- Durable run pages: https://github.com/hgghjjjjhv555/M01/actions/runs/51690630477, https://github.com/hgghjjjjhv555/M01/actions/runs/51691024691, https://github.com/hgghjjjjhv555/M01/actions/runs/51691133249, https://github.com/hgghjjjjhv555/M01/actions/runs/51691579789, https://github.com/hgghjjjjhv555/M01/actions/runs/51691930007, https://github.com/hgghjjjjhv555/M01/actions/runs/51692621523, https://github.com/hgghjjjjhv555/M01/actions/runs/51693118479, https://github.com/hgghjjjjhv555/M01/actions/runs/51693605938 and https://github.com/hgghjjjjhv555/M01/actions/runs/51693875996.

### Targeted cleanup after the full #104 classification — runs #105–#112

The #104 conflict/repeat register above was the baseline for this cleanup. The audit snapshot in this historical section is from the #112 artifact at 2026-12-25 01:09:13 UTC. CSS source in run #112 was the same as the full source validation in #111; #112 added test coverage only. Runs #114–#115 later removed the remaining exact repeats.

1. **Classification documentation — commit \`6bfc513\`, run #105 (\`51696556637\`):** added the complete report-based classification for all 73 conflict groups and all 70 exact-repeat groups. The run passed. This kept source unchanged and established the detailed historic row IDs used by the register.
2. **CSS15 avatar/theme ownership — commits \`c7ce0e8\`, \`44dc33f\`, \`a663317\`; final run #108 (\`51697699461\`):** split the opponent avatar selector from \`#own-avatar\`; CSS16 now owns the opponent's 34px dimensions while the own avatar retains its distinct 38px size. CSS15 no longer repeats CSS17's base-layer important back-button theme values or the own-HUD theme background/border/color. The back-button border width/style declarations remain as needed. New owner assertions cover both avatar targets and the Dark/AMOLED theme owners. Run #106 failed on an intermediate source-only commit before the standalone HTML was regenerated; run #107 was cancelled while the final synchronized update was being applied. The complete source/test/standalone state passed run #108. Metrics changed from 73/70 to 68/59.
3. **Canonical screen animation — commit \`b48e2fc\`, run #109 (\`51698341041\`):** removed CSS01's base \`screenIn\` animation and keyframes and CSS13's competing \`screenIn\` animation/keyframes. CSS13 retains \`backface-visibility\`; CSS14's \`ux-screen-enter\` is now the sole active-screen animation owner. Ownership tests reject the old assignments and require CSS14's reduced-motion override. Chromium tests verify \`ux-screen-enter\`, \`none\` under \`prefers-reduced-motion:reduce\`, and restoration when reduced motion is disabled. Metrics changed from 68/59 to 65/57.
4. **Duel board grid placement — commit \`a93f5de\`, run #110 (\`51698668243\`):** removed 16 redundant \`grid-column\`/\`grid-row\` declarations from CSS01 for eight duel pile/field selectors. CSS05 is the sole owner of all eight row/column pairs. Four pile \`transform:rotate(...)\` declarations were retained. Ownership assertions require CSS01 count zero and exactly one expected CSS05 owner per property. Metrics: 65 conflicts and 41 exact repeats.
5. **Setup/control alignment — commit \`8d734a4\`, run #111 (\`51698968054\`):** removed ten declarations from CSS13 that repeated canonical properties already provided by CSS01/CSS11: setup-bottom alignment, LP options and Start justification, LP choice direction, button alignment, filter-trigger alignment/justification/gap and filter-tab alignment. The group selector was split so the RTL direction rule still applies to filter tabs. Ten owner contracts prevent those declarations from returning. Metrics changed from 65/41 to 65/31.
6. **Button active-feedback verification — commit \`ac07205\`, run #112 (\`51699314268\`):** added ownership assertions for CSS08's touch brightness rule, CSS13's \`filter:none\` override and CSS11's \`.btn:active transform:scale(.975)\`. The browser test presses a visible test button and confirms the active filter stays neutral while the scale feedback remains. This proves the retained conflict is intentional; it was not removed. The CSS source did not change in #112.

#### Run #112 audit totals and cleanup deltas (historical; superseded by run #115)

| Measure | Initial #104 | Current #112 |
|---|---:|---:|
| CSS characters | 224,794 | 224,238 |
| CSS rules | 1,640 | 1,636 |
| Selector-expanded declarations | 7,213 | 7,159 |
| Important declarations | 3,198 | 3,180 |
| Conflict groups | 73 | 65 |
| Exact-repeat groups | 70 | 31 |
| CSS14 conflicts | 4 | 3 |
| CSS14 exact repeats | 0 | 0 |

The eight resolved conflict groups were the two obsolete \`screenIn\` keyframe transforms, the old \`.screen.active\` animation assignment, four opponent-avatar dimension duplicates, and the old own-HUD background collision. The 39 exact-repeat groups removed were two old \`screenIn\` opacity keyframe entries, eleven CSS15/CSS17 theme repeats, sixteen board placement repeats and ten CSS13 setup/control alignment repeats. The remaining same-file WebKit \`display\` fallback is deliberately retained and is not counted among cross-file exact repeats.

#### Visual and interaction regression evidence

The nine PNGs in each validation artifact — card detail portrait/landscape, deck-back before/after, duel portrait/landscape, setup compact landscape, setup landscape and setup portrait — were compared directly for runs #108, #109, #110, #111 and #112. All nine images were pixel-identical to the #108 baseline in every later run. This checks those captured states only; it is not a substitute for physical Android QA or exhaustive visual coverage.

Run #108, #109, #110, #111 and #112 all passed the complete workflow: generated standalone equality (33 inline assets), all 22 stylesheet parses, CSS ownership/repeat audit, and Chromium portrait/landscape tests. Run #112 also passed the new active-press interaction check. Run links:
- https://github.com/hgghjjjjhv555/M01/actions/runs/51697699461
- https://github.com/hgghjjjjhv555/M01/actions/runs/51698341041
- https://github.com/hgghjjjjhv555/M01/actions/runs/51698668243
- https://github.com/hgghjjjjhv555/M01/actions/runs/51698968054
- https://github.com/hgghjjjjhv555/M01/actions/runs/51699314268

The 31 remaining exact repeats and 65 conflict groups are not a request to blindly prune. Keep root/app-frame fallback, responsive/layout, theme, touch/scroll/hit-testing, focus and component-default declarations unless a specific owner test and behavior case prove they are redundant.

### Historical CSS conflict and exact-repeat classification — report snapshot from run #104

This section records the initial 73/70 inventory that was later reduced by the targeted cleanups documented immediately above. Its row IDs and dispositions apply to the #104 artifact snapshot, not to the current report. It classifies every entry in \`allConflicts\` and \`allExactRepeats\` in the workflow artifact \`css-ownership-report.json\`. The report was generated at 2026-12-25 00:31:46 UTC from the unchanged CSS source validated by run #103; run #104 only refreshed this document. IDs below are the report's ordered row numbers for this snapshot, not permanent source identifiers.

#### Classification method and how to read the counts

- The audit parses all 22 manifest-ordered stylesheets, splits comma-separated selectors into individual selector records, and keys each record by selector, property and enclosing at-rule context. Each declaration retains its source file, line, cascade layer, value and \`!important\` flag.
- The declared layer order in CSS00 is \`base, base-top, theme, background, board, icons, screens, touch, app-overrides\`. For normal declarations, later layers have priority. For important declarations, layer priority reverses: earlier layers win. Within the same layer, specificity and then source order still matter. Container/media/keyframe contexts must not be collapsed into one global comparison.
- A conflict group is an audit overlap, not a proven defect. The 73 groups comprise 70 groups with different values and three groups where the values match but the \`!important\` status differs (#50, #52 and #65). The \`.icon\` width, height and stroke-width groups (#01–03) each have three declarations, so those three groups have three occurrences; the other 70 groups have two.
- An exact-repeat group has two cross-file occurrences with one normalized value and the same importance flag. All 70 exact-repeat groups meet that definition; 58 are normal declarations and 12 are \`!important\`. None is a same-file repeated group. They can still be intentional ownership reassertions, so they are not automatically safe to delete.
- The one remaining same-file conflict is #32: \`.catalog-card>b\` declares \`display:block\` followed by \`display:-webkit-box\` in the same rule. This is the deliberate WebKit line-clamp fallback and must be preserved.

#### Conflict register — all 73 groups

| IDs | Selector and property | Evidence / interpretation | Disposition |
|---|---|---|---|
| 01–03 | \`.icon\`: \`width\`, \`height\`, \`stroke-width\` | CSS01 base uses 18px/18px/1.7; CSS03 theme and CSS06 icons use 20px/20px/1.8. Three occurrences per group; the later specialized icon layers converge on the same presentation. | Intentional layered icon sizing. Preserve; consider documenting CSS06 as the final icon owner rather than deleting a default blindly. |
| 04–14 | \`:root\`: \`--bg\`, \`--bg2\`, \`--panel\`, \`--panel2\`, \`--panel3\`, \`--line\`, \`--line2\`, \`--r-sm\`, \`--r-md\`, \`--r-lg\`, \`--r-xl\` | CSS01 supplies base tokens; CSS03 theme supplies the active visual palette and smaller radius scale. | Intentional theme override. Preserve both default and theme values. |
| 15–16 | \`html min-height\`; \`body min-height\` | CSS01 defaults (100%/100dvh) are reset to 0 by CSS10's viewport/app-frame contract. | Intentional frame reset. Preserve; test safe-area and small viewport behavior on device. |
| 17 | \`body background\` | CSS01 radial baseline differs from the dedicated CSS04 background treatment. | Intentional background ownership. Preserve the dedicated background layer. |
| 18–19 | \`@keyframes screenIn\`: \`from transform\`, \`to transform\` | CSS01 and CSS13 define different transforms under the same keyframe name; CSS13 is later in the manifest. This is a keyframe-name collision, not an ordinary declaration-layer winner. | Review as a possible stale keyframe. Do not remove until all CSS/JS references and screen-entry behavior are checked in Chromium and on device. |
| 20 | \`.icon flex\` | CSS01 uses \`0 0 auto\`; CSS06 uses \`none\`. These are semantically equivalent flex shorthands (both compute to 0 0 auto). | Not a visual conflict. Normalize only as a separately tested style cleanup; no priority. |
| 21 | \`:root --gold\` | CSS01's muted-gold default is replaced by CSS03's active theme gold. | Intentional theme token. Preserve. |
| 22–23 | \`#app min-height\`; \`.screen-scroll width\` | CSS10 sets the frame min-height to 0; CSS13 constrains the setup scroll width. Other later, screen-specific width rules exist in CSS14, so width must be judged per screen/context. | Intentional responsive/frame behavior. Preserve; do not infer one width winner for every screen. |
| 24–26 | \`.player-avatar\`: \`border-radius\`, \`border\`, \`font-weight\` | CSS01 generic avatar is circular with a light border and weight 900; CSS05 gives duel-board avatars a 9px radius, board-color border and weight 800. | Intentional component-context override. Preserve. |
| 27 | \`.setup-bottom grid-template-columns\` | CSS01 uses asymmetric side minima; CSS13 uses flexible side columns and a protected center life-point column. | Intentional setup layout correction. Preserve. |
| 28–29 | \`.start-duel\`: \`min-height\`, \`min-width\` | CSS13 raises the target to 48px and removes the base minimum width so it can fit the setup grid. | Intentional touch/layout correction. Preserve. |
| 30–31 | \`.player-avatar\`: \`width\`, \`height\` | CSS01 uses 28px; CSS05 uses 30px for the board context. | Intentional board geometry. Preserve. |
| 32 | \`.catalog-card>b display\` | Same CSS01 rule contains \`display:block\` followed by \`display:-webkit-box\` for the two-line WebKit clamp. | Required compatibility fallback. Preserve both declarations in order. |
| 33 | \`:root font-family\` | CSS01 generic stack is superseded by CSS03's Tajawal/Cairo Arabic-aware theme stack. | Intentional typography/theme ownership. Preserve. |
| 34–37 | \`.deck-tile-copy b\`: \`font-size\`, \`overflow\`, \`text-overflow\`, \`white-space\` | CSS07 changes 10px/hidden/ellipsis/nowrap to 11px/visible/clip/normal so deck titles can wrap instead of being truncated. | Intentional readability override. Preserve; include long Arabic and Latin deck names in visual QA. |
| 38 | \`.filter-trigger display\` | CSS01's \`flex\` becomes CSS13's \`inline-flex\`, allowing the trigger to size as an inline control. | Intentional control geometry. Preserve. |
| 39 | \`.catalog-filter-drawer max-height\` | CSS01 27cqh versus CSS14 45cqh \`!important\`. | Intentional responsive override; one of CSS14's four retained conflicts. Preserve unless drawer design changes. |
| 40 | \`.catalog-advanced-filters grid-template-columns\` | CSS01 fixed five-column layout versus CSS14 \`auto-fit\` responsive columns \`!important\`. | Intentional responsive override; one of CSS14's four retained conflicts. Preserve. |
| 41 | \`.deck-card-thumb img object-fit\` | CSS02 \`cover\` versus CSS14 \`contain !important\`, chosen to show complete card artwork. | Intentional artwork treatment; one of CSS14's four retained conflicts. Preserve. |
| 42–43 | \`button:focus-visible\`: \`outline\`, \`outline-offset\` | CSS11 white 2px/3px focus ring versus CSS08 touch-layer gold 2px/2px. | Intentional focus presentation override. Preserve, but verify contrast and keyboard visibility in both themes. |
| 44 | \`.btn gap\` | CSS11 fixed 9px versus CSS13 relative \`.55em\`. | Intentional type-relative control spacing. Preserve. |
| 45 | \`.icon-btn min-width\` | CSS11 38px versus CSS08 touch-layer 44px. | Intentional hit-target floor. Preserve the 44px target. |
| 46–48 | \`.icon-btn\`: \`border-radius\`, \`background\`, \`border\` | CSS11 base control geometry is replaced by CSS03 theme treatment (12px radius, themed gradient and line token). | Intentional theme surface. Preserve. |
| 49 | \`.duel-shell height\` | CSS05 board sizing uses 100cqh; CSS09 presentation sets 100% \`!important\` inside the app frame. | Intentional duel frame fit. Preserve; verify rotated and compact-landscape cases physically. |
| 50 | \`.duel-top align-items\` | Both declarations say \`center\`; CSS09 additionally marks its value \`!important\`. | Same visual value; importance-only overlap. Do not classify as a visible defect. |
| 51–52 | \`.duel-top .player-hud\`: \`flex\`, \`margin-inline-start\` | CSS09 sets \`0 1 300px !important\`; \`margin-inline-start:auto\` remains the same value but gains importance. | Intentional HUD sizing/placement. Preserve; #52 is importance-only. |
| 53 | \`.player-hud background\` | CSS05 board panel token is replaced by CSS09's surface token. | Intentional duel HUD theme. Preserve. |
| 54–57 | \`.own-hud\`: \`gap\`, \`border-radius\`, \`background\`, \`width\` | CSS09 changes the own-player HUD spacing, capsule profile, surface and width for the presentation layout. | Intentional presentation override. Preserve. |
| 58–63 | \`.arena-mat\`: \`border-radius\`, \`border\`, \`background\`, \`box-shadow\`; \`.zone.has-card box-shadow\`; \`.center-chip border\` | CSS09 replaces the older board texture/edge glow with the current flatter surface, card-zone shadow and accent divider. | Intentional duel visual design. Preserve pending any deliberate board redesign. |
| 64–66 | \`.hand-row\`: \`--hw\`, \`align-items\`, \`height\` | CSS09 changes card width scaling and saves vertical space; #65 keeps \`flex-end\` but adds \`!important\`. | Intentional hand sizing/positioning. Preserve; #65 is importance-only. |
| 67 | \`button:active filter\` | CSS08 supplies \`brightness(1.2)\`; CSS13 later sets \`filter:none\`, suppressing that touch-layer active feedback. | Verify interaction intent. This may be deliberate to prevent a visual filter, but it is the clearest user-feedback question; test real press/release on touch hardware before changing. |
| 68 | \`.screen.active animation\` | CSS13 uses \`screenIn\`; CSS14 later uses \`ux-screen-enter\` in the same app-overrides layer. The latter is the expected active-screen animation owner. | Likely stale CSS13 assignment/keyframes. Confirm transitions and reduced-motion behavior before removal; retain CSS14's reduced-motion rule. This is the fourth retained CSS14 conflict. |
| 69–72 | Opponent \`.player-avatar\`: \`width\`, \`min-width\`, \`height\`, \`min-height\` | CSS15 declares 38px \`!important\`; CSS16 later declares 34px \`!important\` for the same opponent selector/context. CSS15 also shares a rule with \`#own-avatar\`, so deleting the declaration from the grouped rule can unintentionally change the own avatar. | Strong cleanup candidate only after splitting the shared selector and adding separate owner guards for opponent and own avatar. CSS16's 34px is the current opponent winner by same-layer source order. |
| 73 | Dark-theme \`.own-hud background\` | CSS15 app-overrides \`#141618 !important\` versus CSS17 base-layer \`#1b1e21 !important\`. Important layer priority reverses, so CSS17's earlier base layer wins. | Candidate stale CSS15 declaration. Split shared theme selectors before pruning and guard both Dark and AMOLED HUD surfaces. |

#### Exact-repeat register — all 70 groups

All 70 rows below are exact cross-file repeats (two occurrences, one normalized value and matching importance). The ID ranges refer to the report order.

| IDs | Repeated selectors / properties | Files | Classification |
|---|---|---|---|
| 01–04 | \`html margin\`; \`body margin\`; \`#app position\`; \`#app overflow\` | CSS01 / CSS10 | Root/frame baseline is reasserted by app-frame ownership. Harmless today; future consolidation candidate if CSS10 is kept as canonical frame owner. |
| 05–07 | \`.screen overscroll-behavior\`; \`@keyframes screenIn from opacity\`; \`@keyframes screenIn to opacity\` | CSS01 / CSS13 | Screen scrolling reassertion plus same-name keyframe opacity repeats. Keep scrolling ownership; review the keyframe family with conflicts #18–19 and #68. |
| 08–11 | \`.icon fill\`, \`stroke\`, \`stroke-linecap\`, \`stroke-linejoin\` | CSS01 / CSS06 | Shared SVG glyph baseline repeated in icon layer. Same values, no visual defect; possible ownership consolidation later. |
| 12–13 | \`.filter-trigger justify-content\`; \`.lp-options justify-content\` | CSS01 / CSS13 | Same-value layout reaffirmation across base/setup layers. Low-risk future cleanup only with owner tests. |
| 14–20 | \`html width/height/overflow\`; \`body width/height/overflow\`; \`#app height\` | CSS01 / CSS10 | App-frame dimensions are deliberately repeated. CSS10 is the explicit frame owner; remove only after verifying base fallback requirements. |
| 21–22 | \`.player-avatar display\`; \`place-items\` | CSS01 / CSS05 | Generic and board avatar alignment agree; retaining base fallback is reasonable. |
| 23–24, 27, 44, 47–49, 54–57 | \`.character-track touch-action/overscroll-behavior-x\`; \`.deck-preview touch-action\`; \`.deck-tile-grid overscroll-behavior\`; \`.catalog-results-scroll overscroll-behavior\`; \`button cursor/-webkit-tap-highlight-color\`; \`svg.icon\`, \`.card-art-image\`, \`.board-card-image\`, \`.art-glyph pointer-events\` | CSS01/CSS08, CSS11/CSS08, CSS08/CSS10 | Touch/scroll/hit-testing contracts are repeated at relevant owners. Do not remove without native gesture and nested-scroller tests. |
| 25–26, 45–46, 50–53 | \`.setup-bottom align-items\`; \`.start-wrap justify-content\`; \`.filter-trigger align-items/gap\`; \`.btn align-items/justify-content\`; \`.lp-choice direction\`; \`.filter-tabs align-items\` | CSS01/CSS13, CSS11/CSS13 | Same-value component layout reaffirmations. Low priority; retain until component owners are consolidated. |
| 28–43 | Eight duel grid children (\`.pile-deck-opponent\`, \`.pile-extra-opponent\`, \`.pile-extra-own\`, \`.pile-deck-own\`, \`.opponent-side-stack\`, \`.own-side-stack\`, \`.field-opponent\`, \`.field-own\`) each repeat \`grid-column\` and \`grid-row\` | CSS01 / CSS05 | Sixteen exact placement repeats. CSS05 board layer is the natural canonical owner; future cleanup candidate after tests confirm every pile/field position in both orientations. |
| 58–59 | \`#app visibility:visible !important\`; \`#home-screen::before pointer-events:none\` | CSS09/CSS10; CSS10/CSS13 | Visibility is an explicit app-frame safeguard; decorative pseudo-element hit-testing is harmless reassertion. Preserve until overlay/orientation and home interaction tests cover both. |
| 60–70 | Dark/AMOLED back-button \`color\`, \`background\`, \`background-image\`, \`box-shadow\`; Dark own-HUD \`border-color\`; AMOLED own-HUD \`background\` and \`border-color\` | CSS15 / CSS17 | Eleven identical \`!important\` theme repeats. CSS17 base-layer important rules win over CSS15 app-overrides important rules. Strong deduplication candidate, but CSS15 rules contain grouped selectors; split and guard each back-button/HUD target independently first. |

Counts reconcile exactly: 70 repeated groups = 58 normal + 12 important. Within the duel grid-placement family, the 16 groups are eight selectors multiplied by two properties. Within the theme-repeat family, IDs 60–67 are eight back-button properties (four per theme), and IDs 68–70 are three own-HUD properties.

#### Prioritized follow-up, without source deletion in this classification pass

1. **High — validate interaction feedback:** inspect #67 (\`button:active filter:none\`) on actual touch hardware and confirm whether active feedback is intentionally removed. Keep the focus-ring override #42–43 and verify contrast in Dark/AMOLED.
2. **High — safely isolate competing theme owners:** review #60–70 and #73. CSS17 is the winner for identical important repeats and the Dark own-HUD background; before removing CSS15 declarations, split any comma-grouped selectors and add owner tests for each separate target.
3. **High — split avatar ownership before cleanup:** review #69–72. The 34px opponent declaration in CSS16 wins over CSS15's 38px, but CSS15's shared selector also styles \`#own-avatar\`; isolate the opponent selector before changing it.
4. **Medium — resolve screen animation ownership:** inspect #18–19, #68 and exact repeats #06–07. Verify all references to \`screenIn\`, \`ux-screen-enter\`, screen activation and reduced-motion; only then remove dead assignments/keyframes.
5. **Medium — consolidate the 16 board placement repeats:** make CSS05 the explicit owner for the eight board grid children, preserving CSS01 fallbacks only if a real non-duel use exists. Add portrait/landscape assertions for each zone/pile.
6. **Low — root/frame and touch reaffirmations:** consider consolidating #01–04 and #14–20 under CSS10 only after confirming no independent document/embed use. Keep touch and pointer contracts (#23–24, #27, #44, #47–49, #54–57) until native gesture tests exist.
7. **Preserve by design:** theme token overrides, the four CSS14 contextual differences, the CSS01 WebKit display fallback, responsive setup/catalog geometry, focus rings and the duel board/HUD presentation differences. A zero-conflict report is not the goal.

This classification is a source/layer/context review, not a claim that every entry has been exercised on every device. The report does not replace computed-style checks for every state, and Chromium mobile emulation is not physical Android validation. No CSS or JavaScript source was edited as part of this classification; it only changes the audit record and next-step ordering.

### What the passing tests do not prove

- Chromium uses emulated mobile viewports and Playwright input. Long-press is tested through the routed pointer path in a mobile viewport, not native Android touch-and-hold. This is not physical Android QA.
- Browser reload persistence is now covered for the synthetic groups and imported YDK cards. That does not prove Android app process-kill/restart behavior, storage migration across future app versions, or recovery from a write interrupted by device shutdown.
- Storage quota/write failures are simulated for selected group/library/deck operations. This is stronger than a UI-only success check, but it is not exhaustive coverage of every browser storage failure mode or every persisted setting.
- YDK and JSON import/export are exercised with real browser file inputs/downloads and representative valid/invalid fixtures. Broader legacy-file compatibility, malformed-file fuzzing and large-library stress remain separate tasks.
- The smoke suite is a UI/data-flow regression suite, not an end-to-end game test. The branch does not establish a real duel-rules engine, complete card-effect resolution, multiplayer/network services or an AI opponent.
- The active catalogue adapter is still the legacy Yu-Gi-Oh provider; a separate Scryfall MTG adapter exists but is not active. The visible project branding and intended game/data identity still need an explicit product decision before resource/offline work.
- The 41 character profiles render, but their current source records do not provide a full local character-art package; many entries therefore use the initial/fallback portrait. The artwork inventory and local licensing/packaging are not yet complete.
- The builder verifies template tokens, duplicate HTML IDs and byte-for-byte generated-output equality; it parses classic JavaScript but does not execute the application. Runtime behavior is covered by the separate internal and Chromium suites.

### CI hardening and remaining reproducibility work

- Workflow is read-only with permissions: contents: read; it serializes validations for the active branch and does not cancel an active run.
- CI does not run CSS refactor scripts, rewrite source/template/manifest/HTML, or create/push commits. It runs node tools/build-ui.mjs --check against committed files.
- Direct dependencies are pinned to playwright@1.66.1 and postcss@8.5.35.
- All three GitHub Actions are pinned to immutable commit SHAs. The pinned v4 action commits still emit a Node 20 deprecation warning because the runner forces Node 24; the warning has not failed the runs.
- There is no package.json or package-lock.json. Direct tool versions are pinned in the workflow, but transitive dependency resolution is not fully locked. Add a minimal tooling manifest and lock file only as a separately validated reproducibility improvement; do not add a runtime dependency to the standalone app.

### Completed, remaining and not-yet-proven

Completed with current-source and passing-run evidence: 28 CSS/11 JS modular source layout; ordered standalone builder; CSS ownership migrations through CSS27 (including Deck Manager, Deck Detail, Character Library, Settings, Catalog, Modal, navigation, scrolling and motion ownership); shared character-art and library-card surface ownership moved from CSS14 to CSS20/CSS23/CSS24 and validated by Run #272; Setup scroll/shell/back-icon ownership moved into CSS13 and legacy Setup back-theme duplicates removed in favor of CSS17, validated by Run #274; Catalog page-specific surfaces moved from CSS14 to CSS26 and validated by Run #278; Settings group surface rules moved from CSS14 to CSS25 and validated by Run #280; read-only serialized CI; immutable action pins; zero exact-repeat CSS groups; four intentional contextual differences retained; global theme/icon/button/filter-trigger/character-library ownership consolidated outside the duel board; CSS18 settings-dialog ownership; CSS21 custom-select ownership; CSS15/CSS16 avatar/theme ownership; CSS13 filter counter/expanded-trigger surfaces and screen animation are consolidated with reduced-motion coverage; CSS11 primary-action surfaces and selected-card markers are neutral white, CSS11 active-filter/toggle fallbacks are graphite/white, and CSS17 supplies the shared neutral surface for non-primary controls and the Deck Manager YDK import action; Deck Manager secondary-text color is consolidated into CSS23; neutral button press-filter behavior and transform feedback; safe group create/rename/delete behavior; YDK and JSON import/export round trips; invalid JSON import preservation; browser reload persistence; route-history normalization after reload; rollback of selected deck/catalogue/library changes when local persistence fails; 89 internal self-tests; Run #171 full build/parse/ownership/Chromium pass; four remaining contextual CSS differences; duel portrait/landscape and card-detail portrait/landscape screenshots pixel-identical between Runs #170 and #171.

Still remaining: physical Android QA; process-kill/restart and interrupted-write verification on the actual target device; broader import compatibility/fuzz testing; decide on package manifest/lockfile; verify locally packaged character/card artwork; resolve product/game identity and the active card-data provider; preserve the four documented CSS contextual differences unless a concrete regression justifies changing them.

Not established: full Yu-Gi-Oh or MTG rules/effects implementation, AI, multiplayer/network services, full offline resource packaging, Android physical-device correctness, exhaustive deck/library file compatibility, or final product readiness.

### Roadmap from the verified state

1. **Validate the standalone build on the actual Android device.** Test portrait/landscape, native long press, nested scrolling, custom dropdowns, safe areas, deck workflows, settings/dialogs/card details, and Dark/AMOLED. Record Android version, browser/WebView, viewport and observed defects. Chromium emulation is not a substitute.
2. **Finish device persistence and data recovery.** Verify groups and decks survive closing/reopening the actual app, low-storage conditions, app restart during writes, and import/export through the device file picker. Keep a backup before any destructive data migration.
3. **Close the reproducibility gap.** Decide whether repository tooling should have a minimal package.json/package-lock.json; keep the app itself dependency-free and preserve read-only CI.
4. **Settle the game/resource identity before offline packaging.** Confirm whether the delivered product is Yu-Gi-Oh or MTG, make the active provider and card schema consistent with that decision, and inventory the real local card and character artwork. Do not present the current fallback/demo database as a complete offline catalogue.
5. **Define the actual duel/runtime boundary.** Select the intended rules/effects engine, then test real card/duel paths before claiming AI, full gameplay or multiplayer support.
6. **Preserve the remaining four CSS contextual differences.** They are documented and whitelisted; change them only when a real UI regression is demonstrated. Keep duel-board geometry and touch/accessibility contracts protected.
7. **Keep main unchanged.** Prepare an integration proposal only after device validation and only when explicitly requested. Do not merge without approval.

### Scope of this documentation update

This revision records the validated state through Run #171: global CSS ownership consolidation outside the duel board; reduction from 41 conflict groups to four documented contextual differences; zero exact repeated groups; synchronized standalone HTML; and a full build/parse/ownership/Chromium pass. Duel and card-detail screenshots are pixel-identical between Runs #170 and #171. The functional storage/import/export/reload work and historical failed-run records remain documented below. The r10–r30, Run #104 and Run #112 registers remain historical evidence. UI-ARCHITECTURE.md remains the single maintained UI architecture, validation history and roadmap reference; UI-CONSOLIDATION-PLAN.md remains deleted.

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


## Validation record — 25 December 2026 (r31–r32)

### Compact landscape expansion — 811×384

Runs 51805677478 through 51808223782 expanded the Chromium touchscreen smoke suite from the previously validated duel/deck screens to cover the lobby, global settings, About page, full card catalogue, advanced filters, card details, and both tabs of the character library at 811×384.

The intermediate failures are retained because they distinguish test assumptions from confirmed UI defects:

- Run #180 (08aafab3) initially required the lobby settings button to measure exactly 44 CSS pixels. Chromium returned 43.997px because of subpixel transform rounding; the button was not undersized in its authored CSS. Run #181 (87cf4728) changed the lower bound to 43.5px.
- Run #181 then exposed an incorrect settings-scroll assertion. The screen #settings-screen, not its .screen-scroll child, owns vertical scrolling. The child intentionally remains overflow:visible and grows to the full 960px content height. Run #182 (6ec4a7b8) now asserts the correct owner and verifies that the music-volume row is reachable at the bottom of the screen scroll.
- Run #182 exposed another test-target mistake: the five native .advanced-select elements are intentionally clipped/hidden to 1px because the application renders custom listbox triggers on top of them. The test was changed to measure the visible .custom-select-shell.is-advanced-select .custom-select-trigger controls instead of treating the hidden source selects as visible controls.
- Runs #183–#186 progressively tuned the compact catalogue filter drawer. The first 20dvh height did not contain the 44px custom triggers; 26dvh and then 28dvh still left the last control partially beyond the drawer. At 28.5dvh, all five visible triggers fit within the drawer tolerance, at least 50px remains for the results region, and the 62px selection bar remains inside the viewport. Run #186's remaining failure was a missing arrow function in the test expression (width => width <= 1.1), not an application failure.
- Run #187 reached the two-step back-navigation sequence and timed out because the test issued the second back tap inside the application's 520ms repeated-navigation guard. The guard was kept intact; the test now waits 540ms before the next back action.
- Run #188 (dd660402) passed the expanded smoke suite. It verifies the lobby's three primary actions, settings scrolling, About return action, filter drawer, card detail overlay and close target, deck screens, duel, ordinary-tap action sheet and in-duel settings.

### Custom character-library card regression and repair

Run #189 (d2aca09d) added an actual user-interface flow that creates a custom character-deck copy, rather than testing only the empty tab. This exposed a real compact-landscape defect: with three columns, a custom library tile measured approximately 254×391px in an 811×384 viewport. The card extended below the screen, so the name and metadata were not visible without scrolling.

The first five-column implementation in Run #190 (d6506be4) produced the required geometry but temporarily added a fifth CSS ownership conflict by appending a competing rule at the end of CSS14. The ownership audit correctly rejected that duplicate, before Chromium ran. No audit exception was added.

Run #191 (7bd56931) contains the final implementation. The five-column value is integrated into the existing landscape/short-height responsive owner in CSS14, and the later wide-screen three-column rule is scoped so it does not override the compact-landscape layout. The deck-manager preset grid retains its independent three-column rule.

The successful Chromium report and screenshots establish these exact results:

- Character library: 41 character entries, five columns, screen is the vertical scroll owner, no horizontal page overflow. Content height is 2,347px at a 384px client height; the last row remains reachable by scrolling.
- Custom library empty state: the explicit empty-state message remains visible before any custom character deck is created.
- Custom library populated state: creating Chromium Character QA through the visible button and save dialog produces exactly one library tile. At 811×384 the tile measures 148.06×227.78px, from y=118 to y=345.78, and remains fully inside the viewport. Its character artwork, saved name and deck metadata are visible; the empty-state message disappears.
- Catalogue filters: the drawer measures about 109.44px high; all five custom triggers measure about 149×44px and fit inside it. The result area retains 50px, and the 62px selection bar ends at approximately y=381.44, inside the 384px viewport.
- Card details: panel width about 373px, artwork 100×145.75px, and close control 44×44px; all remain inside the viewport.
- Lobby: all three primary buttons measure about 221×56px and remain inside the viewport; no horizontal overflow.
- Settings: the screen itself owns scrolling (972px scroll height / 384px client height); the audio controls are reachable at the bottom.
- The About page return action, the 45-tile deck manager, deck detail, duel board, two 56px action-sheet choices, and the scrollable in-duel settings modal also pass.

### r31–r32 final CSS audit snapshot

Run #191 passed every workflow step: standalone HTML byte-for-byte verification, all 23 CSS parses, CSS ownership/repeated-declaration audit, Chromium portrait/landscape tests, and artifact upload.

The css-ownership-report.json artifact reports:

- 23 stylesheets; 221,444 total characters; 1,620 rules; 7,074 declarations (3,229 important declarations).
- Zero unlayered rules.
- Four conflicting selector/property groups and zero exact repeated groups. The four retained groups are the previously classified contextual/fallback or responsive pairs; the compact library change did not add a new conflict.
- CSS14: 65,329 characters, 397 rules, 1,760 declarations and 966 important declarations.

The expanded tests use Playwright Chromium with mobile/touch emulation. They are not a physical Android device test. Hardware scrolling, native touch-and-hold, device rotation, and persistence after a real app restart remain to be checked on an Android device.

The active branch remains ui/group-editor-and-duel-polish at 7bd56931b89c3854e0692071e498f5cbce937319. main remains 62401e3fc66746d013bb882c9df48ef0c519634d; no merge or pull request was performed.


### r32 follow-up — selecting a saved custom character deck

Run #193 (`51814175074`) adds a real selection step after the custom character deck is created and rendered. Chromium taps the new custom-library tile, waits for navigation back to Duel Setup, and verifies the deck picker now selects the saved custom deck ID and displays the name “Chromium Character QA”. The measured report confirms the active screen is setup-screen and the selected option is the newly created custom deck. The test then reopens the character library and continues the existing export/import and deck-manager checks.

Run #193 passed every workflow step: standalone HTML verification, all 23 CSS parses, the four-conflict/zero-exact-repeat ownership audit, Chromium portrait/landscape and touchscreen flows, and artifact upload. This extends Run #191's create-and-render coverage to the actual choose-this-custom-deck action; no application source or CSS changed in this follow-up.

Current branch head after this test-only addition: 448dbec0bceaff3785f107e8ee7031c622345d68. main remains 62401e3fc66746d013bb882c9df48ef0c519634d; no merge or pull request was performed.

### r33 — custom-character library JSON round-trip and reload persistence

Test commit `3e9aff282400b5dde110c384ce8f6d8f5e2edea6` extends the existing real UI journey to cover the custom-character library record, not only ordinary deck records. The Chromium test now asserts that the exported JSON contains both:
- the `customCharacterDecks` entry named “Chromium Character QA” with the exact saved `deckId`;
- the matching deck object in `decks` with that same ID and name.

After importing that exported JSON through the visible file input, the test opens the custom-library tab and confirms exactly one tile is rendered with the unchanged deck ID and saved name. It then attempts an invalid over-limit JSON import and verifies that this rejected import leaves the already imported custom-character tile and reference intact.

The first run, #195 (`51817629842`), passed standalone build verification, all CSS parsing, and CSS ownership audit, and progressed through the new custom-character export/import/reload assertions. It failed only at the final pre-existing back-navigation assertion: the new test returned to the deck manager from Duel Setup directly, leaving the route stack as home → setup → decks, while the final test expected home → decks. The observed active screen after one back action was setup, consistent with that route stack; this was a test-sequence assumption, not a defect in the application back button.

Test-only commit `247b642e2819b7d87aefa8fe6350e97f92b7513b` restores the original navigation baseline after the persistence check: return from Setup to the lobby, then open the deck manager from the lobby. Run #196 (`51817882859`) passed the complete workflow, including standalone HTML verification, all 23 stylesheet parses, CSS ownership/repeated-declaration audit, the full Chromium portrait/landscape touchscreen journey, and artifact upload. The run's report shows the custom deck was created, rendered and selected; the JSON round-trip, rejected-import preservation, post-reload library rendering and post-reload selection assertions all completed without failure.

Run #196 artifact: `17859924261` (2,310,611 bytes; retained through 1 January 2027).
No application source or CSS changed in r33; only `tests/ui-smoke.mjs` and this validation record changed. The active branch is `ui/group-editor-and-duel-polish`; main remains `62401e3fc66746d013bb882c9df48ef0c519634d`. No pull request or merge was created.

### r34 — compact-landscape duel-board enlargement and HUD/zone verification

The short-landscape duel board previously reserved `60px` of the board stage for the opponent hand. At the user's `811×384` viewport, the hand sat inside that reserved top area while the center of the duel's top bar remained unused. That unnecessarily reduced the container height available to calculate the card-cell dimensions.

Source commit `d5915b66ca9bcb4d9700648bdc83c36ed009f737` updates the existing short-landscape container rule in `src/ui/styles/17-cascade-ownership-and-component-fixes.css`:
- The board stage top padding changes from `60px` to `0`.
- The opponent hand is moved to `top:-58px`, into the free center lane of the top HUD row between the turn indicator and opponent HUD.
- The center phase lane remains `40px`; card aspect ratio and board row/column structure are not changed.

The test now measures the real `811×384` layout and guards the main interaction/placement contracts: opponent hand stays above the stage; the mat remains inside the viewport and above the player's hand; both HUDs remain compact; player/opponent avatar, name, “Life Points” label and numeric LP occupy separate positions; the yellow-on-blue default SVG avatar is present for both players when no personal photo is stored; both graveyards and banish piles remain on the correct outer sides of their monster rows; each field-spell zone remains on the correct side of its monster row; and the phase control keeps a square 58×58px untransformed layout with a circular projected surface.

#### Measured result at 811×384

The previous successful baseline (Run #197, `51818373578`) measured the mat at about `170.87×135.76px` in its transformed viewport rectangle, with an untransformed layout box of `167×148px`. After the hand relocation, Runs #201–#203 report:
- Mat transformed viewport rectangle: `267.99×189.15px`.
- Mat untransformed layout box: `260×208px`.
- Opponent hand: `216×58px`, at `x=297.5,y=10`, ending exactly at the stage top (`y=68`); it does not cover the field.
- Player HUD: `191.27×54px`, at `x=7,y=301.63`; opponent HUD: `210×54px`, at `x=594,y=10`.
- Player avatar: `36×36px`; opponent avatar: `40×40px`. Both default SVG silhouettes render with blue `rgb(23,75,136)` backgrounds and yellow `rgb(255,223,75)` head fill.
- Names, LP labels and LP values remain in distinct vertical cells for both players; no overlap assertions fail.
- Mat bottom remains at about `271.16px`; player hand begins at `283.27px`, leaving about `12.1px` separation.
- The action sheet remains `540×171.39px`; its neutral close button is `36×36px` with background `rgb(27,30,33)` and foreground `rgb(242,243,244)`. The two action choices are `56px` high.
- No horizontal document overflow at 811px.

The width of the transformed mat increased by about 57% versus the previous 811×384 baseline, and its transformed height by about 39%. The actual card aspect ratio remains unchanged; the gain comes from reclaiming stage height rather than stretching the card artwork.

#### Validation attempts and retained failure causes

- Run #198 (`51820523242`), commit `d5915b66`: failed at the generated standalone-build check because the source CSS had changed but `MTG-ENDLESS-v13-UX-v14-Final.html` had not yet been regenerated. No CSS parsing or Chromium tests ran in this attempt.
- Commit `f34e7659f148b4e1056c66ba87f653eba5c5f0a4` regenerated the embedded CSS17 block in the standalone HTML. The workflow then confirmed byte-for-byte build equality.
- Run #199 (`51820909777`): build, CSS parsing and ownership audit passed. Chromium reached the enlarged-duel measurement but the test had not locally declared the phase rectangle, so it read the global phase label string instead. This was an incomplete test measurement, not a layout regression.
- Run #200 (`51821353253`): after adding the local phase rectangle, the assertion compared the transformed bounding rectangle to a strict 1px circle tolerance. The 3D projection produced a `1.17px` width/height difference even though the untransformed button layout was exactly `58×58px`. The test was corrected to assert the original layout box dimensions, while still checking that the projected control remains at least 40px in both dimensions and has a 50% border radius.
- Run #201 (`51821754653`) passed the full workflow, including standalone build, all 23 CSS parses, CSS ownership audit, and Chromium portrait/landscape.
- Run #202 (`51822206629`) passed the full workflow after hiding the transient toast before capturing the compact-landscape duel screenshot.
- The first Run #202 screenshot still caught the toast's opacity transition in progress. Test-only commit `040f4577043a89a3ca03cc08ab4b413a78f04329` waits 240ms after removing the toast's visible class, so the saved screenshot represents the unobstructed board.
- Run #203 (`51822557431`) passed every workflow step, including the clean screenshot and artifact upload. Its artifact is `17862702451` (2,352,181 bytes; retained until 1 January 2027).

The final CSS audit for Run #203 reports 23 stylesheets, 221,461 characters, 1,620 rules, 7,075 declarations, 3,230 important declarations, zero unlayered rules, four classified contextual/fallback conflicts and zero exact repeated groups. CSS17 is 36,864 characters, 126 rules and 1,422 declarations; the compact-board change adds no new CSS ownership conflict.

This remains a Playwright Chromium touch-emulation result, not a physical Android device test. Hardware scroll, native touch, rotation and device-specific viewport/browser chrome still need verification on the actual phone. The active branch remains `ui/group-editor-and-duel-polish`; main remains `62401e3fc66746d013bb882c9df48ef0c519634d`. No PR or merge was created.
