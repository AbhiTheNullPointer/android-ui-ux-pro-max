# UI quality checklist and report

Mark each item Passed / Failed / Warning / Not verified. Static checks: `scripts/search.mjs check <root>`.

- Visual hierarchy: one primary action; clear title > body > supporting levels.
- Spacing consistency: 4dp grid, named dimens, 16dp margins on compact.
- Typography: TextAppearance styles, sp only, at most 2 families, no fixed-height text.
- Color: semantic roles only, no hex in layouts, contrast >= 4.5:1 (text) / 3:1 (UI) in light and dark.
- Buttons: one filled per section, consistent variants, verb-first labels.
- Touch targets: >= 48dp.
- Responsive: rail from 600dp, list-detail on tablets, expanded rail from 1200dp, no clipping at 320dp, landscape and split-screen usable, grid spans computed.
- Light/dark: values-night present, both inspected.
- XML quality: no invented attributes, shallow hierarchy, FragmentContainerView, RecyclerView for lists, no deprecated widgets.
- Java logic: no work on the UI thread that blocks, no deprecated APIs, state survives rotation, listeners cleaned up.
- Accessibility: contentDescription, headings, error announcement, focus order, TalkBack-friendly rows, 200% font scale.
- States: loading, empty, error, content, offline.
- Navigation: consistent, predictable Back, bottom nav 3-5 items.

## Report template
```
UI quality report
Scope: <screens/files>
Verification performed: <gradle build? lint? static check? emulator? (state exactly what ran)>
Passed: ...
Failed: ...
Warnings: ...
Not verified (needs device/emulator): ...
Suggested improvements: ...
Changed files: ...
```
Never write "tested on device" unless a device or emulator run actually happened.
