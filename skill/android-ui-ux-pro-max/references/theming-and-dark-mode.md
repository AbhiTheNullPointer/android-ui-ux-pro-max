# Theming, dark mode, edge-to-edge

## Resources
- `values/colors.xml` light scheme, `values-night/colors.xml` dark scheme, same names (`md_theme_primary`, ...). Generate with `design-system "<app>" --emit-xml`.
- `values/themes.xml`: `Base.Theme.App` (parent `Theme.Material3.DayNight.NoActionBar`) maps `colorPrimary`, `colorOnPrimary`, `colorPrimaryContainer`, `colorSecondary`, `colorTertiary`, `colorSurface`, `colorOnSurface`, `colorSurfaceVariant`, `colorOutline`, `colorOutlineVariant`, `colorError`, `colorSurfaceInverse`, `colorOnSurfaceInverse`, `colorSurfaceContainer*` to those colors.
- `values-night/themes.xml`: night-only flags (`android:windowLightStatusBar=false`).
- Theme-aware drawables: vectors tinted with `?attr/colorOnSurfaceVariant`; use `-night` qualifiers only when art differs.

## Theme mode (System / Light / Dark) in Java
```java
public final class ThemeManager {
    private static final String PREFS = "app_prefs", KEY = "night_mode";
    public static void apply(Context c) {
        int mode = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY, AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM);
        AppCompatDelegate.setDefaultNightMode(mode);
    }
    public static void set(Context c, int mode) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY, mode).apply();
        AppCompatDelegate.setDefaultNightMode(mode);
    }
}
```
Call `ThemeManager.apply(this)` in `Application.onCreate()` before any Activity.

## Dynamic color (optional, Android 12+)
`DynamicColors.applyToActivitiesIfAvailable(this)` in `Application.onCreate()`; check `DynamicColors.isDynamicColorAvailable()` to offer a toggle. Below Android 12 the brand theme is used.

## System bars
Call `EdgeToEdge.enable(this)` before `super.onCreate`, apply insets to the root, keep `android:windowLightStatusBar` true in light and false in night. Do not call `setStatusBarColor`/`setNavigationBarColor` on API 35+ targets. See `templates/java/BaseEdgeToEdgeActivity.java`.

## Contrast
Text 4.5:1, large text and UI components 3:1 in both themes. `design-system` prints computed ratios for generated schemes; recheck any hand-edited colors.
