# Changelog

All notable changes are documented here. The format follows Keep a Changelog; versions follow SemVer.

## [Unreleased]
### Added
- API index (`api/*.json`) of Material Components 1.5.0-1.14.0 and the AndroidX UI libraries, with the `api` command.
- `create` command and `templates/starter-app/`: a complete Java + XML project for phone and tablet.
- 12 components: collapsing app bar, icon buttons, button group, split button, FAB menu substitute, exposed dropdown, loading indicator, menu, tooltips, expressive lists, docked and floating toolbar. Spring motion, shape morphing, list-detail and adaptive shell entries.
- `design-system --write` and `--material`; type, shape, attribute and per-width dimension files.
- Checker rules: `unknown-api`, `material-version`, `private-style`, `missing-resource`, `variant-root-id`, `variant-ids`, `adaptive-navigation`, `orientation-lock`, `list-in-scrollview`.
- Search results list the imports a Java snippet needs.
- `scripts/verify-snippets.mjs` compiles every snippet; `scripts/build-api-index.mjs` regenerates the index.
- Starter app: animated XML logo and splash screen, first start with privacy policy and notification permission, what's new sheet, settings with icons, About and privacy policy.
- Starter app: collapsing titles on Home and Settings, expandable help section, full-screen course search. The expand/collapse entry now has XML.
- Starter app: the Courses screen no longer lays out again and again while a course is selected on a tablet.
- App bars: search, image, transparent, contextual and bottom app bar entries; small, medium flexible and large flexible bars follow the current Material guidelines. New `references/app-bars.md`.
- Chips: separate entries for filter, input, assist and suggestion chips, all used in the starter app.
- Official variants and do/don't rules for every Material 3 component, and code for variants that had none: button sizes and toggles, choice dialogs, outlined and multi-line fields, submenus and context menus, coplanar side sheet, scrollable tabs with badges, all carousel layouts, typed date and time input, toolbar overflow.
- Website with a guide, a searchable library and a live theme generator, deployed to GitHub Pages.
- GitHub: workflows for the website, the starter app build and GitHub releases, a pull request template and an issue form for wrong code.
### Changed
- App bars: one or two actions and no overflow menu, as Material now recommends (was up to three).
- Colors are computed with HCT tonal palettes instead of an approximation, so generated palettes differ from earlier ones.
- Breakpoints: rail from 600dp, expanded rail or permanent drawer from 1200dp (was a permanent drawer from 840dp).
### Removed
- 14 loose files in `templates/java` and `templates/res`; `templates/starter-app/` has a current version of each.
### Fixed
- `doctor` reported a broken SKILL.md when Git had checked the files out with Windows line endings.
- Adaptive grid: the column count is set during layout, so the first frame is right; columns widen with large fonts.
- Starter app at 200% font size: course titles and the small app bar are no longer cut off.
- Snippets that used names which do not exist, and wrong minimum Material versions.
- The checker skipped Java files in deeply nested packages.

## [0.1.0] - not yet released
### Added
- Canonical `android-ui-ux-pro-max` skill (SKILL.md, workflow, theming, quality references, Java/XML templates).
- Knowledge base: components, screens, styles, palettes, typography, shapes, products, guidelines, accessibility, motion, responsive, anti-patterns, dependencies.
- Local search engine, design-system generator (with `colors.xml`/`themes.xml` output), project analyzer, static UI checker.
- `android-uipro` CLI: `init`, `update`, `uninstall`, `doctor`, `list`, `search`, `design-system`, `analyze`, `check`.
- Adapters for 14 agent targets with manifests, backups and safe update/uninstall.
- GitHub workflows (CI, release with trusted publishing, CodeQL), Dependabot, issue templates.
