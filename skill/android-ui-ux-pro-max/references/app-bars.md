# App bars

Which bar to use, its sizes and its rules, for Views (Java and XML). Based on the Material 3 app bar guidelines
(https://m3.material.io/components/app-bars/guidelines, read December 2026) and Material Components 1.14.0.
Get the code with `node scripts/search.mjs search "<entry id>" --domain components --limit 1`.

## Choose

| Situation | Entry | Height |
|---|---|---|
| Short title, or a dense screen | `top-app-bar` | 64dp |
| People mostly search on this screen | `search-app-bar` | 64dp, field 56dp |
| Title of up to two lines | `collapsing-app-bar`, medium flexible | 112dp, 136dp with subtitle |
| The title is the main thing on the screen | `collapsing-app-bar`, large flexible | 120dp, 152dp with subtitle |
| A photo belongs to the content | `image-app-bar` | your choice, 200 to 320dp |
| Reader, map or photo that should fill the screen | `transparent-app-bar` | 64dp of floating buttons |
| Several list items are selected | `contextual-action-bar` | same as the bar it covers |
| Actions at the bottom | `docked-toolbar`, `floating-toolbar` | 64dp |

The separate center-aligned bar is now an option of the small bar. The older one-line medium (112dp) and large
(152dp) bars and the bottom app bar still work but are no longer recommended.

## Type

| Bar | Title | Subtitle |
|---|---|---|
| Search | BodyLarge (hint) | none |
| Small | TitleLarge | LabelMedium |
| Medium flexible | HeadlineMedium | LabelLarge |
| Large flexible | DisplaySmall | TitleMedium |

`Theme.Material3Expressive.*` sets the flexible sizes by itself. In `Theme.Material3.*` set
`expandedTitleTextAppearance` and `expandedSubtitleTextAppearance`; see `Widget.App.CollapsingToolbar` in the starter app.

## Color and scrolling

- Page color at the top (`colorSurface`), `colorSurfaceContainer` after scrolling. `AppBarLayout` does this by itself.
- Title `colorOnSurface`, subtitle and trailing icons `colorOnSurfaceVariant`.
- Stay: no scroll flags. Hide and come back: `scroll|enterAlways|snap`. Shrink: `scroll|exitUntilCollapsed|snap`.
- `app:layout_scrollEffect="compress"` folds a bar up instead of sliding it out.
- A medium or large bar stays small until the page is at the top again. It never turns into a search bar.

## Actions

- One action, two if necessary, most used first. More belong in a toolbar, not in an overflow menu.
- One action may be filled or tonal, never two.
- Search app bar: two icons beside an avatar on phones, four in wide windows.
- Leading button: Back, or Menu that opens a modal rail. A logo there may go home; it does not open a menu.

## Adaptive

- The bar spans the window, or its own pane in list-detail.
- A search field takes all free space up to 312dp, then half of what is left.
- In short windows (below 480dp height) start a tall bar collapsed; see `util/AppBars.java`.
- `android:minHeight="?attr/actionBarSize"` with `wrap_content` lets a small bar grow at 200% font size.
- A collapsed title with subtitle does not grow by itself; `AppBars.growForLargeText` in the starter app does it.

## Never

- Round the corners or lower the height.
- Cut off a title, or wrap it in a small bar.
- Change the type size of title or subtitle.
