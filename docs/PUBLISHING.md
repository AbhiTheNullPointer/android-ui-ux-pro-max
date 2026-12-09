# Publishing

Nothing in this repository publishes automatically. The release workflow only runs when you push a `vX.Y.Z` tag.

## GitHub
1. Create an empty repository named `android-ui-ux-pro-max` under your account.
2. In this folder:
   ```bash
   git init            # skip if already a repo
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<you>/android-ui-ux-pro-max.git
   git push -u origin main
   ```
3. Add the `repository`, `homepage`, `bugs` and `author` fields to `package.json` with your real URLs (they are intentionally absent now).
4. Enable "Private vulnerability reporting" and CodeQL/Dependabot in repository settings. Put your real handles in `.github/FUNDING.yml` or delete it.

## npm (trusted publishing, no token)
1. Confirm the name `android-ui-ux-pro-max-cli` is free: `npm view android-ui-ux-pro-max-cli`.
2. The first publish must exist before trusted publishing can be configured on npmjs.com. Do it once locally: `npm login`, then `npm publish --access public` (after `npm run check`).
3. On npmjs.com open the package, Settings, Trusted Publisher, choose GitHub Actions and enter your owner, repository and the workflow file `release.yml` (and environment `npm` if you create that GitHub environment).
4. For later releases: bump `version` in `package.json` and `skill.json`, update `CHANGELOG.md`, commit, then `git tag vX.Y.Z && git push --tags`. The workflow validates, checks the tag matches the version, and publishes with provenance.

## Before the first release
- Run `npm run check` and `npm pack --dry-run`.
- Test `init` against a real Android project and in the agents you claim to support; update the status column in `src/agents.mjs` and the README.
