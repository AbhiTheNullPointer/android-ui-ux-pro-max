# Complete Screen Implementation Checklist

Every requested screen must be fully implemented, not a skeleton. Use this checklist before marking a screen done.

## Required output files

For each screen, produce ALL of the following before reporting complete:

| File | Notes |
|---|---|
| `res/layout/{screen}.xml` | Compact phone layout |
| `res/layout-w600dp/{screen}.xml` | Wide layout, only if the structure changes; same root id as the compact file |
| `res/layout/{item_...}.xml` | List item layouts for each RecyclerView |
| `java/{Screen}Activity.java` or `{Screen}Fragment.java` | Complete, compiles |
| `java/{Screen}Adapter.java` | If RecyclerView is present |
| `java/{Screen}ViewModel.java` | If the screen has async data or state |
| `res/values/strings.xml` | All string IDs used in layouts and Java |
| `res/values/dimens.xml` | Any custom dimensions |
| `res/drawable/ic_*.xml` | All icon references in layouts |
| `res/menu/{menu}.xml` | If toolbar or overflow menu is used |

## State coverage

Every screen with data must implement **all four states**:

| State | Implementation |
|---|---|
| **Loading** | `CircularProgressIndicator` or `LinearProgressIndicator`, content hidden |
| **Content** | The normal filled view |
| **Empty** | Illustrated empty state with a helpful next-step message |
| **Error** | Error message + Retry button or Snackbar |

## Light and dark theme

- No hardcoded hex values in XML layouts. Use `?attr/color*` exclusively.
- `values-night/colors.xml` must exist and contain the dark counterparts.
- Review both: a screen that looks fine in light may have invisible elements in dark.

## Responsive layout

- Phone layout: compact, single-column, bottom nav (or no nav for detail screens).
- If navigation pattern changes at 600dp: provide `layout-w600dp/` version.
- RecyclerView span count computed from width, not hardcoded.
- Forms and reading screens: max content width applied on wide screens.

## Accessibility

Every screen must pass:
- [ ] All icon-only controls have `android:contentDescription`
- [ ] Decorative images have `android:importantForAccessibility="no"`
- [ ] All `TextInputLayout` have `android:hint` (not just the EditText child)
- [ ] RecyclerView rows are grouped (one focus stop, combined description)
- [ ] Error messages use `TextInputLayout.setError()` or `accessibilityLiveRegion`
- [ ] Section headers use `android:accessibilityHeading="true"` (API 28+) or `ViewCompat.setAccessibilityHeading()`
- [ ] Touch targets ≥ 48dp on all interactive elements

## Java quality

- [ ] No work on the main thread beyond UI updates
- [ ] No `AsyncTask` (use ViewModel + background thread or Executor)
- [ ] State survives rotation (ViewModel or `onSaveInstanceState`)
- [ ] All listeners removed in `onDestroyView()` (Fragment) or `onDestroy()` (Activity)
- [ ] RecyclerView uses `ListAdapter` + `DiffUtil`, not `notifyDataSetChanged()`
- [ ] `OnBackPressedCallback` replaces deprecated `onBackPressed()`
- [ ] Edge-to-edge insets applied (see `util/Insets.java` in the starter app)

## Resource hygiene

- [ ] All `android:id` values used in Java actually exist in XML
- [ ] All `@string/`, `@drawable/`, `@dimen/`, `@color/` references exist
- [ ] No duplicate resource names (check `strings.xml`, `dimens.xml`)
- [ ] Icons are vector drawables (`ic_*.xml`), not PNGs
- [ ] No invented names: `check <project>` reports no `unknown-api`, `material-version` or `missing-resource`

## Report format

```
Implementation report
Scope: <screen names>
Files changed: <list each file>
States implemented: loading / content / empty / error
Responsive: compact | medium and expanded (rail, panes) | large (layout-w1200dp)
Theme: light | dark | both
Accessibility: (describe what was verified statically)
Build verification: (ran or not; if not, explain)
Remaining: (list anything not completed and why)
```
