# Publishing

Pushing to `main` runs the tests and updates the website. A release happens only when you push a version tag.

## GitHub settings (once)

1. **Website:** Settings, Pages, Source: **GitHub Actions**. Then open Actions, Website, Run workflow. The address is https://abhithenullpointer.github.io/android-ui-ux-pro-max/.
2. **About box** on the repository page: add the description, the website address and topics such as `android`, `material-design`, `java`, `xml`, `ai-agents`, `claude-code`.
3. **Social preview:** Settings, General, Social preview: upload `website/img/social.png`.
4. **Security:** Settings, Advanced Security: turn on private vulnerability reporting. The issue form links to it.
5. **Protect `main`** (optional): Settings, Rules: require the CI checks before merging.

## A release

1. Set the same new `version` in `package.json` and `skill.json`.
2. In `CHANGELOG.md`, rename `[Unreleased]` to `[x.y.z] - date`. This section becomes the release notes.
3. Run `npm run check`, commit and push.
4. `git tag vx.y.z && git push origin vx.y.z`. The Release workflow tests again and creates the GitHub release.

## npm (optional)

Installing from GitHub works without this.

1. Check that the name is free: `npm view android-ui-ux-pro-max-cli`.
2. Publish the first version by hand: `npm login`, then `npm publish --access public`.
3. On npmjs.com, open the package settings, Trusted Publisher, GitHub Actions: enter the owner, the repository, the workflow `release.yml` and the environment `npm`.
4. On GitHub, add the repository variable `NPM_PUBLISH` with the value `true` (Settings, Secrets and variables, Actions, Variables). Later tags then publish to npm too, without a stored token.
5. Change the install commands in `README.md`, `website/` to `npx android-ui-ux-pro-max-cli`.
