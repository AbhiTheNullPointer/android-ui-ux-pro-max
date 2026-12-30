# Material 3 Expressive with Views

`Theme.Material3Expressive.*` arrived in Material Components 1.14.0. Several components came earlier, in 1.13.0, and work with any `Theme.Material3.*`.

| Component | Class or attribute | Since |
|---|---|---|
| Button group | `MaterialButtonGroup` | 1.13.0 |
| Split button | `MaterialSplitButton` | 1.13.0 |
| Loading indicator | `LoadingIndicator` | 1.13.0 |
| Docked and floating toolbar | `DockedToolbarLayout`, `FloatingToolbarLayout` | 1.13.0 |
| Expanded navigation rail | `NavigationRailView`, `app:expanded` | 1.13.0 |
| Wavy progress | `app:waveAmplitude`, `app:wavelength` | 1.13.0 |
| Shapes | `MaterialShapes` | 1.13.0 |
| Springs | `?attr/motionSpring*`, `MotionUtils.resolveThemeSpringForce` | 1.13.0 |
| Segmented and swipeable lists | `ListItemLayout`, `ListItemCardView` | 1.14.0 |
| Toolbar overflow | `OverflowLinearLayout` | 1.14.0 |
| Button sizes | `SizeOverlay.Material3Expressive.Button.*` | 1.14.0 |
| FAB menu | **no Views class**; Compose only | - |

Rules:

- Check the project's Material version first (`analyze`). Do not upgrade it only to get these.
- Verify each name with `api <name>`. Many `Widget.Material3Expressive.*` styles are private; use the theme attribute (`?attr/materialButtonStyle`, `?attr/floatingToolbarStyle`, ...).
- Switching the theme parent to Expressive changes the default look of every button, list and app bar. Treat it as a redesign and review each screen.
- Expressive is for emphasis: one hero moment per screen, not every element.
- In a selectable connected group use `materialButtonOutlinedStyle`. With a plain Material 3 theme, checked tonal buttons look like unchecked ones.
