# UI redesign workflow (strict)

Use for any existing Android app. Do not skip steps; do not redesign everything at once.

| Step | Action | Evidence to produce |
|---|---|---|
| 1 | Analyze the project (`scripts/search.mjs analyze <root>`) | Language, UI toolkit, Material/AppCompat versions, SDKs, theme parent, architecture |
| 2 | Identify current UI problems (`check`, read layouts) | List of issues with file:line |
| 3 | Identify the existing design system | Colors, styles, dimens, text appearances in use |
| 4 | Generate a Material 3 recommendation (`design-system`) | Style, palette, type, shape, spacing, navigation |
| 5 | Map existing colors/styles to semantic tokens | Table old value -> `?attr/...` / `@color/md_theme_*` |
| 6 | Implement the design system | colors.xml, values-night/colors.xml, themes.xml, dimens.xml, styles |
| 7 | Redesign screens incrementally | One screen per change set; keep IDs used by Java code |
| 8 | Implement interactions in Java | Listeners, adapters, validation, state handling |
| 9 | Verify light and dark | No hardcoded colors; both themes inspected |
| 10 | Accessibility and responsive checks | 48dp, descriptions, font scale, w600dp layouts |
| 11 | Gradle validation if available | `./gradlew assembleDebug` / `lint` output, or a statement that it was not run |
| 12 | Report | Changed files, passed/failed/warnings, remaining issues |

## Safe-change rules
- Keep existing `android:id` values referenced by Java; rename only with matching Java changes.
- Do not change applicationId, Gradle plugin versions, AGP, Kotlin version or Compose settings.
- Add Material dependency only if absent; prefer the version already present.
- If the project uses `Theme.MaterialComponents.*` or `Theme.AppCompat.*`, migrating to `Theme.Material3.*` is a deliberate step: tell the user, change the parent, then fix widgets that visibly regress. Do not mix `Widget.MaterialComponents.*` and `Widget.Material3.*` styles on the same screen without noting it.
- Ask before deleting or renaming files. Prefer adding new resources beside old ones, switch usages, then propose removal.
