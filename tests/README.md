# Tests

Nothing here needs a real API key. Google is replaced by a stand-in, so no test costs money.

| Kind | Where | What it does |
|---|---|---|
| Checks | `scripts/check-version.mjs`, `scripts/spec-appendix.mjs --check` | The version matches everywhere; SPEC.md matches the code |
| Browser tests | `tests/*.test.mjs` | Use the built app in headless Chromium |

## Set up once

```bash
npm ci
npx playwright install --with-deps chromium
```

## Run

```bash
npm run check                 # the checks
npm test                      # build, then every browser test
npm run build && node --test tests/updates.test.mjs   # one file
```

## What is covered

| File | Covers |
|---|---|
| `key.test.mjs` | Lock screen, rejected key, key not stored as plain text |
| `cycle.test.mjs` | Create a comic, fresh start, failed generation and save, PDF export and import |
| `hero.test.mjs` | Photo upload, likeness rules, removed photo stays removed |
| `install.test.mjs` | Install arrow and installed app |
| `updates.test.mjs` | New build applied when idle, held while busy, offline start |
| `pageShape.test.mjs` | 2:3 pages, print quality, retry when a setting is refused |
| `bookPdf.test.mjs` | 6 × 9 PDF and import without a second margin |
| `realistic.test.mjs` | Keep realistic features is on by default |
| `coverArt.test.mjs` | Cover request, saved cover, a failed cover |
| `titleArt.test.mjs` | Lettering is repeatable, varies by seed, suits each style |
| `titlePage.test.mjs` | Title page in the reader, PNG, PDF and import |
| `marks.test.mjs` | Logo and page title marks |
| `readerLayout.test.mjs` | The reader fits every screen size; nothing at the top |
| `pageHeader.test.mjs` | No title or page number is requested in the art |
| `heroEdit.test.mjs` | Edits change only what was picked; undo |
| `storyStages.test.mjs` | Plot confirmed before scenes; stale scenes blocked |
| `cast.test.mjs` | Character roles, portraits only for named characters, a failed portrait |
| `splash.test.mjs` | Start screen during a download; never reloads over work |
| `loaders.test.mjs` | Pencil ring on waiting screens, page counts |
| `safety.test.mjs` | Word filter blocks real terms and leaves innocent words alone |
| `projects.test.mjs` | Projects save, reopen, migrate the earlier hero and delete |
| `castStudio.test.mjs` | Cast editor, picture upload and portraits |
| `redraw.test.mjs` | Only changed pages are redrawn; versions |
| `title.test.mjs` | Page title carries no version |

## Not covered
Real Gemini output, real phones and iPad, Safari, and how things look. Check those by hand after a release.

## On GitHub
**Tests** runs on every `v*` branch and pull request to `main`, and again before each publish.

## Add a test
Create `tests/name.test.mjs`. `openApp()` from `helpers/app.mjs` serves the built app and returns the page; `unlock()`, `makeHero()` and `draftStory()` get you to the part you want. Always call `close()`.
