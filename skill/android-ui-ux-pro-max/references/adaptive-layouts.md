# Adaptive layouts: phone, tablet, foldable, split screen

A tablet UI is not a stretched phone UI. Decide navigation, pane count and maximum widths per window class.

| Class | Window width | Navigation | Content | Margin |
|---|---|---|---|---|
| Compact | < 600dp | `BottomNavigationView` | one pane | 16dp |
| Medium | 600-839dp | `NavigationRailView` | one pane, or two when both fit | 24dp |
| Expanded | 840-1199dp | `NavigationRailView` | two panes | 24dp |
| Large | >= 1200dp | expanded rail (`app:expanded="true"`, Material 1.13+) or permanent drawer | two panes | 32dp |

A permanent drawer takes up to 360dp. At 840dp that leaves too little for a list and a detail, so keep the rail until 1200dp.

## How to build it

1. **Shell.** One Activity, three `activity_main.xml` files: `layout/`, `layout-w600dp/`, `layout-w1200dp/`. All use the id `navigation_bar` with `tools:viewBindingType="com.google.android.material.navigation.NavigationBarView"`. The Java code then needs no size checks.
2. **Lists with details.** `SlidingPaneLayout` with a real minimum width on each pane (320dp and 360dp). It decides by itself whether both fit.
3. **Grids.** Column count from the width the `RecyclerView` receives, not from the screen.
4. **Forms and text.** 480dp and 640dp maximum width with `layout_constraintWidth_max`.
5. **Dimensions.** `values-w600dp`, `values-w840dp`, `values-w1200dp`; `design-system --write` creates them.

Working code for every point: `search --domain complete-screens "adaptive shell"`, `"list detail"`, or read `templates/starter-app/`. Snippets: `search --domain adaptive-layouts`.

## Rules that are easy to miss

- ViewBinding needs the **same root `android:id`** in every variant of a layout file. The build fails otherwise.
- An `<include>` placed directly in `SlidingPaneLayout` keeps its declared width when the panes stack. Wrap it in a `FrameLayout`.
- `0dp` with a weight as pane width never stacks, so a phone gets two unusable columns.
- `SlidingPaneLayout` does not close the detail on Back. Add an `OnBackPressedCallback` that is enabled only while the panes are stacked and the detail is open.
- `android:maxWidth` does nothing on `LinearLayout` and `FrameLayout`.
- Consume the inset edge the navigation component already covers before insets reach the content (`util/Insets.java` in the starter app).
- `w600dp` follows the window; `sw600dp` follows the device and is wrong in split screen.
- From target API 36, `screenOrientation` and fixed aspect ratios are ignored on displays of 600dp and wider.

## Test sizes

| Case | `adb shell wm size` / `wm density` |
|---|---|
| Phone 411dp | `1080x2400` / `420` |
| Small phone 360dp | `1080x2160` / `480` |
| Tablet portrait 800dp | `1600x2560` / `320` |
| Tablet landscape 1280dp | `2560x1600` / `320` |

Reset with `wm size reset` and `wm density reset`. Also rotate with a detail open, and try font scale 2.0. Report these as tested only if you ran them.
