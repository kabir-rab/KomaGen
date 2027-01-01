# KomaGen: developer guide

**Version 1.0.0-beta.34.** For users, see [README.md](README.md). For the full design and rules, see [SPEC.md](SPEC.md).

## Stack

| Part | Used for |
|---|---|
| Vite 6 and `vite-plugin-pwa` | Build, service worker and web manifest |
| React 18 | Screens and dialogs |
| Plain JavaScript modules | App logic, which updates the page by element id |
| Tailwind CSS 3 | Styling |
| `jspdf`, `pdfjs-dist` | PDF export and import |
| `lucide` | Icons |
| `@fontsource/*` | Title page fonts (SIL Open Font Licence) |
| Google Gemini API | Story text and images, called from the browser |
| Playwright and `node --test` | Tests |

There is no backend. Data stays in the browser, apart from what is sent to Google.

## Run it

Needs Node.js 22, the version GitHub uses.

```bash
npm ci
npm run dev       # development server, no service worker
npm run build     # production build in dist/
npm run preview   # serve the build, with the service worker
```

Opening `index.html` from disk does not work. To test on a phone, use the published site, because installing and offline use need HTTPS.

## Test

```bash
npx playwright install --with-deps chromium   # once
npm run check                                 # version and spec checks, a few seconds
npm test                                      # builds, then runs the browser tests
```

Details, and how to add a test, are in [tests/README.md](tests/README.md).

## Change something

One branch and one version for each feature or fix.

```bash
git checkout main && git pull
git checkout -b v1.0.0-beta.31     # the next version
npm run bump                       # version, release date and documents
# make the change, add a test, update the documents
npm run spec                       # if data or prompts changed
npm run check && npm test
git add -A && git commit -m "v1.0.0-beta.31: what changed"
git push -u origin HEAD
```

When **Tests** is green, merge into `main`:

```bash
git checkout main && git pull
git merge --no-ff v1.0.0-beta.31 -m "Merge v1.0.0-beta.31: what changed"
git push
```

Keep the branch as the record of that version. [CLAUDE.md](CLAUDE.md) tells Claude to follow the same steps.

## Publish

Pushing to `main` publishes. **Deploy to GitHub Pages** (`.github/workflows/deploy.yml`) does this in order:

1. Runs the tests. A failure stops the publish.
2. Builds `dist/` and publishes it to GitHub Pages.
3. Tags the commit `v<version>` and creates a GitHub release. Beta versions are marked as pre-releases.

For a new copy of the repository, set **Settings → Pages → Source** to **GitHub Actions** once.

To undo a release, revert its merge commit on `main` and give the revert a new version. Installed copies only pick up a change that produces a new build.

## Layout

```
src/
  main.jsx, App.jsx     start-up and screen tree
  appInfo.js            version and release date shown in About
  components/           screens (hero, create, library, reader), layout and dialogs
  features/             app logic, one concern per file
  pwa/                  updates and install
  styles/               Tailwind entry and custom CSS
public/                 icons and guide pictures
scripts/                version, spec and screenshot tools
tests/                  browser tests
```

## How it fits together

- React renders the markup once. `features/` then changes the DOM by id. Do not add React state for those elements, or a re-render can overwrite them.
- `boot.js` puts every feature function on `window`, because generated markup calls them by name.
- `state.js` holds the shared state. The hero and stories are saved in IndexedDB.
- React leaves out clicks on a button rendered with `disabled`, even if code later enables it. Enable and disable from one side only.
- Components that keep their own state listen for events in `uiEvents.js`.
- The Content Security Policy is added at build time only, so test the built app.
- Anything slow or interruptible must count as busy in `pwa/update.js`, or an update could reload over it.

## Common changes

- **Art style, genre or default model:** `features/config.js`, then `npm run spec`.
- **Prompts:** `features/generate.js`, `comic.js`, `likeness.js` and `safety.js`, then `npm run spec`.
- **Guide pictures:** `npm run screenshots`.
- **Saved data:** older saves must keep loading. Keys are listed in [SPEC.md](SPEC.md).

## Licence

[MIT](LICENSE).
