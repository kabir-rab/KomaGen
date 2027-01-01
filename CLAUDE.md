# Working on KomaGen

Deliver changes by committing to this repository, not as zip files.

## Before changing code
1. Plan first, without writing code: split the work into blocks, list the files each touches and which depend on others.
2. Wait for the user to confirm the plan.
3. Do shared groundwork first. Then run only the independent blocks in parallel, one subagent each, with no two editing the same file. Do dependent blocks in order.
4. Integrate, run the tests and bump the version once.

## For each change

1. One branch per feature or fix, named for its version (`v1.0.0-beta.N`), started from an up-to-date `main`.
2. `npm run bump` once on that branch.
3. Add or update a test. Update README.md (users), README_DEVELOPER.md, SPEC.md and ROADMAP.md where the change affects them. Run `npm run spec` if data or prompts changed.
4. `npm run check && npm test`, then push the branch.
5. When the **Tests** workflow is green, merge into `main` with `--no-ff` as `Merge vX: summary`. That publishes the site and creates the release.
6. Check the deploy run succeeded and say which version is live.

Ask before merging if a change could lose saved data, weaken how the API key is protected, or cost users more.
Never commit API keys. Keep README.md written for users, in plain language.
