# Tests

Nothing here needs a real API key. Google is replaced by a stand-in, so no test costs money.

| Kind | Where | What it does |
|---|---|---|
| Checks | `scripts/check-version.mjs`, `scripts/spec-appendix.mjs --check` | The version matches everywhere; SPEC.md matches the code |
| Tests | `tests/*.test.mjs` | Mostly use the built app in headless Chromium |

## Set up once

```bash
npm ci
npx playwright install --with-deps chromium
```

## Run

```bash
npm run check                 # the checks
npm test                      # build, then every test
npm run build && node --test tests/updates.test.mjs   # one file
```

## What is covered

| File | Covers |
|---|---|
| `key.test.mjs` | Lock screen, rejected key, key not stored as plain text |
| `cycle.test.mjs` | Create a comic, keep it in its project, start fresh, failed drawing and save, PDF export and import |
| `projects.test.mjs` | Projects save as you go, reopen, rename, duplicate and delete; migration of the earlier hero; deleting its photo |
| `hero.test.mjs` | Photo upload, likeness rules, removed photo stays removed |
| `heroEdit.test.mjs` | Edits send only what was picked; typed changes; undo; page rules for changes |
| `realistic.test.mjs` | Keep realistic features is on by default, an off choice is kept, a text hero is not realistic |
| `steps.test.mjs` | Going back through the steps of both editors and redoing them; undo of a redraw; photos changed or removed |
| `storyStages.test.mjs` | Storyline confirmed before scenes; character cards, Add from Cast and Remove; stale scenes; renames; older saves |
| `editLink.test.mjs` | Opening the hero or a character from the story, and getting back |
| `castStudio.test.mjs` | Cast editor: picture upload, consent, likeness, changes, redraw, undo, link with the storyline |
| `cast.test.mjs` | Roles, up to three portraits for named characters, which pictures a page gets, a failed portrait |
| `castPages.test.mjs` | A page is sent the real picture of each locked character on it; what marks pages for redraw |
| `sceneWho.test.mjs` | No description is sent for a character with a picture; the scene writer lists who is in each panel |
| `whoInPage.test.mjs` | Who's in this page ticks, the pictures sent and the previous page; What was sent; New character |
| `titleCard.test.mjs` | The Title page card: cover ticks, redraw, reopening the project |
| `coverArt.test.mjs` | Cover request on a new comic, saved cover, a failed cover, realistic hero |
| `coverRedraw.test.mjs` | Redrawing only the title page: what is sent, failures, second tap, project left behind |
| `titleArt.test.mjs` | Lettering is repeatable, varies by seed, suits each style |
| `titlePage.test.mjs` | Title page in the reader, PNG, PDF and import; older comics; fallback |
| `redraw.test.mjs` | Only changed pages are redrawn; versions; title-only change; failures |
| `pageShape.test.mjs` | 2:3 pages, print quality, retry when a setting is refused |
| `pageHeader.test.mjs` | No title or page number is requested in the art |
| `marks.test.mjs` | Logo, title and page number marks; imported pages; hero download |
| `bookPdf.test.mjs` | 6 × 9 PDF and import without a second margin; import size |
| `readerLayout.test.mjs` | The reader fits every screen size |
| `loaders.test.mjs` | Pencil ring on waiting screens, page counts |
| `splash.test.mjs` | Loading screen during a download; never reloads over work |
| `updates.test.mjs` | New build applied when idle, held while busy, offline start |
| `install.test.mjs` | Install arrow and installed app |
| `safety.test.mjs` | Word filter catches listed terms and disguises and leaves innocent words alone |
| `settingsKey.test.mjs` | A new key in Settings is checked before it replaces the old one |
| `keepScenes.test.mjs` | Asks before replacing scenes; older saved projects keep theirs |
| `projectName.test.mjs` | Renaming a project by its name or pencil, new projects included |
| `title.test.mjs` | Page title carries no version |

## Not covered
Real Gemini output, real phones and iPad, Safari, and how things look. Check those by hand after a release.

## On GitHub
**Tests** runs on every `v*` branch and pull request to `main`, and again before each publish.

## Add a test
Create `tests/name.test.mjs`. `openApp()` from `helpers/app.mjs` serves the built app and returns the page; `unlock()`, `makeHero()` and `draftStory()` get you to the part you want. Always call `close()`.
