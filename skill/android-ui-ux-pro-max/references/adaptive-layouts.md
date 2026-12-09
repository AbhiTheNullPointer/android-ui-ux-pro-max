# Adaptive Android Layouts

Design and implement layouts that work across phones, tablets, foldables and multi-window.

## Window size class definitions

| Class | Width | Typical devices |
|---|---|---|
| Compact | < 600dp | Phones (all orientations in multi-window, portrait single-window) |
| Medium | 600–839dp | Large phone landscape, small/medium tablets, foldables inner screen |
| Expanded | ≥ 840dp | Tablets, large tablets, desktop windows |

**Navigation guidance by class:**
- Compact → Bottom Navigation
- Medium → Navigation Rail
- Expanded → Navigation Drawer (permanent) or Navigation Rail

## Resource qualifiers

Use **width qualifiers** (`w600dp`, `w840dp`) rather than `large`/`xlarge` or density qualifiers.
Width qualifiers fire based on the actual window width, so they work correctly in multi-window and on foldables.

```
res/
  layout/                   compact  (< 600dp)
  layout-w600dp/            medium   (≥ 600dp)
  layout-w840dp/            expanded (≥ 840dp)
  values/dimens.xml
  values-w600dp/dimens.xml
  values-w840dp/dimens.xml
```

Use `layout-land/` only when a screen genuinely differs in landscape (video player, camera). Do not use it as a substitute for width qualifiers.

## Shared menu resource

Provide one menu XML (`res/menu/bottom_nav_menu.xml`) used by all three navigation view types. This keeps destination labels and icons consistent without duplication.

```xml
<!-- Same menu file, different containers: -->
<BottomNavigationView  app:menu="@menu/bottom_nav_menu" />  <!-- compact -->
<NavigationRailView    app:menu="@menu/bottom_nav_menu" />  <!-- medium  -->
<NavigationView        app:menu="@menu/bottom_nav_menu" />  <!-- expanded -->
```

## Detecting current width in Java

```java
// Jetpack WindowManager (recommended):
WindowMetricsCalculator calc = WindowMetricsCalculator.getOrCreate();
Rect bounds = calc.computeCurrentWindowMetrics(this).getBounds();
float widthDp = bounds.width() / getResources().getDisplayMetrics().density;

// Classify:
boolean isExpanded = widthDp >= 840f;
boolean isMedium   = widthDp >= 600f && widthDp < 840f;
boolean isCompact  = widthDp < 600f;
```

Gradle dependency: `androidx.window:window:1.4.0`

## Adaptive RecyclerView grid

```java
// Compute span count at layout time, not at initialization
private int computeSpanCount(int itemWidthDp) {
    float widthDp = getResources().getDisplayMetrics().widthPixels
                    / getResources().getDisplayMetrics().density;
    return Math.max(1, (int) (widthDp / itemWidthDp));
}
// 180dp per item → 2 columns on a phone, 3–4 on a tablet
recyclerView.setLayoutManager(new GridLayoutManager(this, computeSpanCount(180)));
```

## List-detail two pane (SlidingPaneLayout)

Shows list and detail side-by-side when width permits; stacks them on narrow windows.

```xml
<!-- fragment_list_detail.xml -->
<androidx.slidingpanelayout.widget.SlidingPaneLayout
    android:id="@+id/sliding_pane"
    android:layout_width="match_parent"
    android:layout_height="match_parent">

    <androidx.fragment.app.FragmentContainerView
        android:id="@+id/list_pane"
        android:layout_width="280dp"
        android:layout_height="match_parent"
        android:layout_weight="1" />

    <androidx.fragment.app.FragmentContainerView
        android:id="@+id/detail_pane"
        android:layout_width="300dp"
        android:layout_height="match_parent"
        android:layout_weight="1" />

</androidx.slidingpanelayout.widget.SlidingPaneLayout>
```

```java
// Back press on stacked layout → go back to list
getOnBackPressedDispatcher().addCallback(this, new SlidingPaneLayout.PaneLock(slidingPane));
```

## Content max-width

On tablets, prevent text columns and forms from stretching edge-to-edge. Constrain readable content to ~600–840dp centered.

```xml
<LinearLayout
    android:layout_width="0dp"
    app:layout_constraintWidth_max="680dp"
    app:layout_constraintStart_toStartOf="parent"
    app:layout_constraintEnd_toEndOf="parent"
    ... />
```

**Rules:**
- Forms, article readers: max 600dp
- Dashboard grids: use the adaptive grid pattern, not a width cap
- Full-bleed hero images: no width cap

## Foldable devices

Foldables expose a hinge. Avoid placing critical content over the hinge.

```java
// Requires androidx.window:window
WindowInfoTracker.getOrCreate(this)
    .windowLayoutInfo(this)
    .observe(this, info -> {
        for (DisplayFeature f : info.getDisplayFeatures()) {
            if (f instanceof FoldingFeature fold) {
                boolean isHalfOpen = fold.getState() == FoldingFeature.State.HALF_OPENED;
                Rect hinge = fold.getBounds();
                // Avoid placing interactive content over hinge
            }
        }
    });
```

## Common mistakes

| Mistake | Fix |
|---|---|
| `layout-large/` or `layout-xlarge/` | Use `layout-w600dp/` and `layout-w840dp/` |
| Locking `screenOrientation` | Support all orientations unless absolutely necessary |
| Using `DisplayMetrics.widthPixels` for layout decisions | Use `WindowMetricsCalculator` for the actual window bounds |
| Stretching the phone layout to full tablet width | Constrain content to max-width; use multi-pane patterns |
| Bottom navigation on tablets | Switch to rail or drawer at ≥600dp |
| Separate menus per navigation view | One `bottom_nav_menu.xml` for all three |

## See also

- Templates: `templates/res/layout/activity_adaptive_main.xml`
- Templates: `templates/res/layout-w600dp/activity_adaptive_main.xml`
- Templates: `templates/res/layout-w840dp/activity_adaptive_main.xml`
- Templates: `templates/java/AdaptiveNavigationActivity.java`
- Data: `search --domain adaptive-layouts`
