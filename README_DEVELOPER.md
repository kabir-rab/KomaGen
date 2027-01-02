# KomaGen: developer guide

**Version 1.0.0-beta.51.** For users, see [README.md](README.md). For the full design and rules, see [SPEC.md](SPEC.md).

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
| Playwright and `node --test` | Tests and guide screenshots |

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
npm test                                      # builds, then runs the tests
```

Details, and how to add a test, are in [tests/README.md](tests/README.md).

## Guide pictures

The pictures in **How it works** and the README are `public/guide/1-key.jpg` to `8-reader.jpg`. Retake them when a screen they show changes:

```bash
npm run screenshots      # builds, then writes public/guide/
```

It needs the Playwright browser from the test set-up, and no API key. `scripts/screenshots.mjs` drives the built app on a phone-sized screen and answers for Google with the made-up characters in `scripts/sample-art.mjs`, so the pictures never show a real person. Look at the pictures before committing them. If you add, remove or rename one, update the steps in `components/modals/InfoModal.jsx`, `README.md` and `SPEC.md`.

## Change something

One branch and one version for each feature or fix.

```bash
git checkout main && git pull
git checkout -b v1.0.0-beta.N      # N is the next version number
npm run bump                       # version, release date and documents
# make the change, add a test, update the documents
npm run spec                       # if data or prompts changed
npm run check && npm test
git add -A && git commit -m "v1.0.0-beta.N: what changed"
git push -u origin HEAD
```

When **Tests** is green, merge into `main`:

```bash
git checkout main && git pull
git merge --no-ff v1.0.0-beta.N -m "Merge v1.0.0-beta.N: what changed"
git push
```

Keep the branch as the record of that version. [CLAUDE.md](CLAUDE.md) tells Claude to follow the same steps.

## Publish

Pushing to `main` publishes. **Deploy to GitHub Pages** (`.github/workflows/deploy.yml`) does this in order:

1. Runs the tests. A failure stops the publish.
2. Builds `dist/` and publishes it to GitHub Pages.
3. Tags the commit `v<version>` and creates a GitHub release. Beta versions are marked as pre-releases.

For a new copy of the repository, set **Settings → Pages → Source** to **GitHub Actions** once.

### Roll back

To put an earlier release back on the website: on GitHub, **Actions → Roll back → Run workflow**, and give a release tag. `v1.0.0-beta.42` is the last version before Projects. It changes nothing in the repository, so the next push to `main`, or running **Deploy to GitHub Pages** by hand, brings the newest version back. Installed copies update themselves when next opened.

Rolling back keeps saved work: comics stay in the same place, and the earlier version finds the hero as it was when Projects first opened. Projects are kept and reappear when you move forward. Keep it that way: don't change the meaning of the `komagen_db_v6` data.

To undo a release for good, revert its merge commit on `main` and give the revert a new version.

## Layout

```
src/
  main.jsx, App.jsx     start-up and screen tree
  appInfo.js            version and release date shown in About
  components/           screens (projects, hero, cast, create, library, reader), shared controls, layout and dialogs
  features/             app logic, one concern per file
  lib/                  icons and PDF loading
  pwa/                  updates and install
  styles/               Tailwind entry and custom CSS
public/icons/           app icons
public/guide/           pictures for How it works and the README
scripts/                version, spec and screenshot tools, and the made-up art
tests/                  tests, with shared helpers
```

## How it fits together

- On the Hero, Story, Library and Reader screens React renders the markup once and `features/` changes the DOM by id. Do not add React state for those elements, or a re-render can overwrite them. The Projects and Cast screens are ordinary React state.
- `boot.js` puts the feature modules' functions on `window`, because generated markup calls some by name.
- `state.js` holds the shared state. Comics are saved in IndexedDB `komagen_db_v6`.
- A project (`projects.js`, database `komagen_projects`) is a saved copy of the hero and story screens. Opening one fills the screens; closing it saves and clears them. Anything new that belongs to a project must be added to `capture()` and `show()`.
- React leaves out clicks on a button rendered with `disabled`, even if code later enables it. Enable and disable from one side only.
- Components that keep their own state listen for events in `uiEvents.js`.
- The Content Security Policy is added at build time only, so test the built app.
- Anything slow or interruptible must count as busy in `pwa/update.js`, or an update could reload over it.

## Common changes

- **Art style, genre or default model:** `features/config.js`, then `npm run spec`.
- **Prompts:** `features/generate.js`, `storyDraft.js`, `comic.js`, `castArt.js`, `coverArt.js`, `likeness.js` and `safety.js`, then `npm run spec`.
- **Guide pictures:** see above.
- **Saved data:** older saves must keep loading. Keys are listed in [SPEC.md](SPEC.md).

## Licence

[MIT](LICENSE).
