# Contributing

Thanks for helping. Please read this first.

## Setup
```bash
git clone https://github.com/<you>/android-ui-ux-pro-max.git   # your fork
cd android-ui-ux-pro-max
npm install
npm run check
```

## Rules for knowledge-base changes (`skill/android-ui-ux-pro-max/data/*.json`)
- Java + XML + Material Components Views only. No Kotlin or Compose snippets.
- Use only real attributes, styles and classes. Link the official documentation or source in your pull request for anything non-obvious, and state the minimum Material Components version.
- Mark status honestly: `stable`, `maintenance` or `experimental`.
- Every component entry needs `xml`, `java`, `theme`, `a11y`, `states`, `mistakes`.
- Do not copy text, data or code from other projects. Write your own.
- Run `npm run validate` and `npm test`; they check ids, references between datasets and snippets.

## Agent adapters
Edit `src/agents.mjs`. Include the discovery path, link or quote the agent's documentation in the pull request, and mark `status: 'documented'` only when you verified it. Add or update tests.

## Code
Node.js 18+, ESM, no runtime dependencies unless discussed first. Run `npm run lint`. Add tests for new behavior (installer changes must test dry-run, conflict and uninstall paths).

## Website
The source is in `website/`; `npm run site` builds and serves it. Numbers, tables and colors are filled in from the skill by `scripts/build-site.mjs`, so change them there or in the data, not in the HTML.

## Pull requests
Keep them focused, describe what you verified and how, and update `CHANGELOG.md`. Do not include secrets or generated archives.
