# Theming, dark mode, edge-to-edge

## Resources
`design-system "<app>" --material <project version> --write app/src/main/res` writes the complete token set. Existing files are kept unless you add `--force`; merge those by hand.

| File | Content |
|---|---|
| `values/colors.xml`, `values-night/colors.xml` | `md_theme_*` roles, same names in both |
| `values/attrs.xml` | `colorSuccess`, `colorWarning` and their containers (not part of Material) |
| `values/themes.xml` | `Base.Theme.App` maps every role; `Theme.App` is the one to use |
| `values-night/themes.xml` | night-only flags |
| `values/type.xml`, `values/shape.xml` | `TextAppearance.App.*`, `ShapeAppearance.App.Corner.*` |
| `values*/dimens.xml` | spacing and margins per window width |

`--material` leaves out roles the project's Material version does not have: `colorSurfaceContainer*` needs 1.9.0, `colorOutlineVariant` 1.8.0.

Vectors: tint with `?attr/colorOnSurfaceVariant`; use `-night` drawables only when the art differs.

## Theme mode (System / Light / Dark) in Java
Copy `templates/starter-app/.../util/ThemeManager.java`. Call `ThemeManager.applyNightMode(this)` in `Application.onCreate()`, before any Activity.

## Dynamic color (optional, Android 12+)
`DynamicColors.applyToActivitiesIfAvailable(...)` in `Application.onCreate()`, with a precondition that reads the user's setting (see `App.java` in the starter app). Offer the switch only when `DynamicColors.isDynamicColorAvailable()`. Below Android 12 the brand theme is used.

## System bars
Call `EdgeToEdge.enable(this)` before `super.onCreate`. It also sets the icon colors of the system bars. Each view then pads the edge it touches: `AppBarLayout` (`fitsSystemWindows`) the top, the navigation bar or rail its own edge, scrolling content the bottom with `clipToPadding="false"`. Padding the root as well doubles the space. `setStatusBarColor` and `setNavigationBarColor` do nothing from API 35. Helpers: `util/Insets.java` in the starter app.

## Contrast
Text 4.5:1, large text and UI components 3:1 in both themes. `design-system` prints computed ratios for generated schemes; recheck any hand-edited colors.
