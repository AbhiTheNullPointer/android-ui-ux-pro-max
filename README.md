# Android UI/UX Pro Max

Design intelligence for AI coding agents that build **native Android apps with Java + XML and Material Design 3**.
It installs a skill (instructions, a searchable local knowledge base, a design-system generator, a project analyzer and a UI checker) into your agent, so the agent behaves like an experienced Android UI/UX engineer instead of guessing attributes.

- npm package: `android-ui-ux-pro-max-cli` (not published yet; see [docs/PUBLISHING.md](docs/PUBLISHING.md))
- CLI command: `android-uipro`
- Stack: Java, XML layouts, Android Studio, Material Components for Android Views. No Kotlin or Compose unless you ask.
- Independent implementation. It was inspired by the architecture and install experience of the open-source UI UX Pro Max skill (`nextlevelbuilder/ui-ux-pro-max-skill`) but shares no code, data or branding with it.

## Features

- **Knowledge base (13 JSON domains, 200+ entries)**: 35 component guides (XML, Java, a11y, states, common mistakes), 22 screen patterns, 16 visual styles, 15 brand palettes, type scale, shape scale, 23 app categories, UX guidelines, accessibility rules, motion recipes, responsive rules, 26 anti-patterns, dependency guidance.
- **Design system generator**: app description in, recommendation out (style, palette with light/dark roles and computed contrast, typography, shapes, spacing, elevation, components, navigation, screens, accessibility, anti-patterns, implementation notes). Can emit `colors.xml`, `values-night/colors.xml` and `themes.xml`.
- **Local search**: BM25-style ranking, no network, no API keys.
- **Project analyzer** (read-only): Java vs Kotlin, XML vs Compose, Material/AppCompat versions, SDK levels, theme parents, architecture hints.
- **UI quality checker** (static): hardcoded colors/strings, text in dp, missing content descriptions, small touch targets, deprecated widgets and Java APIs, missing dark theme. It never claims device testing.
- **Multi-agent installer**: one canonical skill source, copied (never symlinked) into each agent's skills folder, with manifests, backups, update and uninstall that respect your local edits.

## Requirements

Node.js 18 or newer. Works on Windows, macOS and Linux (only Node built-ins are used at runtime).

## Install

```bash
npm install -g android-ui-ux-pro-max-cli

cd MyAndroidApp
android-uipro init --ai claude
```

Several agents at once, or everything:

```bash
android-uipro init --ai claude,cursor,gemini
android-uipro init --ai all
android-uipro init --ai detected   # only agents whose folders already exist
```

Without installing globally:

```bash
npx android-ui-ux-pro-max-cli init --ai claude
```

Until the package is published, run it from a clone: `npm install && node bin/android-uipro.js init --ai claude --dir /path/to/MyAndroidApp` (or `npm link`).

## Commands

| Command | Purpose |
|---|---|
| `init [--ai x] [--global] [--dry-run] [--force] [--yes] [--dir p]` | Install the skill. Without `--ai`, detects agents (or asks in a terminal). |
| `update` | Refresh installed copies. Files you edited are kept unless `--force` (backup first). |
| `uninstall` | Remove installed files that are still unmodified. |
| `doctor` | Check Node, bundled skill, datasets, project and installations. |
| `list` | Supported agents, paths and verification status. |
| `search <query> [--domain d] [--limit n]` | Search the knowledge base. |
| `design-system <description> [--seed #hex] [--style id] [--emit-xml] [--out file]` | Generate a design system. |
| `analyze [path]` | Read-only project analysis. |
| `check [path]` | Static UI quality report (exit code 1 when there are failures). |
| `--version`, `--help` | Info. |

Install behavior: detects the working directory and whether it is an Android project, detects agents, installs the canonical files, never overwrites without permission (`--force` or an interactive yes), backs up to `.android-uipro-backup/<timestamp>/` before an approved overwrite, and prints a summary. `--global` installs into your home directory. `--dry-run` shows what would happen.

## Examples

```bash
android-uipro design-system "online learning app for students" --project-name SelectionWay
android-uipro design-system "banking app" --seed "#1F4E9C" --emit-xml
android-uipro search "filter chips" --domain components
android-uipro search "login" --domain screens
android-uipro analyze .
android-uipro check .
```

Inside an agent, just ask: "Redesign the login screen in this Android project with Material 3" or "Add dark mode to my app". The skill's workflow makes the agent analyze the project first, preserve architecture, avoid invented XML attributes and finish with a quality report.

## Agent compatibility

Paths come from public skill tooling and docs that were consulted while building this. **No installation has been exercised inside the real agent applications by this project**, so treat "documented" as "this path is listed by public tooling" and "convention" as "unverified". Open an issue if a path is wrong for your version.

| Agent | `--ai` | Project path | Status |
|---|---|---|---|
| Claude Code | `claude` | `.claude/skills/` | documented |
| Cursor | `cursor` | `.cursor/skills/` | documented |
| Windsurf | `windsurf` | `.windsurf/skills/` | convention |
| Antigravity | `antigravity` | `.agent/skills/` (global `~/.gemini/antigravity/global_skills`) | documented |
| Kiro | `kiro` | `.kiro/skills/` + `.kiro/steering/android-ui-ux-pro-max.md` adapter | convention |
| GitHub Copilot | `copilot` | `.github/skills/` | documented |
| Codex CLI | `codex` | `.agents/skills/` | documented |
| Gemini CLI | `gemini` | `.gemini/skills/` | documented |
| OpenCode | `opencode` | `.opencode/skills/` | documented |
| Roo Code | `roo` | `.roo/skills/` | convention |
| Cline | `cline` | `.cline/skills/` | documented |
| Qoder | `qoder` | `.qoder/skills/` | convention |
| Kilo Code | `kilocode` | `.kilocode/skills/` | convention |
| Universal | `universal` | `.agents/skills/` | documented |

`codex` and `universal` share `.agents/skills/` and are installed once. Kiro gets an extra steering file because Kiro reads steering from `.kiro/steering/`. Run `android-uipro list` for global paths.

## Architecture

```
skill/android-ui-ux-pro-max/    canonical skill (single source of truth, shipped in the npm package)
  SKILL.md                      agent instructions and workflow
  data/*.json                   knowledge base
  scripts/search.mjs            standalone entry for agents (Node, zero deps)
  scripts/lib/                  search engine, color math, design-system, analyzer, checker
  references/  templates/       workflow, checklist, Java/XML templates
src/                            CLI: agents registry, installer, doctor, commands
bin/android-uipro.js            executable
test/  scripts/validate.mjs     unit tests and dataset/YAML/metadata validation
```

The CLI imports the same engine files that the installed skill uses, so there is one implementation. Installed copies are plain files plus a `.android-uipro.json` manifest (versions and SHA-256 hashes) used by `update` and `uninstall`.

How the color generator works: it builds Material-3-style light and dark role sets from a seed color using luminance-matched tones (an approximation of Material's HCT tonal palettes) and verifies every on-color/background pair at 4.5:1. For production brand colors you can still use Material Theme Builder; the generator is meant to give agents a consistent, accessible starting point.

## Material Components notes

Stable as of the sources consulted (May 2026): `com.google.android.material:material:1.14.0` (requires minSdk 23; adds Expressive themes and styles). 1.13.0 is the previous stable. The skill tells agents to keep the project's existing version, never upgrade Gradle/AGP for styling, avoid alpha/beta by default, and verify attributes against the project's Material version. Check Google Maven before pinning versions.

## Development

```bash
npm install
npm run check      # lint + tests + validation
npm run pack:dry   # see what would be published
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Datasets are plain JSON in `skill/android-ui-ux-pro-max/data/`; `npm run validate` checks structure and references.

## Screenshots

No screenshots are included yet. The project is a CLI and knowledge base; screenshots of apps built with it will be added once real examples exist. Contributions welcome.

## Roadmap

- Verify each agent adapter against the live agent and promote entries from "convention" to "verified"
- More screen patterns and component variants (Material 1.14 Expressive lists, button groups) once verified against official docs
- Exact HCT palette generation (optionally via material-color-utilities)
- Lint rules for Java source (lifecycle, threading) and `res/menu`, `res/navigation`
- Opt-in Kotlin / Compose companion skill (separate, never default)
- Gradle-aware dependency checks (`doctor --android`)

## License

MIT. See [LICENSE](LICENSE). Material Design and Android are trademarks of their respective owners; this project is not affiliated with or endorsed by Google.
