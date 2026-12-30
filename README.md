<div align="center">
  <img src="website/img/logo.svg" width="112" height="112" alt="">
  <h1>Android UI/UX Pro Max</h1>
  <p><strong>A skill that makes AI coding agents fluent in Material Design 3 for Android, in Java and XML.</strong></p>

  [![CI](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/actions/workflows/ci.yml/badge.svg)](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/actions/workflows/ci.yml)
  [![Starter app](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/actions/workflows/starter-app.yml/badge.svg)](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/actions/workflows/starter-app.yml)
  [![License: MIT](https://img.shields.io/badge/license-MIT-4355B9)](LICENSE)

  [Website](https://abhithenullpointer.github.io/android-ui-ux-pro-max/) ·
  [Guide](https://abhithenullpointer.github.io/android-ui-ux-pro-max/guide.html) ·
  [Component library](https://abhithenullpointer.github.io/android-ui-ux-pro-max/browse.html) ·
  [Report a problem](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/issues/new/choose)
</div>

![The starter app on a tablet, with a navigation rail and the course list beside the course](website/img/tablet-courses.webp)

AI agents often invent Android styles and attributes that do not exist, forget tablets, or hardcode colors. This skill gives your agent real Material names, tested code and a checker, so it can look things up instead of guessing. It works with Claude Code, Cursor, GitHub Copilot, Gemini CLI, Codex CLI and [others](#supported-agents).

## Quick start

You need [Node.js](https://nodejs.org/) 18 or newer and [Git](https://git-scm.com/). In the folder of your Android project, run:

```bash
npx github:AbhiTheNullPointer/android-ui-ux-pro-max init --ai claude
```

Restart your agent and ask for what you want:

> Redesign the login screen with Material 3. Keep the IDs and the Java logic.

> Make the course list work on tablets and add a dark theme.

> Check my layouts and fix what fails.

Replace `claude` with your agent's [option](#supported-agents), or use `--ai detected` for every agent already used in the project.

## What is inside

| | |
|---|---|
| **55 component guides** | XML, Java, variants, do and don't rules, states, accessibility and common mistakes, including the Material 3 Expressive components that exist for Views |
| **277 searchable entries** | Components, 22 screen patterns, tablet layouts, palettes, fonts, motion, accessibility and 26 things to avoid. All local, no API key |
| **Index of real names** | 1017 styles, 864 attributes and 425 classes of Material Components 1.5.0 to 1.14.0, each with the version that added it |
| **Starter app** | A complete Android Studio project for phone and tablet |
| **Theme generator** | One brand color in; light and dark colors, type, shapes and dimensions out |
| **UI checker** | Finds invented names, missing resources, hardcoded colors and text, small touch targets, missing tablet navigation and more |

All 102 entries with XML or Java are compiled against the real libraries. The output is Java and XML with Material Components for Android Views; no Kotlin or Compose unless you ask for it.

## Start a new app

```bash
npx github:AbhiTheNullPointer/android-ui-ux-pro-max create MyApp --package com.example.myapp --project-name "My App" --seed "#0B6E4F"
```

Open the `MyApp` folder in Android Studio and press Run. The app has an animated splash screen, first start with privacy policy and permission, home, courses with search, login and settings. Ask your agent to replace the sample data with yours.

| Home | Detail | Settings, dark |
|---|---|---|
| ![Home on a phone](website/img/phone-home.webp) | ![Course detail on a phone](website/img/phone-detail.webp) | ![Settings on a phone in the dark theme](website/img/phone-settings-dark.webp) |

It uses Android Gradle Plugin 9.2.1, compile SDK 36, minimum SDK 24, Java 17 and Material Components 1.14.0.

## Install

**In one project (recommended).** Run it in the project folder:

```bash
npx github:AbhiTheNullPointer/android-ui-ux-pro-max init --ai claude,cursor
```

**For all your projects:** add `--global`.

**As a command on your computer.** The examples below use this short form:

```bash
npm install -g github:AbhiTheNullPointer/android-ui-ux-pro-max
android-uipro --version
```

**From a clone:**

```bash
git clone https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max.git
cd android-ui-ux-pro-max
node bin/android-uipro.js init --ai claude --dir /path/to/MyAndroidApp
```

`--dry-run` shows what would happen. Existing files are not replaced without `--force` or your confirmation, and a backup goes to `.android-uipro-backup/` first. The package is not on the npm registry yet.

**Update:** run `npm install -g` again, then `android-uipro update` in the project. **Remove:** `android-uipro uninstall`. Skill files you edited are kept in both cases.

## Commands

| Command | Purpose |
|---|---|
| `init [--ai x] [--global] [--dry-run] [--force] [--yes] [--dir p]` | Install the skill |
| `update`, `uninstall` | Refresh or remove installed copies |
| `doctor` | Check Node.js, the skill and the installations |
| `list` | Supported agents and their folders |
| `create <dir> --package <id> [--project-name n] [--seed #hex] [description]` | Create a complete Android Studio project |
| `search <words> [--domain d] [--limit n]` | Search the library |
| `api <name>...` | Look up a style, attribute, class or method and the version that added it |
| `design-system <description> [--seed #hex] [--style id] [--material x.y.z] [--write resDir]` | Recommend a theme and write its resource files |
| `analyze [path]` | Describe a project without changing it |
| `check [path]` | Report UI problems; exit code 1 when something fails |

```bash
android-uipro search "filter chips" --domain components
android-uipro api Widget.Material3.Button.TonalButton MaterialSplitButton
android-uipro design-system "banking app" --seed "#1F4E9C" --material 1.12.0 --write app/src/main/res
android-uipro check .
```

## How your agent uses it

1. It reads your Gradle files, themes and layouts, and keeps your architecture and library versions.
2. It searches the library for the screen and the components, and looks up every name it is unsure about.
3. It writes the layouts for phone and tablet, the Java code, and every string, color, dimension and drawable they use.
4. It runs the checker and ends with a quality report.

The instructions are in [SKILL.md](skill/android-ui-ux-pro-max/SKILL.md).

## Supported agents

| Agent | `--ai` | Folder in your project | Path |
|---|---|---|---|
| Claude Code | `claude` | `.claude/skills/` | documented |
| Cursor | `cursor` | `.cursor/skills/` | documented |
| Windsurf | `windsurf` | `.windsurf/skills/` | convention |
| Antigravity | `antigravity` | `.agent/skills/` | documented |
| Kiro | `kiro` | `.kiro/skills/` and a steering file | convention |
| GitHub Copilot | `copilot` | `.github/skills/` | documented |
| Codex CLI | `codex` | `.agents/skills/` | documented |
| Gemini CLI | `gemini` | `.gemini/skills/` | documented |
| OpenCode | `opencode` | `.opencode/skills/` | documented |
| Roo Code | `roo` | `.roo/skills/` | convention |
| Cline | `cline` | `.cline/skills/` | documented |
| Qoder | `qoder` | `.qoder/skills/` | convention |
| Kilo Code | `kilocode` | `.kilocode/skills/` | convention |
| Other agents that read `.agents` | `universal` | `.agents/skills/` | documented |

"Documented" means public docs or tools list the folder. "Convention" means it follows the agent's usual pattern but is unconfirmed. The installs have not been tested inside every agent; if yours does not find the skill, please [open an issue](https://github.com/AbhiTheNullPointer/android-ui-ux-pro-max/issues/new/choose).

## Limits

- The checker reads files. It does not run your app, so still test on real devices, with large text and with TalkBack.
- The starter app was tested on Android emulators at phone and tablet sizes, not on physical devices.
- Agents can still make mistakes. Read the changes before you commit them.

## Privacy

The skill's search, checker and generators run on your computer and make no network requests. Your AI agent works the way its provider describes.

## Development

```bash
npm install
npm run check     # lint, tests and validation
npm run site      # build the website and open it on http://localhost:4173
```

```
skill/android-ui-ux-pro-max/   the skill: instructions, data, API index, scripts, starter app
src/, bin/                     the android-uipro command
website/                       source of the website; scripts/build-site.mjs builds it
scripts/, test/                maintainer scripts and tests
```

After changing XML or Java in `data/`, compile it with `node scripts/verify-snippets.mjs <work dir>` (needs the Android SDK). See [CONTRIBUTING.md](CONTRIBUTING.md) and, for releases and the website, [docs/PUBLISHING.md](docs/PUBLISHING.md).

## License

[MIT](LICENSE). The website uses Roboto Flex and Roboto Mono under the [SIL Open Font License](website/fonts/roboto-flex-OFL.txt).

Inspired by the idea of [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill); this is an independent implementation that shares no code or data with it. Material Design and Android are trademarks of Google LLC. This project is not affiliated with or endorsed by Google.
