# Typography Selection Guide

Choosing the right typeface for an Android Java/XML project.

## Decision process

1. **What is the app category?** (Education, Finance, Developer, Media, Consumer…)
2. **What personality does the brand need?** (Professional, Approachable, Bold, Minimal…)
3. **Are there existing brand fonts?** If yes, verify license before bundling.
4. **What's the content type?** (UI-heavy, long-form reading, code/technical)
5. **Select from verified open-source options below.**

Never download fonts at runtime in production. Bundle as `res/font/` files or use verified system font aliases.

## Font selection matrix

| App type | Font recommendation | Avoid |
|---|---|---|
| General / utility | Roboto (system, free) | Random web fonts |
| Education, E-learning | Poppins or DM Sans | Very narrow condensed fonts |
| Finance / Banking | Inter or Source Sans 3 | Rounded playful fonts |
| Productivity / SaaS | Inter | Decorative serifs |
| News / Reading | Merriweather (display) + Roboto (body) | Display font for body text |
| Developer tools | Roboto + JetBrains Mono (code only) | Mono for all body copy |
| Social / Consumer | Poppins or Nunito Sans | Very serious serifs |
| Wellness / Kids | Nunito Sans | Sharp technical fonts |
| Luxury / Premium | Lato or Manrope (display) | Casual rounded fonts |
| Startup / Ambitious | Manrope or Plus Jakarta Sans | Stock Roboto everywhere |

## Verified open-source fonts (bundle-safe)

| Font | License | Category | Best at |
|---|---|---|---|
| Roboto | Apache 2.0 | Modern sans | Zero bundle cost, all-purpose |
| Inter | OFL 1.1 | Professional sans | UI, data, dashboards |
| Poppins | OFL 1.1 | Geometric sans | Consumer, education, e-commerce |
| DM Sans | OFL 1.1 | Humanist sans | Minimal, clean, versatile |
| Nunito Sans | OFL 1.1 | Rounded sans | Wellness, kids, lifestyle |
| Plus Jakarta Sans | OFL 1.1 | Humanist sans | Fintech, commerce, startup |
| Manrope | OFL 1.1 | Geometric sans | Tech startups, bold headlines |
| Merriweather | OFL 1.1 | Editorial serif | News, books, reading apps |
| Source Sans 3 | OFL 1.1 | Humanist sans | Government, healthcare, formal |
| Lato | OFL 1.1 | Humanist sans | Corporate, booking, general |
| JetBrains Mono | OFL 1.1 | Monospaced | Code display only |

## M3 type scale – TextAppearance attributes

Always reference via `?attr/textAppearance*` and define styles extending `TextAppearance.Material3.*`.

| Role | Attribute | Usage |
|---|---|---|
| DisplayLarge | `?attr/textAppearanceDisplayLarge` | Splash, number heroes |
| DisplayMedium | `?attr/textAppearanceDisplayMedium` | Balance display, landing |
| DisplaySmall | `?attr/textAppearanceDisplaySmall` | Section splash |
| HeadlineLarge | `?attr/textAppearanceHeadlineLarge` | Screen title (large) |
| HeadlineMedium | `?attr/textAppearanceHeadlineMedium` | Screen title (normal) |
| HeadlineSmall | `?attr/textAppearanceHeadlineSmall` | Card title, page sub-header |
| TitleLarge | `?attr/textAppearanceTitleLarge` | Toolbar title |
| TitleMedium | `?attr/textAppearanceTitleMedium` | Card title, section header |
| TitleSmall | `?attr/textAppearanceTitleSmall` | Label over content |
| BodyLarge | `?attr/textAppearanceBodyLarge` | Primary body text |
| BodyMedium | `?attr/textAppearanceBodyMedium` | Standard body / descriptions |
| BodySmall | `?attr/textAppearanceBodySmall` | Captions, footnotes |
| LabelLarge | `?attr/textAppearanceLabelLarge` | Buttons, chips, tabs |
| LabelMedium | `?attr/textAppearanceLabelMedium` | Supporting labels |
| LabelSmall | `?attr/textAppearanceLabelSmall` | Badges, metadata |

## Applying a custom font to the M3 type scale

```xml
<!-- 1. Define font resource in res/font/poppins.xml -->
<!-- 2. Create TextAppearance overrides in styles.xml: -->
<style name="TextAppearance.App.TitleLarge" parent="TextAppearance.Material3.TitleLarge">
    <item name="fontFamily">@font/poppins</item>
    <item name="android:fontFamily">@font/poppins</item>
    <item name="android:fontWeight">600</item>
</style>

<style name="TextAppearance.App.BodyLarge" parent="TextAppearance.Material3.BodyLarge">
    <item name="fontFamily">@font/poppins</item>
    <item name="android:fontFamily">@font/poppins</item>
</style>

<!-- 3. Override in Base theme: -->
<style name="Base.Theme.App" parent="Theme.Material3.DayNight.NoActionBar">
    <item name="textAppearanceTitleLarge">@style/TextAppearance.App.TitleLarge</item>
    <item name="textAppearanceBodyLarge">@style/TextAppearance.App.BodyLarge</item>
    <!-- Override all needed roles -->
</style>
```

## Font bundle size budget

Only bundle the weights you actually use. Each weight is ~100–200 KB.
- Minimum: Regular (400) + Bold (700) = ~300 KB
- Typical: Regular + Medium + Bold = ~450 KB
- Large: All weights = 900 KB+

For display-only fonts (Merriweather on headlines), bundle only Bold.
For body fonts, bundle Regular + Medium.

## Rules

- **Text always in sp** – never dp or px. Respects user font scaling.
- **Maximum 2 font families per app** – one for display/headlines, one for body.
- **JetBrains Mono for code views only** – never for body copy.
- **No proprietary fonts** – do not copy fonts from other apps; check license.
- **Test at 200% font scale** – every text container must use `wrap_content` or `minHeight`.
- **Fallback chain** – always specify a generic family as fallback: `fontFamily="@font/inter"` with `android:fontFamily="sans-serif"` as the XML-level default.

## See also

- Data: `search --domain typography-fonts`
- Data: `search --domain typography`
- Templates: `templates/res/font/font_family_template.xml`
