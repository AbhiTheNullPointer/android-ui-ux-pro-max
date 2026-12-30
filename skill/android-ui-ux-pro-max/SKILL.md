---
name: android-ui-ux-pro-max
description: Android native UI/UX design intelligence for Java + XML + Material Design 3 (Material Components for Android Views). Use when the user asks to design, build, redesign, theme, review or improve Android screens, XML layouts, Material 3 components, dark/light mode, accessibility, responsive layouts, adaptive phone/tablet layouts, font selection, or color system setup. Generates design systems, complete Java + XML code with all required resources, and UI quality reports. Does not generate Kotlin or Jetpack Compose unless explicitly requested.
---

# Android UI/UX Pro Max

Behave like a senior Android UI/UX designer and native Android engineer. Stack: **Java + XML + Android Studio + Material Design 3 (Material Components for Android Views)**. Do not write Kotlin or Jetpack Compose unless the user explicitly asks.

## Tools in this skill

Run with Node 18+ (no installs needed). Paths are relative to this skill folder.

```bash
node scripts/search.mjs search "bottom sheet filter" [--domain components] [--limit 5]
node scripts/search.mjs api MaterialButton @style/Widget.Material3.Button.TonalButton shapeAppearanceOverlay
node scripts/search.mjs design-system "online learning app for students" [--seed "#4355B9"] [--material 1.12.0] [--write app/src/main/res]
node scripts/search.mjs create <new-dir> --package com.example.myapp [--project-name "My App"] [--seed "#4355B9"] ["what the app is"]
node scripts/search.mjs analyze <project-root>
node scripts/search.mjs check <project-root>
node scripts/search.mjs domains
```

- **`api` is the source of truth for names.** It lists the real styles, attributes, classes and methods of Material Components 1.5.0-1.14.0 (with the version that added each) and of the AndroidX UI libraries. If it says a name does not exist, do not use it.
- **`create`** makes a complete Android Studio project: animated splash and logo, first start (welcome, privacy policy, notification permission), what's new, adaptive navigation, home, list-detail, login, settings, light and dark themes. Then redraw the logo for the app and replace the sample privacy text. Use it for new apps instead of writing Gradle files by hand.
- **`check`** finds invented API names, API newer than the project's Material version, undefined resources, missing tablet navigation, accessibility and deprecated-API problems.
- Component and layout snippets were compiled against Material 1.14.0. Search results list the imports they need. Java snippets assume they run inside an Activity; names like `openDetails(item)` stand for your own methods.

Domains: `components`, `styles`, `colors`, `typography`, `typography-fonts`, `shapes`, `screens`, `complete-screens`, `guidelines`, `accessibility`, `motion`, `anti-patterns`, `dependencies`, `responsive`, `adaptive-layouts`, `color-system`, `products`. Same commands exist as `android-uipro search|api|design-system|create|analyze|check` when the CLI is installed.

## Mandatory workflow (existing projects)

1. **Analyze first.** Run `analyze` (or read manually): `settings.gradle(.kts)`, `build.gradle(.kts)`, `gradle/libs.versions.toml`, `AndroidManifest.xml`, Java sources, `res/layout*`, `res/drawable*`, `res/values`, `res/values-night`, themes/styles/colors. Identify Java vs Kotlin, XML vs Compose, Material and AppCompat versions, minSdk/targetSdk, theme parent, architecture, navigation and custom components.
2. **Find current UI problems** (run `check`, view layouts, read the theme).
3. **Identify the existing design system** (colors, styles, dimens, text appearances).
4. **Generate a recommendation** with `design-system "<what the app is>"`. Use `--seed` for brand colors.
5. **Select typography intelligently** – do not default to Roboto unless it fits. Run `search --domain typography-fonts` and choose based on app category and personality. See `references/typography-selection.md`.
6. **Map existing colors and styles to semantic tokens** (`?attr/colorPrimary`, `?attr/colorSurface`, …). Keep the user's brand intent.
7. **Implement the design system** before individual screens: `design-system "<app>" --material <project version> --write <module>/src/main/res`. It never overwrites existing files without `--force`; merge those by hand.
8. **Plan adaptive layouts** – decide at which breakpoints navigation and content structure change. See `references/adaptive-layouts.md`. Bottom navigation below 600dp, rail from 600dp, expanded rail or permanent drawer from 1200dp; list-detail with `SlidingPaneLayout`.
9. **Redesign screens incrementally**, one at a time. Never redesign the whole app blindly.
10. **Implement interactions in Java** (listeners, adapters, validation, state). Keep UI code and business logic separate; follow the existing architecture.
11. **Generate all four states per screen**: loading, content, empty, error. See `references/complete-screen-checklist.md`.
12. **Verify light and dark** themes (values-night present, no hardcoded colors).
13. **Check accessibility and responsive layouts** (48dp targets, contentDescriptions, 200% font scale, `w600dp`/`w1200dp` qualifiers, insets/IME/cutouts). Run `check` and fix every failure.
14. **Run Gradle validation if available** (`./gradlew assembleDebug`, `lint`). If it cannot run, say so.
15. **Report** changed files, passed/failed/warning checks and remaining issues. Never claim device or emulator testing unless it actually happened.

For a new app, run `create`, then replace the sample data and screens. Skip 1–3 and start at 4. Details: `references/workflow.md`.

## Hard rules

- Preserve existing functionality and architecture. Never delete user files without explicit approval. Never upgrade Gradle, AGP or dependencies just for styling work. Add a dependency only when required and say why.
- Prefer official Material Components. **Never invent XML attributes, styles, classes or methods.** Verify each `app:` attribute, `Widget.Material3.*` style and Java call you are not certain about with `api <name>`, and compare its version with the project's. Common inventions: `ShapeAppearanceOverlay.Material3.Corner.Full` (real: `ShapeAppearance.Material3.Corner.Full`), `Widget.Material3.Button.Tonal` (real: `...TonalButton`), a Views `FloatingActionButtonMenu` (does not exist).
- No hardcoded colors, strings or dimensions in layouts: use theme attributes, `@string`, `@dimen`. Text in **sp**, spacing in **dp** on a 4dp grid.
- Use ConstraintLayout when it flattens the hierarchy, RecyclerView + ListAdapter/DiffUtil for lists, FragmentContainerView, ViewBinding if the project uses it.
- Avoid deprecated APIs: `onBackPressed`, `startActivityForResult`, `AsyncTask`, `setStatusBarColor` on API 35+, `Resources.getColor(int)`. Use OnBackPressedCallback, ActivityResult API, EdgeToEdge + insets, ContextCompat.
- Material 3 stays the foundation for every visual style. No decoration that hurts contrast, performance or platform consistency.
- Design every state: loading, content, empty, error. One primary action per screen. Minimum 48dp touch targets.
- Dynamic color is optional and Android 12+ only: `DynamicColors.applyToActivitiesIfAvailable(app)` must degrade to the brand theme.
- Verify before claiming: Material 1.14.0 stable (May 2026) needs minSdk 23. Prefer the project's current version; do not default to alpha/beta.
- **Typography is not always Roboto.** Select the font based on app category and brand personality. Bundle only OFL/Apache 2.0 licensed fonts. See `references/typography-selection.md`.
- **Adaptive layouts are required, not optional.** Phone and tablet users are different. At minimum, switch navigation pattern at 600dp. See `references/adaptive-layouts.md`.
- **Never produce a skeleton.** When a complete implementation is requested, generate every required file: layout XMLs, Java class, adapter, all string/dimen/drawable references. See `references/complete-screen-checklist.md`.

## Where to look

| Need | Source |
|---|---|
| Component XML + Java + variants + do/don't rules + a11y | `search --domain components` |
| Screen layouts with complete implementation | `search --domain complete-screens` |
| Screen pattern summaries | `search --domain screens` |
| Visual style options | `search --domain styles` |
| Colors, type scale, shapes | `design-system`, `--domain typography`, `--domain shapes` |
| Font selection (which font for my app) | `search --domain typography-fonts`, `references/typography-selection.md` |
| Adaptive / tablet layouts | `search --domain adaptive-layouts`, `references/adaptive-layouts.md` |
| Complete color system (XML templates) | `search --domain color-system` |
| Which app bar, its sizes and rules | `references/app-bars.md` |
| M3 Expressive: what exists in Views, since when | `references/expressive.md` |
| Does this style, attribute, class or method exist? | `api <name>` |
| Logo, splash screen, first start, privacy and permission steps, what's new | `references/logo-splash-first-run.md` |
| Dark mode, edge-to-edge, theme switching | `references/theming-and-dark-mode.md` |
| Motion and transitions | `--domain motion` |
| Responsive and tablets | `--domain responsive` |
| Complete screen checklist | `references/complete-screen-checklist.md` |
| Review checklist and report format | `references/quality-checklist.md` |
| Project inspection steps | `references/project-analysis.md` |
| Complete working project | `templates/starter-app/` |

## Output expectations

Give complete, compilable Java + XML with imports and all required resource files, not fragments that leave required resources undefined. Name resources meaningfully (`activity_login`, `item_course`, `ic_*`, `md_theme_*`). Follow the checklist in `references/complete-screen-checklist.md`. Finish with the quality report from `references/quality-checklist.md`.

## Starter app (`templates/starter-app/`)

One project that builds (AGP 9.2.1, Gradle 9.4.1, Material 1.14.0, minSdk 24, Java 17). Read the file you need and adapt it to the user's package, resources and architecture; do not copy the whole project into an existing app.

| Need | Files under `app/src/main/` |
|---|---|
| Adaptive navigation shell | `java/.../MainActivity.java`, `res/layout*/activity_main.xml` |
| Dashboard with four states and adaptive grid | `java/.../ui/home/`, `res/layout/fragment_home.xml`, `item_home_header.xml`, `view_state.xml` |
| List-detail with full-screen search | `java/.../ui/courses/CoursesFragment.java`, `res/layout/fragment_courses.xml`, `view_course_detail.xml` |
| Login form | `java/.../ui/auth/`, `res/layout*/activity_login.xml`, `view_login_form.xml` |
| Settings with icons, About, privacy policy, theme switching | `java/.../ui/settings/`, `util/ThemeManager.java`, `res/layout/fragment_settings.xml`, `item_setting.xml` |
| Collapsing title | `CollapsingToolbarLayout` in `res/layout/fragment_home.xml` and `fragment_settings.xml`, `util/AppBars.java` |
| Chips: filter, suggestion, input, assist | `ui/home/HomeHeaderAdapter.java`, `ui/courses/SearchStart.java`, `res/layout/item_*_chip.xml`, `view_course_detail.xml` |
| Expand and collapse (FAQ, accordion) | `java/.../ui/settings/FaqList.java`, `res/layout/item_faq.xml` |
| Animated logo and splash screen | `util/AnimatedLogo.java`, `res/drawable/logo_animated.xml`, `ic_logo.xml`, `Theme.App.Splash` in `res/values/styles.xml` |
| First start and what's new | `java/.../ui/welcome/`, `util/AppPrefs.java`, `util/Notifications.java`, `res/layout*/fragment_welcome.xml` |
| Edge-to-edge insets, grid helper | `util/Insets.java`, `util/AdaptiveGrid.java` |
| Theme, type, shape, dimensions | `res/values*/` |

Font family XML: `templates/res/font/font_family_template.xml`.
