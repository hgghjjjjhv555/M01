# UI consolidation: verified plan (2026-12-24)

Baseline: `8dfb54c45fcc5939f7254ecc3b6d3e35773500c6` on `ui/group-editor-and-duel-polish`. No merge to main authorized.

## Findings
- The existing manifest already lists 22 CSS and 11 JS assets, plus an HTML template. Do not start a second, competing 10+10 split.
- `MTG-ENDLESS-v13-UX-v14-Final.html` is the generated standalone output, not an immutable original. The UI validation workflow rebuilds and may commit it automatically. Git history preserves earlier revisions; identify and pin a known pre-change commit before treating any copy as a baseline.
- No root `server.js` was found at this baseline. A server and a new `index.html` are not required to continue the current modular build. If a separate development entry point is later needed, design and test it explicitly.
- The number of files is not a quality criterion. CSS14 still contains legacy overrides; the existing ownership audit and full conflict inventory are the starting point.
- Cascade order, layers, importance, media/container conditions and specificity matter. Matching declarations alone do not prove safe removal.

## Execution order
1. Record a known-good commit and generated output; verify current CI and branch head. Keep main untouched.
2. Continue small CSS14 ownership transfers, preserving computed styles across themes, portrait/landscape, and container conditions. Distinguish intentional responsive overrides from redundant declarations. Extend ownership checks per selector/property/context.
3. Verify each batch with build/check, CSS parsing, ownership audit, and Chromium smoke tests. Check touch interactions and screenshots; do not claim real Android verification from emulation.
4. Review JS responsibilities and dependencies before any moves. Preserve script order, globals, event handlers and storage compatibility. Avoid renaming or splitting solely to hit a file count.
5. Once ownership is stable, decide whether CSS14 can be retired and whether a separate index/server is useful. Keep standalone output available and test any new entry point independently.
6. Record results, remaining conflicts and failures in the existing UI architecture document. No merge to main without explicit approval.

## Limits
No guarantee that a component can always be changed in one file: layout, theme, responsive rules and interactions can cross boundaries. Reduce !important only with cascade-aware verification; important declarations reverse layer precedence.
