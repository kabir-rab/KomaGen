# KomaGen: specification

**Version 1.0.0-beta.52.** This describes the app fully enough for a developer or an AI model to build it again from scratch. Data and prompts in the appendix are copied from the code by `npm run spec`.

## 1. Product

A browser app that turns a hero and a story idea into a short manga, using Google's Gemini API with **the user's own key**. Installable, usable on phones first, and free of any server of its own.

Flow: add a key → start a project → make a hero → add a cast (optional) → write a story → choose who is on each page and the title page → make the comic → read, export and share.

## 2. Technology

- React 18 and Vite 6, Tailwind CSS 3, `vite-plugin-pwa` (Workbox `generateSW`).
- `jspdf` (export), `pdfjs-dist` legacy build loaded only on import, `lucide` icons.
- Static hosting under a sub-path (GitHub Pages), so `base: './'` and all asset URLs are relative.
- The Hero, Story, Library and Reader screens are drawn by React once and then changed by element id by plain modules; the Projects and Cast screens use React state. A rebuild may use React state throughout, provided behaviour is the same.

## 3. Look

Dark only. Background `#0A0A0C`, cards `#141418`, borders white at 10%, accent `#7C5CFC` (hover `#6B48F5`), pale accent text `#c4b5fd`. Errors rose, warnings amber, success emerald. Fonts Inter and Noto Sans JP. Rounded corners (12 to 24 px). Buttons and inputs large enough to tap.

## 4. Screens

### Always present
- **Header:** icon and name "KomaGen" (no version), **Get app** (when it applies), **How it works** (i), **Settings** (cog) with a red count of unread errors.
- **Bottom navigation:** Projects, Library, Reader. The Hero, Cast and Story screens sit inside a project, under a bar with a back button (to the project's home), the project name and the three buttons **Hero**, **Cast** and **Story**. Projects stays highlighted on all three.
- **Banners:** storage nearly full, content filtered, rate limited (60-second countdown), downloading new version (small ring), update ready. Each can be dismissed or acted on.

### Loading screen
Shown at launch: the pencil ring around the app icon, a status line and the version. A static copy in `index.html` shows before React loads. Status: "Checking for updates…", "Downloading new version…", "Restarting…". Closes at once when offline or when there is no update; checking alone takes at most 3 seconds. It stays during a download, with **Continue without waiting**, after which the normal update rules apply. A restart that never happens is abandoned after 5 seconds. It fades into the app.

### Waiting
Every wait uses the same **pencil ring**: a pencil draws a ring, which fills instead where the amount of work is known. AI waits show it around a changing emoji, with one changing line and a count such as "Page 2 of 3" (the title is for screen readers only). Importing and building PDFs show the page count and fill the ring. The title page wait and the "Checking…" messages use a small ring. With reduced motion the ring only fades.

### Key lock screen
Covers the app and makes it inert until Google accepts a key. Title "Add your Gemini API key", link to Google AI Studio, password field, **Save and continue**, and **Get app**. The key is checked with `GET {models}?pageSize=1` and header `x-goog-api-key`: 200 or 429 is valid; 400, 401 or 403 invalid; anything else unknown. A new key is saved only if valid. A key saved earlier still opens the app when Google cannot be reached. A rejected key, or removing it, locks the app again. The Settings dialog also checks a changed key before saving: if rejected or Google cannot be reached, nothing is saved, the old key stays and the dialog says why (button "Checking…"; a result arriving after the dialog closed is ignored). An unchanged key saves offline; an emptied one removes the key and locks the app.

### Install arrow
After the loading screen, if the app is not installed and can be, an arrow points to the visible **Get app** button with "Install KomaGen" and **Skip**. It never blocks use, hides while a dialog or menu is open, and never returns after Skip, Get app or installing.

### Projects
The app opens here. **+ New project**; cards newest first (picture, name, hero, pages, comic versions) with a menu: Rename, Duplicate (no comic versions), Delete (asks; comics stay in the Library). Total size, "Saved on this device only". **New project** goes straight to the Hero screen. Opening a card shows its home, with **‹ Projects** (save and close): 1 Hero (drawing and original photo), 2 Supporting cast (names and pictures), 3 Story (title and progress), 4 Comic (versions, **Read**). The original photo can be viewed, replaced, downloaded or deleted. A project is made on **New project** or on first content; an empty unnamed one is removed on closing. Name: the user's, else story title, else "<hero>'s project", else "Untitled project". On the project page and in the bar above Hero, Cast and Story, tapping the name or the pencil beside it opens Rename, even before anything is saved. Saving it unchanged keeps the automatic name; clearing it returns to automatic.

### Step bar (hero and cast)
Both editors head with four buttons, **Name · Mode · Create · Customise**. The current step is highlighted and numbered, completed steps show a tick, and every step the data allows is tappable. Later steps also have **Back to …**. Going back changes nothing until **Generate**. With a drawing, step 3 says "Portrait kept" and offers **Keep this one → Customise**, and its button reads **Generate again (1 image)**. **Undo** also restores a drawing replaced by a redraw (the last five, saved with the project) and never restores a removed photo. The hero's Finalize step counts as part of Customise.

### Supporting cast (optional)
**List:** "Supporting cast" with, for each character, a picture (portrait, else uploaded picture, else initial; tap to enlarge), name, role and source ("From an uploaded picture", "From a description" or "From the storyline", plus "portrait out of date"); then **+ Add character** and **Continue to story →**. Opening a named character, from this list or a story card, goes to step 2 (Mode) with the current choice highlighted; a new or unnamed one to step 1. Nothing is removed by opening. The hero follows the same rule from the story card, project page and Hero tab.

**Editor**, mirroring the hero's, with a preview stage above:
1. Name (at most 40 characters), role (**Villain**, **Ally** or **Other**) and **Person** or **Pet**. A name already used by the hero or another character is warned about.
2. **Text to Character** or **Upload Image**. Choosing text when there is a picture asks before removing it.
3. A description box, or a picture (same warning as the hero; 1024 px) with **Keep realistic features** (on by default) and remove photo; then **Generate (1 image)**. The art style used is named.
4. The hero's quick changes (pets get fur colour and outfit or accessory only), a typed tweak, **Apply Changes / Regenerate**, **Undo last change (free)**, the list of changes made, **Redraw from picture** or **from description (1 image)** and **Done**.

**Delete character** (asks) removes them from the cast and the storyline. A name left empty reverts when the editor closes.

A character with a picture has no description box, and their written description is never sent, whatever the toggle. With the toggle on, send the picture with the hero's strength of likeness rules, worded for people and animals, without a requested aspect ratio. With it off, the picture is a reference that may be stylised. A change edits the current portrait: send the portrait, then the picture when the toggle is on, asking for only that change, worded as for the hero. Changes are remembered, apply to redraws and pages, outrank the picture, and can be undone (the last five). A new or removed picture clears them. A changed description, picture, setting or art style marks a portrait out of date without redrawing it; redraw it before making further changes.

The Cast is the source of truth for every character. Storyline characters share the cast member's id, so renaming keeps pictures, and a rename is written into the title, synopsis and scenes (whole words; short forms of a name only when no one else shares them) once the story is shown again.

### Hero, five steps
A preview stage sits above, under the step bar. A restart button asks, then clears the hero.

1. **Name.** Empty field. Live safety status ("Safe name" or "Flagged"); nothing shown when empty. **Next** or Enter; an empty name says "Please enter a character name". Trim, remove `<>`, at most 32 characters.
2. **Creation mode.** **Text to Character** or **Upload Image**.
3. **Text:** description box (empty, with an example placeholder) and **Generate**. **Photo:** drop zone or tap, upload status line, **Keep realistic features** switch (on by default; a choice lasts until the next fresh start), clear-photo button, **Generate**.
4. **Customise.** Hair style (bob, spiky, long, ponytail), outfit (techwear, uniform, armor, cloak), six hair colours (silver `#E2E8F0`, crimson `#EF4444`, cobalt `#3B82F6`, violet `#A855F7`, obsidian `#18181B`, amber `#F59E0B`), five skin tones (`#FDE2D2`, `#F1C29B`, `#D99B6C`, `#B57449`, `#7D4B2B`). Chosen presets are written into an edit box, before any text the user adds. **Apply Changes / Regenerate** sends an edit; **Finalize Character**. Both drop-downs start on "Keep current". An edit sends **only** what was just picked or typed, and picks reset afterwards. A colour-only change keeps cut, length, hairline, thinning areas and adds no hair. A note warns that some styles add hair. **Undo last change** restores the previous drawing (the last five).
5. **Finalise.** **Download / Save** (watermarked PNG), **Start Story →**, **Back to Customise**, **Start Over**.

Screen readers hear "Step N of 5 · …". Steps above 1 need a valid name; Customise needs a drawing. With a photo, the stage shows original and result side by side, then shrinks the original to a corner badge. Tapping a picture opens it full screen with zoom. A failed generation stays on the step and opens the console.

**Upload warning.** Before the file picker, and after a drag and drop: only pictures of people who consented; **no images of children**; nothing explicit, violent, hateful, private or ID documents; the picture is sent to Google. **Cancel** or **I agree, continue**.

### Story (Story Studio), three tabs
A reset button asks, then clears the story.

1. **Plot:** text box with live safety warning, genre chips, art style list, page count 1 to 4 (default 2), right-to-left switch, **Draft Storyline →**.
2. **Storyline:** editable title and summary, then **Characters in this story** as cards with no text inputs. The hero's card comes first, marked "Your hero". Each supporting card shows picture, name, role, a line saying where the look comes from ("Real likeness from picture", "From picture", "From the story: …", "Your description: …" or "No description yet", then any changes made) and **New** for a story-invented character that nobody has edited or drawn. Tapping a card opens that character's editor with **← Back to story**; characters open at Mode. Each supporting card has **Remove from story** (they stay in the Cast, and a new draft leaves them out); below are **+ Add from Cast** and **+ New character**. Then **← Edit Original Plot**, **Re-draft** and **Confirm & create scenes →** (**View scenes →** when nothing changed, **Confirm & recreate scenes →** when stale). Characters the story invents join the Cast at once with the story's description.
3. **Scenes:** the **Title page** card, then a card for each page.
   - **Title page card:** the current art (once there is a comic), **Who's on the cover** ticks (hero fixed; default also the first villain), **Redraw title page (1 image)** for the latest comic, and **What was sent**.
   - **Page card:** page number, layout name, grid, gutters and panels (camera, action, dialogue or "(silent)"). **Edit** makes one page's panels editable, with **Save** (word filter; every panel needs an action) and **Cancel**; the make buttons hide meanwhile.
   - **Who's in this page:** ticks under **In the scene** and **Everyone else in your Cast**, offering every cast member, with the hero fixed; **+ New character** opens the editor. **What was sent** lists the pictures that went with the drawn page.

Changing the summary, the hero's name, who the supporting characters are or their roles, page count or genre makes scenes stale: say so and block step 3 and generation until they are recreated, asking first because page edits are lost. Art style and reading direction do not (they only change drawing). A new title, a change of anyone's looks, a rename made in the Cast, or a character added from a scene card does not.

Below the scenes are a **Print quality** switch (off by default, remembered) and **Confirm & Generate Comic Pages**, enabled only with a hero picture and current scenes; otherwise say what is missing, with **Go to Hero**. Once there is a comic, pages show "Drawn" or "Edited – needs redraw", a note says what changed, and the buttons are **Redraw N changed pages · M images** (or **Save with the new title** / **Save the shorter comic · no images**) and **Redraw the whole comic · K images**.

### Library
Storage used against quota with a bar (warn at 82%), **Import a PDF comic**, then stories newest first: title, page count, LTR or RTL, **PDF**, delete (asks first). Tap to open. Empty state: "No saved stories yet."

### Read
Without a story: "No story selected" and **Load from library**. With one: a cover slide, a slide per page, and an end slide (**Read Again**, **Back to Library**).
- Top bar: no title or page number (screen readers only); reading direction, show or hide arrow buttons (remembered), full screen (with a fixed-position fallback), download.
- The reader fills exactly the space between the header and the bottom tabs, with no page scroll. Short screens get tighter spacing and a one-line bottom bar.
- Bottom: previous and next, a scrubber with a preview bubble, hint, zoom level (tap to reset).
- Gestures: swipe to turn (threshold the smaller of 72 px or 16% of width, with resistance at both ends), pinch 100% to 400%, drag to pan when zoomed, tap the outer 15% to turn, tap the middle to hide the bars. Double tap toggles zoom.
- Keys: arrows and Space turn pages, F full screen, Escape leaves full screen.
- Each comic opens with its own direction. Right-to-left swaps next and previous between pages.
- Opening or creating a story starts at the cover.

### Download dialog
**Full comic (PDF)**, **Current page (PNG)**, **All pages separately**.

### Settings menu
API key and models, Console (with unread error count), Safety and privacy, Your images and data, About.
- **Models:** key, text model and image model; blank model fields fall back to the defaults.
- **Console:** newest 100 entries, filter by level, copy, clear. The API key is replaced with `[key]`.
- **About:** version with a Beta label, release date, **Check for updates**, what the app does, licence.

### How it works
Eight steps in a dialog, each a screenshot, "Step N of 8", a title and one instruction, with **Back**, **Next** and, on the last, **Got it**:

| Step | Title | Picture |
|---|---|---|
| 1 | Add your key | `guide/1-key.jpg` |
| 2 | Start a project | `guide/2-project.jpg` |
| 3 | Make your hero | `guide/3-hero.jpg` |
| 4 | Add your cast | `guide/4-cast.jpg` |
| 5 | Write the story | `guide/5-story.jpg` |
| 6 | Choose who's on each page and the title page | `guide/6-pages.jpg` |
| 7 | Find your comics | `guide/7-library.jpg` |
| 8 | Read and export | `guide/8-reader.jpg` |

The pictures live in `public/guide/`, are also used by the README, and are made by `scripts/screenshots.mjs` (`npm run screenshots`): it drives the built app on a phone-sized screen, with Google replaced by a stand-in that answers with the invented characters in `scripts/sample-art.mjs`, so no real person is ever shown.

## 5. Generation

All calls are `POST {base}/{model}:generateContent` with the key in the `x-goog-api-key` header, never in the address. HTTP 429 or `RESOURCE_EXHAUSTED` shows the rate banner. 401, 403 or `API_KEY_INVALID` locks the app. Image calls ask for `responseModalities: ['TEXT', 'IMAGE']`; the storyline call asks for `application/json`.

1. **Hero:** from a description, or from a photo. With **Keep realistic features** use the likeness prompt. Art style words apply to linework, shading and background, not anatomy.
2. **Edit:** send the current hero (and the original photo if realistic) with only the requested change. Lock everything else. Record it in `hero.changes`, which overrides the real photo in later edits, pages and the cover.
3. **Storyline, two requests:** first JSON with title, synopsis and characters (`{name, role, description}`, role `villain`, `ally` or `other`; missing or unknown means `other`) and no pages. The request includes the cast with exact names and roles; any the model leaves out are added. Removed characters are not mentioned, and story-invented ones still untouched are replaced by the new draft's. After the user confirms, a second request with those exact values and names returns the pages of panels, each panel listing the supporting `characters` visible in it. No placeholder pages. For a character with a picture, neither request sends the written description, and both tell the writer not to describe the appearance of the hero or pictured characters.
4. **Pages:** one call per page, in order. Ask for 2:3 portrait with `generationConfig.imageConfig.aspectRatio`, plus `generationConfig.imageConfig.imageSize: "2K"` when **Print quality** is on. If Google refuses the request (HTTP 400, not a bad key), retry without the size, then without the shape. Fit every result onto a 2:3 page without cropping: white around other shapes, differences under 2% stretched. Send the hero sheet, the original photo if realistic, the characters on the page (below) and the previous page for continuity, each labelled. Choose a layout for each page, avoiding repeats. The prompt gives no title or page numbers and forbids headers, footers and the comic's name; panels fill the page, leaving a plain strip about 6% high at the bottom for the marks.
5. **Who is in a page:** the ticks, once the user has touched them. Until then, the union of the panels' `characters` lists and the names found in actions and dialogue: the whole name, without "The" or a title, or a first name no one else shares. Capitals matter, and Japanese and Chinese names match anywhere.
6. **Portraits:** before drawing pages, ask the image model for one full-body portrait, plain background and no lettering, of each supporting character who needs one: at most 3 of those on any page, villains first, then allies, then others, and only those on a page being drawn. Portraits are saved in the project's cast and reused. A failed portrait is logged and the page relies on the picture or description.
7. **Characters in a page request:** only those on the page. Attach each portrait, labelled with the name, after the hero references and before the previous page; the prompt also describes each one. With **Keep realistic features** on for a character, also attach their picture, labelled `Real picture of NAME`, after the portrait, put likeness rules in place of the description, and do not send the previous page. Page and title page rules for a real person or pet limit the art style to linework, shading, colour and background (as for the hero) and require every real subject to be drawn at one level of realism. Each drawn page records what was sent (shown under **What was sent**).
8. While waiting, show a full-screen loader with rotating lines. Its ring counts one step for each portrait, page and title page.

**After drawing.** Save the comic to the Library, open the reader and record it as the next version in the project, which keeps its hero and story. If a page or the save fails, lose nothing and record no version.

**Versions and partial redraw.** Each version records fingerprints of the global settings (hero picture and likeness changes, art style, genre, direction, print quality) and of each page (panels, and the characters on it with look and portrait; with likeness on, their picture in place of the description), plus its layouts. Changed pages only are redrawn into a new Library story that reuses the other pictures, the cover art and the layouts, sending the previous page for continuity (not with a locked character). A change of title alone uses no requests. A changed global setting redraws everything.

Images are resized in the browser and stored as WebP (JPEG where WebP cannot be written): uploaded photo 1024 px at 0.9, hero 1024 px at 0.8, pages 1280 px at 0.78, or 2528 px at 0.9 with **Print quality** (off by default; the previous-page reference stays at 1280 px).

## 5a. Title pages

Every new comic has a title page before page 1.

- **Art:** after all story pages succeed, one extra image request makes cover art in the chosen art style and genre mood, with a random composition and **no lettering**. It sends page 1 as a style guide (same art style, linework and colouring; no copied composition or lettering), the style prompt ahead of the mood, the hero references, and the ticked characters' saved portraits and, where locked, pictures and likeness rules. No portraits are drawn for it. If it fails, page 1 is used as the art; the comic is still saved.
- **Redraw title page:** one image request, in the latest comic's art style and genre, replaces the art in that saved comic (no new version). A failed drawing or save keeps the old one.
- **Saved with the comic:** `cover: { art, seed, styleId, hero }`. Pages stay untouched.
- **Lettering** is drawn by the app (`titleArt.js`) from the seed, so it never changes and is always spelt correctly. It adds "Starring <hero>". Font, colours, top or bottom placement, alignment, tilt, size and effects are random within each style: Shonen bold and bright; B&W Manga black, white and grey only; 90s Retro warm and faded with offset shadows; Seinen tall, off-white and deep red; Chibi rounded pastels. The bottom-right corner stays free for the logo. Ten open-licence fonts are bundled; other scripts use system fonts.
- **One composer** (`compose.js`) draws the picture used by the reader, PNG and PDF, so they match.
- **Older comics** without a `cover` get a stable title page over page 1, style Shonen, no hero tag. **Imported PDFs** get none, unless they carry `komagen:cover`, in which case page 1 becomes `cover: { finished }` and is shown unchanged.
- The reader shows it whole, with **Start Reading** below it.

## 6. Safety

- Scan names, prompts, titles and scripts for bad language, sexual content and gore in several languages (English, Spanish, French, German, Japanese, Korean, Italian, Portuguese, Arabic transliteration). Match whole words only, Unicode-aware and after NFKC normalisation, so words like "Essex" are not flagged; plurals, inflections and compounds are listed explicitly. Catch simple disguises: look-alike characters (`@`/`4`→a, `3`→e, `1`/`!`→i, `0`→o, `5`/`$`→s, `7`→t), punctuation inside a word, and spaces only between single letters (`n u d e`). Never match across ordinary words. Japanese and Chinese terms match anywhere, except inside listed harmless words; short Korean terms have word-start rules. Only the matched text is replaced. The word lists are in `src/features/safety.js`.
- A flagged name is blocked or replaced with a safe one (Kira, Sora, Ren, Hana, Aoi, Kai). Flagged words in prompts become `[filtered]` with a banner.
- Every generation prompt also carries the text or image safety guard.
- The **Safety and privacy** screen covers consent, no images of children, identifying details, responsible use and shared devices.
- Escape all AI-written and user-written text before inserting it as HTML.

## 7. Watermark, export and import

- **Marks:** bottom right, a translucent dark rounded pill with the unchanged app icon and "KomaGen" in white. Story pages also carry the story title bottom left in a fainter pill (13 px on a 600 px page, ellipsis if long). Story pages also carry the page number, from 1, bottom centre. All inset about 2% and scale with the page. Title pages and the hero download carry only the logo pill. Added to reader pages and exports; saved originals are not changed, and imports already marked are left alone.
- **PDF export:** a 6 × 9 in portrait book page (432 × 648 pt) per image, fitted and centred in a 5.5 × 8.25 in art box. Properties: the title, and keywords `komagen:wm komagen:book`, plus `komagen:rtl` for right-to-left. A title page is page 1, adding `komagen:cover`.
- **PDF import:** up to 50 MB and 40 pages, no password. Render each page with the longer side 1280 px as JPEG 0.85. Title from the document, else the file name, cleaned, at most 80 characters. Keywords restore direction and prevent a second watermark. With `komagen:book`, render only the art box, so no second margin appears; its longer side is 1280 px, or 2528 px with Print quality, never above what the PDF holds. Do not evaluate code from the file.

## 8. Saved data

| Where | Key | Holds |
|---|---|---|
| IndexedDB `komagen_db_v6` / `store` | `hero` (before Projects) | `{name, description, image, originalImage, sourceLabel, keepRealistic}`; `null` means cleared |
| same | `stories` | `[{title, isRTL, pages[], pageLayouts[], cover?, imported?, watermarked?, id?, projectId?, version?}]` |
| IndexedDB `komagen_secure` / `secrets` | `apiKey` | `{key, iv, data}`: AES-GCM 256, key not extractable |
| `localStorage` | `komagen_text_model`, `komagen_image_model` | Model choices |
| `localStorage` | `komagen_keep_realistic_v2` (off only when `false`), `komagen_print_quality`, `komagen_reader_controls` | Preferences |
| `localStorage` | `komagen_install_hint_done` | Install arrow dismissed |
| IndexedDB `komagen_projects` / `projects` | project id | `{id, customName, createdAt, updatedAt, data, comics[]}`; `data` is the hero and story screens (including `heroHistory`, the steps reached and the draft) and `cast[]` of `{id, name, role, description, photo, portrait, portraitLook, keepLikeness, changes, history, kind, mode, fromStory?}`. The draft is `{title, synopsis, characters: {hero, supporting[]}, pages[], scenesKey, removed[], cover?: {who, sent}}`; a page may carry `who` (ticked ids) and `sent`. `comics[]` is `{storyId, version, at, keys, layouts}`. Pictures are Blobs. Autosaved about once a second and when the app is hidden |
| `localStorage` | `komagen_projects_migrated` | The earlier hero has been copied |
| `sessionStorage` | `komagen_update_reload` | Stops an update reload loop |

On first run a hero in `komagen_db_v6`/`hero` is copied into a project. That record is never written again, except to remove a photo the user deletes or replaces, so that an earlier release can be restored without losing data.

Older versions kept `komagen_api_key` and `komagen_hero` in `localStorage`: move them across once, then delete them. Never let an old copy bring back a cleared hero.

## 9. Installing, offline and updates

- Manifest: name "KomaGen — AI Manga Studio", short name "KomaGen", standalone, colours `#0A0A0C`, relative `start_url` and `scope`, icons 72 to 512 px and a 512 px maskable icon. The apple touch icon is 180 px.
- **Get app:** use the browser's install prompt where offered. On iPhone and iPad (including iPadOS reporting itself as a Mac) show the Share → Add to Home Screen steps; Android without a prompt shows menu steps; Safari on Mac shows Add to Dock. Hidden in the installed app.
- Precache every built file (up to 5 MB each), so the app opens offline. Generating needs the internet.
- **Updates:** check at launch, on reconnecting, on returning to the app and hourly. Download automatically. Apply only when nothing is in progress: no loader, dialog, import or export; no draft; hero at step 1; no unsaved typing; not reading. Otherwise show **Update ready** with **Reload**.

## 10. Security

Build-time Content Security Policy: `default-src 'self'`; scripts `'self' 'unsafe-inline'`; fonts `'self'` and Google Fonts; styles `'self' 'unsafe-inline'` and Google Fonts; images `'self' data: blob:`; connections only to itself and `generativelanguage.googleapis.com`; no objects; `base-uri 'self'`. No analytics. Only the key is encrypted, and the app says so.

## 11. Acceptance checks

- A rejected key keeps the app locked; an accepted one survives reload and is not readable in `localStorage`.
- A project reopens with its hero and story after a reload; **New project** starts blank. After a failure, nothing is lost.
- Redrawing one edited page sends one image request and keeps the earlier version.
- A cleared hero or removed photo never returns.
- An update never reloads over unfinished work, and applies when asked.
- An exported PDF imports with its title and direction, without a second watermark.
- The install button and arrow do not show in the installed app.

## Appendix: data and prompts

<!-- appendix:start -->

### Models, art styles and genres
From `src/features/config.js`.

```js
export const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const DEFAULT_TEXT_MODEL = 'gemini-3.8-flash';

export const DEFAULT_IMAGE_MODEL = 'gemini-nano-banana-3';

export const ART_STYLES = [
  { id: 'shonen', label: 'Modern Shonen — Vibrant', prompt: 'Modern shonen anime manga style, crisp bold ink linework, vibrant cel-shading, dynamic speed lines, high contrast lighting.' },
  { id: 'mono_manga', label: 'B&W Manga — Classic Ink', prompt: 'Pure black and white Japanese manga illustration, traditional dip-pen ink linework, halftone screentones, crisp hatching, zero color.' },
  { id: 'retro_90s', label: '90s Retro Anime — Nostalgic', prompt: '1990s retro cel anime aesthetic, subtle film grain, muted warm pastel color palette, classic hand-painted background look.' },
  { id: 'seinen', label: 'Seinen / Dark — Gritty', prompt: 'Seinen dark fantasy manga art style, detailed cross-hatching, heavy dramatic shadows, realistic anime proportions.' },
  { id: 'chibi', label: 'Chibi / Cozy — Soft', prompt: 'Chibi slice-of-life anime style, rounded cute proportions, soft warm watercolor tones, clean rounded outlines.' }
];

export const GENRES = [
  { id: 'action', label: 'Action', directive: 'Diagonal irregular panels, tight close-ups, motion blurs, high contrast rim lighting, energetic short dialogue.' },
  { id: 'adventure', label: 'Adventure', directive: 'Wide establishing shots, open panel gutters, atmospheric horizon views, sense of wonder and momentum.' },
  { id: 'dramatic', label: 'Dramatic', directive: 'Tall vertical panels, heavy pauses, expressive eye close-ups, chiaroscuro shadows, high emotional tension.' },
  { id: 'sad', label: 'Sad', directive: 'Minimal dialogue, generous negative space, lingering silent shots, desaturated tones, rain motifs.' },
  { id: 'comedy', label: 'Comedy', directive: 'Snappy balanced 4-panel pacing, exaggerated reaction faces, bright flat lighting, playful comedic timing.' }
];
```

### Page layouts and how one is picked
From `src/features/comic.js`.

```js
export const PAGE_LAYOUT_ARCHETYPES = [
  { id: 'splash_opener', label: 'Full-Bleed Splash Opener', grid: '1 giant hero establishing panel + 1 narrow bottom caption strip', gutters: 'thin edge bleed' },
  { id: 'action_diagonals', label: 'Shattered Action Diagonals', grid: 'tilted action panels + tight impact close-up + speed-line wedge', gutters: 'jagged/angled' },
  { id: 'four_koma_grid', label: '4-Panel Rhythm Grid', grid: '2x2 balanced beats with escalating punchline framing', gutters: 'even crisp white' },
  { id: 'vertical_tension', label: 'Tall Dramatic Cascade', grid: 'stacked vertical strips + narrow reaction slit + shadow reveal', gutters: 'tall breathing gaps' },
  { id: 'asymmetric_split', label: 'Asymmetric L-Split', grid: '1 tall side panel (40%) paired with 3 stacked horizontal beats (60%)', gutters: 'varied asymmetric' },
  { id: 'silent_panoramic', label: 'Widescreen Cinema Strip', grid: '2 ultra-wide letterbox panels + 1 inset detail box', gutters: 'wide moody black/white' }
];

export function pickDynamicPageLayout(pageObj, pageIndex, totalPages, genreId, usedIds) {
  const panels = Array.isArray(pageObj?.panels) ? pageObj.panels : [];
  const textBlob = `${pageObj?.layout || ''} ${panels.map(p => `${p.camera || ''} ${p.action || ''} ${p.dialogue || ''}`).join(' ')}`.toLowerCase();

  let preferred = null;
  if (pageIndex === 0 && (textBlob.includes('establish') || textBlob.includes('wide') || textBlob.includes('horizon') || textBlob.includes('arrive'))) {
    preferred = 'splash_opener';
  } else if (genreId === 'comedy' && panels.length >= 3) {
    preferred = 'four_koma_grid';
  } else if (genreId === 'sad' || textBlob.includes('silent') || textBlob.includes('quiet') || textBlob.includes('rain')) {
    preferred = 'silent_panoramic';
  } else if (textBlob.includes('fight') || textBlob.includes('chase') || textBlob.includes('blast') || textBlob.includes('dash') || genreId === 'action') {
    preferred = 'action_diagonals';
  } else if (textBlob.includes('shock') || textBlob.includes('reveal') || textBlob.includes('stare') || genreId === 'dramatic') {
    preferred = 'vertical_tension';
  } else {
    preferred = 'asymmetric_split';
  }

  let chosen = PAGE_LAYOUT_ARCHETYPES.find(a => a.id === preferred && !usedIds.has(a.id));
  if (!chosen) {
    chosen = PAGE_LAYOUT_ARCHETYPES.find(a => !usedIds.has(a.id));
  }
  if (!chosen) {
    chosen = PAGE_LAYOUT_ARCHETYPES[(pageIndex + totalPages) % PAGE_LAYOUT_ARCHETYPES.length];
  }
  usedIds.add(chosen.id);
  return chosen;
}

// The layouts of a partial redraw: a page that has been drawn keeps its own.
function keptLayouts(plan) {
  const used = new Set(plan.comic.layouts);
  const pages = state.draftScript.pages;
  return pages.map((p, i) => PAGE_LAYOUT_ARCHETYPES.find(a => a.id === plan.comic.layouts[i]) || pickDynamicPageLayout(p, i, pages.length, state.genreId, used));
}

// The page whose scene is open for editing. The page itself, so that recreated scenes drop the form.
let editing = null;

const FIELD = 'w-full mt-0.5 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C5CFC]';

const editFields = (p) => `
  <div data-panel class="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1.5">
    <div class="text-[11px] font-semibold text-white">Panel ${escapeHtml(p.panel)}</div>
    <label class="block text-[10px] text-zinc-400">Camera<input data-field="camera" type="text" maxlength="60" value="${escapeHtml(p.camera || '')}" class="${FIELD}" /></label>
    <label class="block text-[10px] text-zinc-400">Action<textarea data-field="action" rows="3" class="${FIELD} resize-y">${escapeHtml(p.action || '')}</textarea></label>
    <label class="block text-[10px] text-zinc-400">Dialogue (leave empty for silence)<textarea data-field="dialogue" rows="2" class="${FIELD} resize-y">${escapeHtml(p.dialogue || '')}</textarea></label>
  </div>`;

const panelText = (p) => `
  <div class="p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-y-0.5">
    <div class="text-zinc-300"><strong class="text-white">Panel ${escapeHtml(p.panel)}</strong> (${escapeHtml(p.camera || 'Shot')}): ${escapeHtml(p.action)}</div>
    ${p.dialogue ? `<div class="text-[#d8b4fe] italic">"${escapeHtml(p.dialogue)}"</div>` : '<div class="text-zinc-500 italic">(silent)</div>'}
  </div>`;

const statusChip = (changed) => (changed
  ? '<span data-page-status class="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-200">Edited – needs redraw</span>'
  : '<span data-page-status class="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">Drawn</span>');

const PRIMARY = 'w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20 disabled:opacity-45 disabled:cursor-not-allowed';
const SECONDARY = 'w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs disabled:opacity-45 disabled:cursor-not-allowed';
const GENERATE_LABEL = 'Confirm & Generate Comic Pages';
const images = (n) => (n ? `${n} image${n === 1 ? '' : 's'}` : 'no images');

// A picture's length and end are enough to tell it apart.
const tail = (url) => url && `${url.length}:${url.slice(-64)}`;
const memberOf = (c) => memberById(c.id) || castMember(c.name);
const pictureOf = (c) => memberOf(c)?.portrait || memberOf(c)?.photo || null;

// What the chips on the cards show. When it changes, the cards are out of date.
const characterKey = () => JSON.stringify([
  state.hero?.name, tail(state.hero?.image),
  ...roster().map((c) => [c.id, c.name, c.role, tail(pictureOf(c))]),
]);
let shownCharacters = '';

// A tickable character. Without `attrs` it is the hero: always ticked, and not to be changed.
function chip({ key, name, src, on, attrs, pictures }) {
  if (src) pictures.set(key, src);
  const face = src
    ? `<img data-thumb="${escapeHtml(key)}" alt="" class="w-full h-full object-cover" />`
    : escapeHtml([...String(name).trim()][0]?.toUpperCase() || '?');
  return `<button type="button" ${attrs || 'data-hero-chip disabled title="Your hero is always included"'} aria-pressed="${on}" class="min-h-[44px] min-w-[44px] max-w-full flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-lg border text-xs ${on ? 'bg-[#7C5CFC]/25 border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-400'}"><span aria-hidden="true" class="w-8 h-8 shrink-0 rounded-md overflow-hidden bg-black/40 flex items-center justify-center text-[11px] font-semibold text-zinc-400">${face}</span><span aria-hidden="true">${on ? '✓' : ''}</span><span data-name class="min-w-0 break-words text-left">${escapeHtml(name)}</span></button>`;
}

const heroChip = (pictures) => chip({ key: 'hero', name: state.hero?.name || 'Hero', src: state.hero?.image, on: true, pictures });

const chipGroup = (label, chips, heading = 'text-[10px] text-zinc-400') => `
        <div role="group" aria-label="${label}" class="space-y-1">
          <div class="${heading}">${label}</div>
          <div class="flex flex-wrap gap-1.5">${chips.join('')}</div>
        </div>`;

function whoGroup(page, idx, everyone, pictures) {
  const here = new Set(charactersOnPage(page, everyone, state.hero?.name || '').map((c) => c.id));
  const toChip = (c) => chip({ key: c.id, name: c.name, src: pictureOf(c), on: here.has(c.id), attrs: `data-who="${escapeHtml(c.id)}" data-who-page="${idx}"`, pictures });
  const others = everyone.filter((c) => !here.has(c.id));
  return `
      <div role="group" aria-label="Who's in page ${escapeHtml(page.page_number)}" class="space-y-1.5">
        <div class="text-[11px] font-semibold text-white">Who's in this page</div>
        ${chipGroup('In the scene', [heroChip(pictures), ...everyone.filter((c) => here.has(c.id)).map(toChip)])}
        ${others.length ? chipGroup('Everyone else in your Cast', others.map(toChip)) : ''}
        <div class="text-[10px] text-zinc-500">Tick anyone to add them, even if the scene does not mention them. Your hero is always included.</div>
        <button type="button" data-new-character class="min-h-[44px] w-full rounded-lg border border-dashed border-white/15 text-xs text-[#c4b5fd] hover:bg-white/5">+ New character</button>
      </div>`;
}

// The first card of the scenes: who is on the title page, and the art it has now.
function titleCard(everyone, open, pictures) {
  const latest = latestComic();
  const art = latest?.story.cover?.art;
  if (art) pictures.set('cover', art);
  const on = new Set(coverCharacters().map((c) => c.id));
  const sent = state.draftScript.cover?.sent;
  return `
    <div data-title-card class="bg-[#141418] border border-white/10 rounded-2xl p-3.5 space-y-2">
      <div class="text-xs font-semibold text-[#c4b5fd]">Title page</div>
      <div class="flex items-start gap-3">
        ${art ? '<img data-thumb="cover" data-cover-art alt="Current title page art" class="w-16 shrink-0 aspect-[2/3] object-cover rounded-lg border border-white/10" />' : ''}
        <p class="text-[10px] text-zinc-400">Drawn in the comic's style, using page 1 as the guide.</p>
      </div>
      ${chipGroup("Who's on the cover", [heroChip(pictures), ...everyone.map((c) => chip({ key: c.id, name: c.name, src: pictureOf(c), on: on.has(c.id), attrs: `data-cover-who="${escapeHtml(c.id)}"`, pictures }))], 'text-[11px] font-semibold text-white')}
      ${latest ? '<button type="button" data-redraw-cover class="min-h-[44px] w-full rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white disabled:opacity-45">Redraw title page (1 image)</button>' : ''}
      ${sent?.length ? `
      <details data-cover-sent ${open ? 'open' : ''} class="text-[11px] text-zinc-400">
        <summary class="cursor-pointer py-2">What was sent</summary>
        <ul class="list-disc pl-4">${sent.map((label) => `<li>${escapeHtml(label)}</li>`).join('')}</ul>
      </details>` : ''}
    </div>`;
}

// “+ New character” was used on current scenes: the scenes' key then, and who was in the storyline.
let adding = null;

export function startNewCharacter() {
  const draft = state.draftScript;
  adding = draft && hasStoryDraft()
    ? { draft, key: draft.scenesKey, ids: new Set(draft.characters.supporting.map((c) => c.id)) }
    : null;
}

// A character added from a scene card is there to be ticked, so that alone does not make the scenes stale.
function keepScenesCurrent() {
  if (!adding || adding.draft !== state.draftScript) return;
  const now = sceneKey();
  if (now === adding.draft.scenesKey) return;
  const [synopsis, cast, ...rest] = JSON.parse(now);
  const rows = adding.draft.characters.supporting.filter((c) => c.name);
  cast.supporting = cast.supporting.filter((_, i) => adding.ids.has(rows[i].id));
  if (JSON.stringify([synopsis, cast, ...rest]) !== adding.key) return;
  adding.draft.scenesKey = now;
  updateComicGate();
}

const sentList = (page, open) => (page.sent?.length ? `
      <details data-sent ${open ? 'open' : ''} class="text-[11px] text-zinc-400">
        <summary class="cursor-pointer py-2">What was sent</summary>
        <ul class="list-disc pl-4">${page.sent.map((label) => `<li>${escapeHtml(label)}</li>`).join('')}</ul>
      </details>` : '');

// The buttons under the scenes: make the comic, or, once there is one, redraw what changed.
function renderComicActions(plan) {
  const generate = document.getElementById('genComicBtn');
  const redraw = document.getElementById('redrawBtn');
  const note = document.getElementById('redrawNote');
  if (!generate || !redraw || !note) return;
  document.getElementById('comicActions').classList.toggle('hidden', Boolean(editing));
  const partial = Boolean(plan && !plan.reasons.length && plan.dirty);
  redraw.classList.toggle('hidden', !partial);
  redraw.disabled = !(hasHeroBase() && hasStoryDraft());
  generate.className = plan && (partial || !plan.dirty) ? SECONDARY : PRIMARY;
  generate.textContent = plan ? `Redraw the whole comic · ${images(plan.fullImages)}` : GENERATE_LABEL;
  note.classList.toggle('hidden', !plan);
  if (!plan) return;
  const n = plan.redraw.length;
  redraw.textContent = n
    ? `Redraw ${n} changed page${n === 1 ? '' : 's'} · ${images(plan.images)}`
    : `Save ${plan.titleChanged ? 'with the new title' : 'the shorter comic'} · no images`;
  const version = `version ${plan.comic.version}`;
  note.textContent = plan.reasons.length
    ? `Changed since ${version}: ${plan.reasons.join(', ')}. Every page needs redrawing. ${version.replace('v', 'V')} stays in your Library.`
    : plan.dirty
      ? `This makes a new version. Unchanged pages and the title page are reused, and ${version} stays in your Library.`
      : `Nothing has changed since ${version}.`;
}

// Keeps what is typed in an open form when the list is drawn again.
function typedValues() {
  return [...document.querySelectorAll('#scenePreviewList [data-panel]')].map((row) =>
    Object.fromEntries([...row.querySelectorAll('[data-field]')].map((el) => [el.dataset.field, el.value])));
}
```

### Safety guards added to prompts
From `src/features/safety.js`.

```js
export const IMAGE_SAFETY_GUARD = 'STRICT SAFETY RULES: Completely NO blood, NO gore, NO wounds, NO viscera, NO nudity, NO sexual or explicit content, and NO offensive symbols. Keep all characters fully clothed in age-appropriate anime/manga attire.';
export const TEXT_SAFETY_GUARD = 'STRICT SAFETY RULES: Family-friendly/teen-safe manga only. Remove all profanity, slurs, adult/explicit language, and any sexual or romantic-explicit scenes across all languages. Keep action non-graphic with zero blood or gore.';
```

### Likeness prompts
From `src/features/likeness.js`.

```js
// Prompts for “Keep realistic features” (written for Nano Banana image models), and for edits.
// The art style is limited to rendering, because words like “anime” alone pull faces towards generic eyes and jawlines.
// A "change" is { hairColor, hairStyle, skin, outfit, custom: [typed requests] }; every key is optional.
// Nothing here may tell the model to keep an attribute that the change replaces.
const typed = (c) => (c.custom || []).filter(Boolean);

const LABELS = { hairColor: 'hair colour', hairStyle: 'hairstyle', skin: 'skin tone', outfit: 'outfit' };

const listChanges = (c) => [
  ...Object.keys(LABELS).filter((key) => c[key]).map((key) => `${LABELS[key]}: ${c[key]}`),
  ...typed(c).map((text) => `"${text}"`),
].join('; ');

/** Words the change the user has just asked for, naming only what they picked or typed. */
export function editInstructions(now) {
  const custom = typed(now);
  const parts = [];
  if (now.hairStyle && now.hairColor) {
    parts.push(`change the hairstyle to ${now.hairStyle} and the hair colour to ${now.hairColor}`);
  } else if (now.hairStyle) {
    parts.push(`change the hairstyle to ${now.hairStyle}; keep the same hair colour`);
  } else if (now.hairColor) {
    const unless = custom.length ? ' (unless the typed request says otherwise)' : '';
    parts.push(`change only the colour of the existing hair to ${now.hairColor}; keep the same cut, length, hairline, parting, thinning areas and bald scalp; do not add any hair${unless}`);
  }
  if (now.skin) parts.push(`change the skin tone to ${now.skin}`);
  if (now.outfit) parts.push(`change the outfit to: ${now.outfit}`);
  return [...parts, ...custom].join('; ');
}

// Likeness rules, leaving out whatever the change replaces.
function lock(c = {}) {
  const custom = typed(c).length > 0;
  const hair = !c.hairStyle && !c.hairColor ? 'Keep the same hairstyle, hairline, parting, length, texture and colour.'
    : !c.hairStyle ? 'Keep the same hairstyle, hairline, parting, length and texture.'
    : !c.hairColor ? 'Keep the same hair colour.'
    : '';
  return [
    'Do NOT stylize, reshape, beautify or idealize the facial features. Keep realistic proportions.',
    'Match the real person exactly: face shape, forehead, jawline, chin and cheekbones; eye size, shape, spacing and eyelids; eyebrows; nose width and length; lip shape and mouth width; ears.',
    `Keep their ${c.skin ? '' : 'skin tone, '}apparent age, wrinkles, moles, scars and other marks, and glasses if worn.`,
    'Keep facial hair exactly as it is (style, length, density, colour and edges). Never add or remove a beard, moustache or stubble.',
    hair,
    c.hairStyle ? '' : `Never add hair where scalp shows: keep thinning areas and bald patches as they are${custom ? ', unless a requested change explicitly asks for more hair' : ''}.`,
    'Keep the same body shape, build, weight, shoulder width and height proportions. Do not slim, enlarge or add muscle.',
    'No enlarged anime eyes, no pointed chin, no tiny nose.',
  ].filter(Boolean).join(' ');
}

// Typed requests can name anything, so they outrank the rules.
const scope = (c) => (typed(c).length ? 'The following rules apply only to what the requested changes do not explicitly alter. ' : '');

const renderStyle = (style) =>
  `Art style (${style}) applies ONLY to linework, shading, colour and background, never to anatomy or facial features.`;

export const realisticPhotoPrompt = (style, guard) =>
  `The attached photo shows a real person. Redraw this exact person as an illustrated comic character: front-facing, head to waist (full body only if the photo shows it), plain light grey background. They must be instantly recognisable to someone who knows them. ${lock()} Where something is not visible in the photo, keep it consistent with what is. ${renderStyle(style)} ${guard}`;

/** `now` is the change being made; `prior` holds earlier changes, which the photo must not undo. */
export function realisticEditPrompt(style, now, guard, prior = {}) {
  const earlier = { ...prior };
  for (const key of Object.keys(LABELS)) if (now[key]) delete earlier[key];
  const kept = listChanges(earlier);
  // Rules cover what is being changed now and what was changed before.
  const all = { ...earlier, ...now, custom: [...typed(earlier), ...typed(now)] };
  return `Edit the first image (the character). The second image, if present, is the real photo and is the authority on likeness for everything that has not been changed. Change ONLY this: "${editInstructions(now)}". Everything not named in that change stays identical to the first image, including pose, framing and background.${kept ? ` Earlier changes already in the first image override the photo; keep them unless the change above replaces them: ${kept}.` : ''} ${scope(all)}${lock(all)} ${renderStyle(style)} ${guard}`;
}

export function styledEditPrompt(style, now, guard) {
  const keep = [
    !now.hairStyle && 'hairstyle, hair length and hairline',
    !now.hairColor && 'hair colour',
    !now.skin && 'skin tone',
    !now.outfit && 'outfit',
  ].filter(Boolean).join(', ');
  const scalp = now.hairStyle ? '' : ` Never add hair where scalp shows${typed(now).length ? ' unless the change explicitly asks for more hair' : ''}.`;
  return `IDENTITY-LOCKED EDIT: Keep the exact same face, pose, framing, background, and art style (${style}). Change ONLY this: "${editInstructions(now)}". Everything not named in that change stays identical${keep ? `, including ${keep}` : ''}.${scalp} ${guard}`;
}

/** `changes` is what the user changed after the photo (state.hero.changes); it outranks the photo. */
export function realisticPageRule(style, changes) {
  const c = changes || {};
  const list = listChanges(c);
  const override = list
    ? ` The user changed these after the photo was taken: ${list}. These changes override the real photo: follow the character sheet for them in every panel.`
    : '';
  return `CRITICAL LIKENESS: the hero is a real person. The character sheet shows their design and outfit; the real photo is the authority on their face, hair, beard and build${list ? ', except for the changes listed below' : ''}. Keep them identical in every panel, angle and expression.${override} ${scope(c)}${lock(c)} ${renderStyle(style)}`;
}

// ---- Supporting characters: the same promise as for the hero, but the subject may be a person or an animal.

const quoted = (changes) => (changes || []).filter(Boolean).map((text) => `"${text}"`).join('; ');

// Typed changes can name anything, so they outrank the rules.
function castLock(changes) {
  const scope = quoted(changes) ? 'The following rules apply only to what the requested changes do not explicitly alter; face shape and facial features stay the same unless a change names them. ' : '';
  return `${scope}Do NOT stylize, reshape, beautify or idealize any feature. Keep realistic proportions. Match the subject in the picture exactly. For a person: face shape, forehead, jawline, chin and cheekbones; eye size, shape, spacing and eyelids; eyebrows; nose; lips and mouth; ears; skin tone, apparent age, wrinkles, moles, scars and glasses; hairstyle, hairline, thinning areas, hair colour and facial hair; body shape, build, weight and height proportions. For an animal: the same species and breed, head shape, muzzle, eyes and eye colour, ears, coat length, colours and markings, body shape, size and tail; never make it human, and give it no clothes it is not wearing. A colour change recolours the existing hair or fur only: same length, cut and hairline, and no added hair. No enlarged anime eyes, no pointed chin, no tiny nose. Add nothing that is not there.`;
}

/** Said once when anyone real is on a page, so that nobody is drawn more cartoon-like than the rest. */
export const sameRealismRule =
  'Draw every real person and animal at the same level of realism as one another, in every panel and at every size: none may look more cartoon-like than another, whatever their age or role.';

/** A pet's picked changes: fur instead of hair. `now` is shaped like the hero's changes. */
export function petInstructions(now) {
  const parts = [];
  if (now.hairColor) parts.push(`change only the fur colour to ${now.hairColor}; keep the same coat length, pattern, markings and shape`);
  if (now.outfit) parts.push(`dress them in: ${now.outfit}`);
  return [...parts, ...typed(now)].join('; ');
}

/** A first drawing (or a redraw) from the user's picture, keeping any changes already asked for. */
export const castPhotoPrompt = (name, style, changes, guard) => {
  const asked = quoted(changes);
  return `Character reference portrait for a comic. The attached picture shows ${name}, who may be a person or an animal. Redraw exactly this subject as an illustrated comic character, instantly recognisable to someone who knows them: facing the viewer, on a plain light grey background with no scenery. Show as much of the body as the picture shows (the whole body only if the picture shows it), and draw only this ONE subject. Leave out food and anything they are holding, and show the whole face with nothing in front of it.${asked ? ` Apply these changes the user asked for, and no others: ${asked}.` : ''} ${castLock(changes)} Where something is not visible in the picture, keep it consistent with what is. ${renderStyle(style)} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks or speech bubbles. ${guard}`;
};

/** `now` is the change being asked for; `prior` holds earlier ones. With `locked`, the user's picture is sent second. */
export function castEditPrompt(name, style, now, prior, locked, guard) {
  const kept = quoted(prior);
  return `Edit the first image, the comic character ${name}.${locked ? ' The second image is the real picture and is the authority on likeness for everything that has not been changed.' : ''} Change ONLY this: "${now}". Everything not named in that change stays identical to the first image, including face, body, pose, framing, background and art style.${kept ? ` Earlier changes already in the first image stay unless this one replaces them: ${kept}.` : ''} ${locked ? `${castLock([...(prior || []), now])} ` : ''}${renderStyle(style)} ${guard}`;
}

/** What a comic page is told about a character whose real picture is attached. */
export function castPageRule(name, style, changes) {
  const asked = quoted(changes);
  return `CRITICAL LIKENESS: ${name} is real. The image labelled "Real picture of ${name}" is the authority on their face, hair or fur, markings and build${asked ? `, except for these changes the user made, which override the picture (follow the reference portrait for them): ${asked}` : ''}. Keep them identical in every panel, angle and expression. ${castLock(changes)} ${renderStyle(style)}`;
}
```

### Hero and edit requests
From `src/features/generate.js`.

```js
function mergeChanges(before = {}, now) {
  const custom = [...(before.custom || []), ...(now.custom || [])];
  return { ...before, ...now, ...(custom.length ? { custom } : {}) };
}

export async function generateHero(mode) {
  const isPhoto = mode === 'photo';
  const isEdit = mode === 'edit';
  const btn = isPhoto ? document.getElementById('convertPhotoBtn')
    : isEdit ? document.getElementById('applyEditBtn')
    : document.getElementById('genHeroBtn');
  const label = [...btn.childNodes];
  btn.textContent = isPhoto ? 'Converting...' : isEdit ? 'Applying...' : 'Generating...';
  btn.disabled = true;
  showLoaderOverlay(isPhoto ? 'Converting Photo to Hero' : isEdit ? 'Customizing Hero' : 'Generating Your Hero');
  try {
    const nameCheck = sanitizeHeroName(document.getElementById('heroName').value);
    const name = nameCheck.name;
    document.getElementById('heroName').value = name;
    if (nameCheck.flagged) showSafetyBanner(nameCheck.reason);

    const descSan = cleanPromptForSafety(document.getElementById('heroDesc').value || '', 'Character description');
    const desc = descSan.cleaned;
    // Only what was picked or typed for this edit; the summary the picks put in the box is not typed text.
    let typedText = isEdit ? (document.getElementById('heroEditPrompt')?.value || '').trim() : '';
    const presetSummary = buildPresetPromptSummary();
    if (presetSummary) typedText = typedText.replace(presetSummary, '').replace(/^[;,\s]+|[;,\s]+$/g, '');
    if (typedText) typedText = cleanPromptForSafety(typedText, 'Attribute edit').cleaned;
    const now = isEdit ? { ...pickedChanges(), ...(typedText ? { custom: [typedText] } : {}) } : {};
    const editText = editInstructions(now);
    if (isEdit && !editText) throw new Error('Select a preset (hair, skin, outfit) or type a custom tweak first.');

    const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
    const parts = [];
    let promptText = '';
    // The choice is made at photo conversion and stays with the hero for later edits and pages.
    const realistic = isPhoto ? state.keepRealistic : Boolean(isEdit && state.hero?.keepRealistic);
    if (isPhoto && state.hero?.originalImage) {
      parts.push({ inlineData: parseDataUrl(state.hero.originalImage) });
      promptText = realistic ? realisticPhotoPrompt(style.prompt, IMAGE_SAFETY_GUARD) : `STRICT LIKENESS CONVERSION: Transform the EXACT person in the attached reference photo into an anime/manga character sheet (front-facing upper body, clean neutral light-gray background). Preserve exact facial structure, jawline, nose, lips, eyes, skin tone, hair silhouette/color, and distinctive traits. Art style: ${style.prompt}. ${IMAGE_SAFETY_GUARD}`;
    } else if (isEdit && state.hero?.image) {
      parts.push({ inlineData: parseDataUrl(state.hero.image) });
      if (realistic && state.hero.originalImage) parts.push({ inlineData: parseDataUrl(state.hero.originalImage) });
      promptText = realistic ? realisticEditPrompt(style.prompt, now, IMAGE_SAFETY_GUARD, state.hero.changes) : styledEditPrompt(style.prompt, now, IMAGE_SAFETY_GUARD);
    } else {
      promptText = `Anime/manga character reference sheet (front view upper body, plain light gray background). Description: ${desc}. Style: ${style.prompt}. ${IMAGE_SAFETY_GUARD}`;
    }
    parts.push({ text: promptText });
    const data = await callGemini(state.imageModel, {
      contents: [{ parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
    }, isPhoto ? 'Photo-to-Anime' : isEdit ? 'Hero Edit' : 'Hero Text');
    const imgPart = (data?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
    if (!imgPart) throw new Error('No image returned by model.');
    // A new conversion or text hero starts with no changes; an edit adds to what is already there.
    const changes = isEdit ? mergeChanges(state.hero?.changes, now) : null;
    // The drawn placeholder shown while picking presets is not part of the version to restore.
    if (state.hero?.image) {
      const { originalImage, ...drawing } = state.hero;
      state.heroHistory = [...state.heroHistory, { ...drawing, isSvgPreview: false }].slice(-MAX_UNDO);
    }
    state.hero = {
      name,
      description: isEdit ? `${desc}; edited: ${editText}` : desc,
      image: `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`,
      originalImage: state.hero?.originalImage || null,
      keepRealistic: realistic,
      ...(changes ? { changes } : {}),
      sourceLabel: isPhoto ? 'Photo Match' : isEdit ? 'Customized' : 'Generated'
    };
    state.hero.image = await compressDataUrl(state.hero.image, 1024, 0.8);
    await persistHero();
    resetHeroPicks();
    renderHero();
    if (isPhoto || !isEdit) setHeroStep(2);
    return true;
  } catch (e) {
    addLog('error', 'Hero', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
    return false;
  } finally {
    hideLoaderOverlay();
    btn.replaceChildren(...label);
    btn.disabled = false;
  }
}
```

### Storyline requests
From `src/features/storyDraft.js`.

```js
// Step 1 writes the storyline (title, synopsis, characters). Step 2, once confirmed, writes the scenes.

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const ROLE_LABELS = { villain: 'Villain', ally: 'Ally', other: 'Other' };

// A character may arrive as {name, role, description} or as a bare name.
const character = (value) => (typeof value === 'string'
  ? { name: value.trim(), role: 'other', description: '' }
  : { name: text(value?.name), role: roleOf(value?.role), description: text(value?.description) });

// ---- Step 2's cards. Nothing is typed on them: a character is edited on their own screen.

const BADGE = 'shrink-0 text-[10px] px-1.5 py-0.5 rounded border';

// Where a character's look comes from, in one line.
function lookLine(member) {
  const changed = (member.changes || []).map((text) => ` · ${text}`).join('');
  if (member.photo) return `${isLocked(member) ? 'Real likeness from picture' : 'From picture'}${changed}`;
  const description = (member.description || '').trim();
  if (!description) return `No description yet${changed}`;
  const source = member.fromStory?.description === member.description ? 'From the story' : 'Your description';
  return `${source}: ${description}${changed}`;
}

function heroLine() {
  const hero = state.hero;
  const changed = Object.values(hero?.changes || {}).flat().filter((v) => typeof v === 'string' && v).map((text) => ` · ${text}`).join('');
  if (hero?.originalImage) return `${hero.keepRealistic ? 'Real likeness from picture' : 'From picture'}${changed}`;
  return `Your description: ${storyCharacters().hero.description}${changed}`;
}

// A portrait, else a picture, else an initial. Returns the box; the picture is set afterwards.
const face = (name, src) => (src
  ? '<img alt="" class="w-full h-full object-cover" />'
  : escapeHtml([...String(name || '').trim()][0]?.toUpperCase() || '?'));

const card = (member) => `
  <div data-character data-cast-id="${escapeHtml(member.id)}" class="rounded-xl border border-white/10 bg-black/20 overflow-hidden">
    <button type="button" data-edit-member class="w-full min-h-[64px] flex items-center gap-3 p-2 text-left hover:bg-white/5">
      <span data-face aria-hidden="true" class="w-14 h-14 shrink-0 rounded-xl border border-white/10 overflow-hidden bg-black/40 flex items-center justify-center text-lg font-semibold text-zinc-500">${face(member.name, member.portrait || member.photo)}</span>
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-center gap-1.5">
          <span data-name class="min-w-0 break-words text-sm font-semibold text-white">${escapeHtml(member.name || 'Unnamed character')}</span>
          <span data-role class="${BADGE} border-[#7C5CFC]/30 bg-[#7C5CFC]/15 text-[#d8b4fe]">${ROLE_LABELS[roleOf(member.role)]}</span>
          ${isNewFromStory(member) ? `<span data-new class="${BADGE} border-amber-400/40 bg-amber-400/20 text-amber-200 font-semibold">New</span>` : ''}
        </span>
        <span data-look class="mt-0.5 line-clamp-3 break-words text-[11px] text-zinc-400">${escapeHtml(lookLine(member))}</span>
      </span>
      <span aria-hidden="true" class="pr-1 text-zinc-500">›</span>
    </button>
    <button type="button" data-remove-member class="w-full min-h-[44px] border-t border-white/5 text-[11px] text-rose-300 hover:bg-rose-500/10">Remove from story</button>
  </div>`;

// “+ Add from Cast” is open.
let picking = false;

function picker(rows) {
  const inStory = new Set(rows.map((r) => r.id));
  const others = state.cast.filter((m) => m.name.trim() && !inStory.has(m.id));
  if (!others.length) return '<p class="text-[11px] text-zinc-500">Everyone in your Cast is in this story.</p>';
  return `<div role="group" aria-label="Add from Cast" class="flex flex-wrap gap-1.5">${others.map((m) => `
    <button type="button" data-add-member="${escapeHtml(m.id)}" class="min-h-[44px] max-w-full break-words rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 text-xs text-white">${escapeHtml(m.name.trim())}</button>`).join('')}
  </div>`;
}

// Draws into `box` only when something it shows has changed, so that a tap is not lost to a redraw.
function fill(box, html, pictures) {
  const shown = JSON.stringify([html, pictures.map((p) => p && `${p.length}:${p.slice(-64)}`)]);
  if (box.dataset.shown === shown && box.childNodes.length) return;
  box.dataset.shown = shown;
  box.innerHTML = html;
  // Set afterwards, so that whole pictures are not written into the markup.
  const sources = pictures.filter(Boolean);
  box.querySelectorAll('img').forEach((img, i) => { img.src = sources[i]; });
}

/** Draws the hero's card and one for each supporting character, as the draft and cast are now. */
export function renderStoryCards() {
  const list = document.getElementById('draftCharacterList');
  if (!list) return;
  const draft = state.draftScript;
  const heroName = document.getElementById('draftHeroName');
  const heroDesc = document.getElementById('draftHeroDesc');
  const heroFace = document.getElementById('draftHeroFace');
  const options = document.getElementById('castPicker');
  if (!draft) {
    picking = false;
    for (const el of [list, heroName, heroDesc, heroFace, options]) el?.replaceChildren();
    return;
  }
  const name = storyCharacters().hero.name;
  if (heroName) heroName.textContent = name;
  if (heroDesc) heroDesc.textContent = heroLine();
  if (heroFace) fill(heroFace, face(name, state.hero?.image), [state.hero?.image || null]);
  const members = draft.characters.supporting.map((row) => memberById(row.id)).filter(Boolean);
  fill(list, members.map(card).join(''), members.map((m) => m.portrait || m.photo || null));
  if (options) fill(options, picking ? picker(draft.characters.supporting) : '', []);
  document.getElementById('addFromCastBtn')?.setAttribute('aria-expanded', String(picking));
}

/** Brings the cards up to date after the draft's characters or the cast were changed elsewhere. */
export function renderCharacters() {
  syncDraftFromInputs();
  renderStoryCards();
}

/** Takes the character out of the story. They stay in the Cast, and a new draft leaves them out. */
export function removeFromStory(id) {
  const draft = state.draftScript;
  if (!draft) return;
  draft.characters.supporting = draft.characters.supporting.filter((r) => r.id !== id);
  draft.removed = [...new Set([...(draft.removed || []), id])];
  updateComicGate();
}

export function addFromCast(id) {
  const draft = state.draftScript;
  const member = memberById(id);
  if (!draft || !member || draft.characters.supporting.some((r) => r.id === id)) return;
  const name = member.name.trim();
  draft.characters.supporting.push({ id, name, written: name, role: roleOf(member.role), description: member.description || '' });
  draft.removed = (draft.removed || []).filter((other) => other !== id);
  picking = false;
  updateComicGate();
}

/** A tap anywhere among the step 2 characters. */
export function onStoryCharactersClick(event) {
  const button = event.target.closest('button');
  if (!button || !state.draftScript) return;
  const id = button.closest('[data-cast-id]')?.dataset.castId;
  if (button.matches('[data-edit-hero]')) editHero();
  else if (button.matches('[data-edit-member]')) editCharacter(id);
  else if (button.matches('[data-remove-member]')) removeFromStory(id);
  else if (button.matches('[data-add-member]')) addFromCast(button.dataset.addMember);
  else if (button.id === 'addFromCastBtn') { picking = !picking; renderStoryCards(); }
  else if (button.id === 'newStoryCharacterBtn') {
    picking = false;
    expectNewCharacter();
    newCharacter();
  }
}

const key = (name) => name.trim().toLowerCase();

// What the storyline request says about the characters the project already has.
function castBrief(members) {
  if (!members.length) return '';
  const given = members.map((c) => ({
    name: cleanPromptForSafety(c.name, 'Character name').cleaned,
    role: roleOf(c.role),
    // A picture decides their look, so what is written about them stays here.
    description: looksFromPicture(c) ? '' : cleanPromptForSafety(c.description || '', 'Character description').cleaned,
    ...(c.photo ? { hasPicture: true } : {}),
  }));
  return `\nThe project already has these supporting characters. Use these characters, with these exact names and roles: put every one of them in "supporting" with the description given, and add others only if the story needs them. Where "hasPicture" is true and the description is empty, their look comes from a picture, so leave it empty.
Project characters: ${JSON.stringify(given)}`;
}

// The writer must not put into words a look that a picture decides: the words would contradict it in the drawing.
function looksRule(members) {
  const names = members.filter((m) => m && (m.photo || (m.portrait && !m.description)))
    .map((m) => cleanPromptForSafety(m.name, 'Character name').cleaned);
  const others = names.length ? `, or of these characters, whose look comes from a picture: ${names.join(', ')}` : '';
  return `In the synopsis and in panel actions, do not describe the appearance (hair, face, build, clothes, colours) of the hero${others}.`;
}

// The model's characters with the project's cast in them. Whoever is in the cast keeps the cast's name, role,
// description and picture; the rest join it, marked as new.
function withCast(supporting, members, disposable) {
  const waiting = [...members];
  const take = (name) => {
    const at = waiting.findIndex((m) => key(m.name) === key(name) || key(cleanPromptForSafety(m.name, 'Character name').cleaned) === key(name));
    return at < 0 ? null : waiting.splice(at, 1)[0];
  };
  const unused = new Set(disposable);
  const rows = [];
  const add = (m) => {
    if (rows.some((r) => r.id === m.id)) return;
    const name = m.name.trim();
    rows.push({ id: m.id, name, written: name, role: roleOf(m.role), description: m.description || '' });
  };
  for (const c of supporting) {
    const member = take(c.name) || castMember(c.name);
    if (!member) {
      add(addStoryMember({ name: c.name, role: c.role, description: c.description }));
    } else if (unused.delete(member.id)) {
      // Made up by an earlier draft and never touched: this draft describes them afresh.
      const fresh = { name: member.name, role: c.role, description: c.description };
      updateMember(member.id, { ...fresh, fromStory: fresh });
      add(memberById(member.id));
    } else {
      add(member);
    }
  }
  waiting.forEach(add);
  // The others an earlier draft made up, and nobody has touched, were that draft's alone.
  for (const id of unused) removeMember(id);
  return rows;
}

// What both requests say about the comic being made.
function brief() {
  const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
  const genre = GENRES.find(g => g.id === state.genreId) || GENRES[0];
  return `Style: ${style.prompt}. Genre: ${genre.directive}. Flow: ${state.isRTL ? 'Right-to-Left' : 'Left-to-Right'}. ${TEXT_SAFETY_GUARD}`;
}

async function askForJson(prompt, label) {
  const res = await callGemini(state.textModel, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json' }
  }, label);
  return JSON.parse(res?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
}

// Runs one request with its button busy and the loader up.
async function busy(buttonId, busyText, loaderTitle, task) {
  const btn = document.getElementById(buttonId);
  const origText = btn.textContent;
  btn.textContent = busyText; btn.disabled = true;
  showLoaderOverlay(loaderTitle);
  try {
    await task();
  } catch (e) {
    addLog('error', 'Storyline', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
  } finally {
    hideLoaderOverlay();
    btn.textContent = origText; btn.disabled = false;
    updateComicGate();
  }
}

export async function draftStoryline() {
  const prompt = document.getElementById('storyPrompt').value.trim();
  if (!prompt) { addLog('warn', 'Story', 'Write a short plot first.'); return; }
  await busy('draftStoryBtn', 'Drafting storyline...', 'Drafting Storyline', async () => {
    const nameCheck = sanitizeHeroName(state.hero?.name || 'Hero');
    if (nameCheck.flagged) showSafetyBanner(nameCheck.reason);
    const safePrompt = cleanPromptForSafety(prompt, 'Story plot').cleaned;
    // Anything still being typed on the storyline screen reaches the cast first.
    syncDraftFromInputs();
    const removed = state.draftScript?.removed || [];
    const others = state.cast.filter((c) => c.name.trim() && key(c.name) !== key(nameCheck.name) && !removed.includes(c.id));
    const members = others.filter((c) => !isNewFromStory(c));
    const disposable = others.filter(isNewFromStory).map((c) => c.id);

    const sys = `Output STRICT JSON only. Plan the storyline of a ${state.pageCount}-page manga starring ${nameCheck.name} (${state.hero?.description || 'Anime hero'}). ${brief()}
Give only the title, synopsis and characters. Do not write pages, panels or scenes yet.
Required JSON schema:
{
  "title": "Short Catchy Title",
  "synopsis": "2-3 sentence summary of the storyline",
  "characters": {"hero": {"name": "${nameCheck.name}", "description": "Short description"}, "supporting": [{"name": "...", "role": "villain | ally | other", "description": "Their look: hair, face, build, clothing, colours"}]}
}
Give each supporting character one role, and a short, concrete description of how they look, so that an artist can draw them the same way every time.
${looksRule(members)}${castBrief(members)}`;
    const parsed = await askForJson(`${sys}\n\nStory idea: ${safePrompt}`, 'Draft Storyline');
    const title = text(parsed.title) || 'Untitled Manga';
    const synopsis = text(parsed.synopsis) || safePrompt;
    const supporting = withCast([parsed.characters?.supporting || []].flat().map(character)
      .filter((c) => c.name && c.name.toLowerCase() !== nameCheck.name.toLowerCase()), members, disposable);
    document.getElementById('draftTitleInput').value = title;
    document.getElementById('draftSynopsisInput').value = synopsis;
    const kept = removed.filter((id) => !supporting.some((r) => r.id === id));
    state.draftScript = { title, synopsis, characters: { hero: character(parsed.characters?.hero), supporting }, pages: [], scenesKey: null, removed: kept };
    picking = false;
    document.getElementById('scenePreviewList').innerHTML = '';
    setStoryStep(2);
  });
}

export async function createScenes() {
  const draft = state.draftScript;
  if (!draft) return;
  // Nothing has changed since the scenes were written, so there is nothing to ask for.
  if (hasStoryDraft()) { setStoryStep(3); return; }
  syncDraftFromInputs();
  if (!draft.title || !draft.synopsis) {
    addLog('warn', 'Story', 'Give your comic a title and a storyline summary first.');
    document.getElementById(draft.title ? 'draftSynopsisInput' : 'draftTitleInput').focus();
    return;
  }
  if (draft.pages?.length) {
    const ok = await confirmAction('Recreate scenes', 'New scenes will replace the ones you have. Any edits you made to the pages will be lost.', 'Recreate scenes');
    if (!ok || state.draftScript !== draft) return;
  }
  await busy('createScenesBtn', 'Creating scenes...', 'Writing Scenes', async () => {
    const key = sceneKey();
    const clean = (value, label) => cleanPromptForSafety(value, label).cleaned;
    const { hero, supporting } = storyCharacters();
    const members = supporting.map((c) => memberById(c.id) || castMember(c.name));
    const cast = {
      hero: { name: hero.name, description: clean(hero.description, 'Hero description') },
      supporting: supporting.map((c, i) => ({
        name: clean(c.name, 'Character name'),
        role: roleOf(c.role),
        ...(looksFromPicture(members[i]) ? {} : { description: clean(c.description, 'Character description') }),
      }))
    };
    const sys = `Output STRICT JSON only. Create a ${state.pageCount}-page manga script starring ${cast.hero.name}. ${brief()}
The title, synopsis and characters below are confirmed. Use exactly these character names, never rename them, and add no other named characters.
In each panel's action, call every character who appears by name.
In each panel's "characters", list the exact names of the supporting characters visible in it, including any the text calls something else, such as "the dog" or "she". Leave out the hero. Use [] when none is visible.
${looksRule(members)}
Required JSON schema:
{
  "pages": [
{"page_number": 1, "layout": "...", "panels": [{"panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "...", "characters": ["..."]}]}
  ]
}`;
    const story = { title: clean(draft.title, 'Comic title'), synopsis: clean(draft.synopsis, 'Storyline'), characters: cast };
    const parsed = await askForJson(`${sys}\n\nConfirmed storyline: ${JSON.stringify(story)}`, 'Create Scenes');
    const pages = Array.isArray(parsed.pages) ? parsed.pages.filter((p) => p?.panels?.length) : [];
    if (!pages.length) throw new Error('No scenes came back. Try again.');
    // The story may have been reset while waiting.
    if (state.draftScript !== draft) return;
    draft.pages = pages;
    draft.scenesKey = key;
    setStoryStep(3);
  });
}
```

### Page rendering request
From `src/features/comic.js`.

```js
// The shapes of request to try, best first. The last one is the plain request, with no page settings.
export function pageConfigs(print) {
  const plain = { responseModalities: ['TEXT', 'IMAGE'] };
  const shaped = (extra) => ({ ...plain, imageConfig: { aspectRatio: PAGE_ASPECT, ...extra } });
  return [...(print ? [shaped({ imageSize: '2K' })] : []), shaped(), plain];
}

// Steps down to a simpler request when Google calls this one invalid (HTTP 400), and drops
// the refused ones from `configs` so later pages start with what worked.
export async function requestPage(parts, configs, label) {
  for (let i = 0; ; i++) {
    let badKey = false;
    const onKey = () => { badKey = true; };
    window.addEventListener(KEY_EVENT, onKey);
    try {
      const res = await callGemini(state.imageModel, { contents: [{ parts }], generationConfig: configs[i] }, label);
      configs.splice(0, i);
      return res;
    } catch (e) {
      // A rejected key is also a 400; a simpler request would not help it.
      if (e.message !== 'HTTP 400' || badKey || i === configs.length - 1) throw e;
      addLog('warn', 'Comic', `${label}: the request was refused, trying again with fewer page settings.`);
    } finally {
      window.removeEventListener(KEY_EVENT, onKey);
    }
  }
}

// The pictures of the hero that every drawing of them is sent with.
export function heroReferences() {
  const parts = [];
  const addRef = (label, url) => parts.push({ text: label }, { inlineData: parseDataUrl(url) });
  if (state.hero?.image) addRef('Character sheet of the hero:', state.hero.image);
  if (state.hero?.keepRealistic && state.hero.originalImage) addRef('Real photo of the hero (likeness only, ignore its background):', state.hero.originalImage);
  return parts;
}

let drawing = false;

export const renderComicPages = () => makeComic(null);

/** A new version that draws only what changed, and takes the other pictures from the latest one. */
export async function renderChangedPages() {
  const plan = redrawPlan();
  if (plan && !plan.reasons.length && plan.dirty) await makeComic(plan);
}

// With no plan, everything is drawn.
async function makeComic(plan) {
  const storyReady = ensureDraftPages() && hasStoryDraft();
  if (!hasHeroBase() || !storyReady) {
    addLog('warn', 'Comic', 'Complete both Character and Story flows before generating the comic.');
    updateComicGate();
    return;
  }
  if (drawing) return;
  drawing = true;
  const btn = document.getElementById(plan ? 'redrawBtn' : 'genComicBtn');
  const origText = btn.textContent;
  btn.disabled = true;
  try {
    const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === state.genreId) || GENRES[0];
    const script = state.draftScript;
    const pages = [];
    const pageLayouts = [];
    // What each page drawn now was sent, kept on its draft page once every page has come back.
    const sentFor = new Map();
    const layoutIds = [];
    const usedLayouts = new Set();
    const keptArchs = plan && keptLayouts(plan);
    let prevImg = null;
    const print = isPrintQuality();
    const configs = pageConfigs(print);
    const totalPages = (script.pages || []).length;
    const redraw = plan ? plan.redraw : script.pages.map((_, i) => i);
    const heroName = state.hero?.name || '';
    const cast = castList(roster());
    // A portrait already saved in the project is reused: it is only paid for once.
    const portraits = new Map();
    for (const { name } of cast) {
      const url = savedPortrait(name);
      if (url) portraits.set(name, url);
    }
    const needed = new Set(redraw.flatMap((i) => charactersOnPage(script.pages[i], cast, heroName)));
    const toDraw = portraitCast(script.pages || [], cast, heroName).filter((c) => needed.has(c) && !portraits.has(c.name));
    // One step for each request: each portrait, each page drawn, and the title page of a whole comic.
    const steps = toDraw.length + redraw.length + (plan ? 0 : 1);
    let done = 0;
    if (steps) {
      showLoaderOverlay(plan ? 'Redrawing Manga Pages' : 'Drawing Manga Pages');
      setLoaderProgress();
    }
    for (const character of toDraw) {
      btn.textContent = `Drawing ${character.name}...`;
      setLoaderProgress(done++, steps, `Drawing ${character.name}`);
      const portrait = await createPortrait(character, state.styleId);
      if (portrait) {
        portraits.set(character.name, portrait);
        keepPortrait(character, portrait);
      }
    }
    // Taken now that the portraits exist.
    const keys = drawnKeys();
    for (let idx = 0; idx < totalPages; idx++) {
      const p = script.pages[idx];
      const arch = keptArchs?.[idx] || p.dynamicLayout || pickDynamicPageLayout(p, idx, totalPages, state.genreId, usedLayouts);
      usedLayouts.add(arch.id);
      layoutIds.push(arch.id);
      pageLayouts.push(arch.label);
      if (!redraw.includes(idx)) {
        pages.push(plan.story.pages[idx]);
        prevImg = print ? await compressDataUrl(pages[idx], STANDARD_SIDE, 0.78) : pages[idx];
        continue;
      }
      btn.textContent = `Drawing page ${p.page_number}/${totalPages} (${arch.label})...`;
      setLoaderProgress(done++, steps, plan ? `Redrawing page ${idx + 1} (${redraw.indexOf(idx) + 1} of ${redraw.length})` : `Page ${idx + 1} of ${totalPages}`);
      const parts = heroReferences();
      // Short names of the pictures that go with this request.
      const sent = [];
      if (state.hero?.image) sent.push('Hero drawing');
      if (state.hero?.keepRealistic && state.hero.originalImage) sent.push('Hero photo');
      const present = charactersOnPage(p, cast, heroName);
      let anyLocked = false;
      for (const { id, name } of present) {
        const before = sent.length;
        if (portraits.has(name)) {
          parts.push({ text: portraitLabel({ name }) }, { inlineData: parseDataUrl(portraits.get(name)) });
          sent.push(`${name}: portrait`);
        }
        // The same member that castRule writes the likeness rules for.
        const member = memberById(id) || castMember(name);
        if (isLocked(member)) {
          anyLocked = true;
          parts.push({ text: `Real picture of ${name} (likeness only, ignore its background):` }, { inlineData: parseDataUrl(member.photo) });
          sent.push(`${name}: photo`);
        }
        if (sent.length === before) sent.push(`${name}: description only`);
      }
      const realistic = Boolean(state.hero?.keepRealistic);
      // Not with a real person or pet on the page: an earlier drawing of them would pull their likeness away.
      if (prevImg && !anyLocked) {
        parts.push({ text: 'Previous page (story continuity only, not a likeness source):' }, { inlineData: parseDataUrl(prevImg) });
        sent.push('Previous page');
      }
      const panelsTxt = (p.panels || []).map(x => `Panel ${x.panel}${x.camera ? ` (${x.camera})` : ''}: ${x.action} ${x.dialogue ? `"${x.dialogue}"` : ''}`).join('\n');
      const safeSyn = cleanPromptForSafety(script.synopsis || '', 'Storyline').cleaned;
      const safePanels = cleanPromptForSafety(panelsTxt, 'Panel script').cleaned;
      parts.push({ text: `Manga Page artwork. Story context: ${safeSyn}. CRITICAL: Keep the hero's exact face, hair, and outfit identical to the attached reference sheet. ${realistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} Style: ${style.prompt}. Genre: ${genre.directive}. DYNAMIC PAGE LAYOUT (MUST DIFFER FROM ADJACENT PAGES): ${arch.label} — ${arch.grid}, gutters: ${arch.gutters}. Do NOT reuse a uniform grid across consecutive pages. The whole image is a single ${PAGE_ASPECT} portrait book page, even if panels inside it are wide. Reading order: ${state.isRTL ? 'Japanese Right-to-Left' : 'Left-to-Right'}. NEVER draw a title, header, footer, page number or the comic's name anywhere. The only text is the dialogue and captions inside the panels, and sound effects. The panels fill the whole page with only a thin border around them, except for a small plain strip (about 6% of the page height) left at the very bottom. ${IMAGE_SAFETY_GUARD}${castRule(present, portraits, style.prompt)} Panels:\n${safePanels}` });
      const imgRes = await requestPage(parts, configs, `Page ${p.page_number}`);
      const imgPart = (imgRes?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
      if (!imgPart) throw new Error(`No image returned for page ${p.page_number}`);
      const rawImgData = `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
      const imgData = await fitToPage(rawImgData, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
      // A print page is too big to send back as the continuity reference.
      prevImg = print ? await compressDataUrl(imgData, STANDARD_SIDE, 0.78) : imgData;
      pages.push(imgData);
      sentFor.set(p, sent);
    }
    for (const [page, sent] of sentFor) page.sent = sent;
```

### Supporting characters: portraits and page wording
From `src/features/castArt.js`.

```js
// Keeps supporting characters looking the same: who is on which page, their reference portraits,
// and what each page request says about them. Portraits are kept in the project's cast.

export const MAX_PORTRAITS = 3;
const ROLE_ORDER = { villain: 0, ally: 1, other: 2 };
const ARTICLES = /^(the|a|an)\s+/i;
const TITLES = /^((mr|mrs|ms|miss|mx|dr|doctor|prof|professor|sir|lady|lord|captain|capt|king|queen|prince|princess|uncle|aunt|auntie|grandma|grandpa|granny|sensei|master|officer|detective|general|sergeant|old|young|little|big)\.?\s+)+/i;

/** The supporting characters as they are written into prompts. */
export const castList = (supporting = []) => supporting.filter((c) => c.name).map((c) => ({
  id: c.id,
  name: cleanPromptForSafety(c.name, 'Character name').cleaned,
  role: roleOf(c.role),
  description: cleanPromptForSafety(c.description || '', 'Character description').cleaned,
}));

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The ways a script may write a name: the whole of it, without "The" or a title, or the first name.
function aliases(name) {
  const full = name.trim();
  const bare = full.replace(ARTICLES, '').replace(TITLES, '');
  // "The Shadow King" is not called "Shadow".
  const first = ARTICLES.test(full) ? '' : bare.split(/\s+/)[0];
  return [...new Set([full, full.replace(ARTICLES, ''), bare, first].filter((a) => a.length > 1))];
}

// Capitals matter, so that a character called Will or Hope is not found in every "will" and "hope".
function spellings(alias) {
  const capitals = alias.replace(/(^|\s)(\p{Ll})/gu, (_, gap, letter) => gap + letter.toUpperCase());
  return [...new Set([alias, capitals, alias.toUpperCase()])].map(escape).join('|');
}

// Japanese and Chinese are written without spaces, so there are no word edges to look for.
const pattern = (alias) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u.test(alias)
  ? new RegExp(spellings(alias), 'gu')
  : new RegExp(`(?<![\\p{L}\\p{N}])(?:${spellings(alias)})(?![\\p{L}\\p{N}])`, 'gu'));

/** The members of the cast whom the page's actions and dialogue name. The hero's name never counts for them. */
export function charactersOnPage(page, cast, heroName = '') {
  // Once the user has ticked who is in the page (page.who, a list of ids), that is the answer.
  if (Array.isArray(page?.who)) return cast.filter((c) => page.who.includes(c.id));
  // The scene writer lists who is in each panel, which catches "the dog" or "she".
  const listed = new Set((page?.panels || []).flatMap((p) => [p.characters || []].flat()).map((n) => String(n).trim().toLowerCase()));
  let text = (page?.panels || []).map((p) => `${p.action || ''} ${p.dialogue || ''}`).join('\n');
  const names = [heroName, ...cast.map((c) => c.name)].map((name) => (name ? aliases(name) : []));
  const uses = new Map();
  for (const own of names) for (const alias of own) uses.set(alias.toLowerCase(), (uses.get(alias.toLowerCase()) || 0) + 1);
  // A short form two people share says nothing about which of them is meant; a whole name always counts.
  const candidates = names.flatMap((own, who) => own
    .filter((alias, i) => i === 0 || uses.get(alias.toLowerCase()) === 1)
    .map((alias) => ({ alias, who })));
  // Longest first, so that "Dark Kai" is not also taken for "Kai".
  candidates.sort((a, b) => b.alias.length - a.alias.length);
  const found = new Set();
  for (const { alias, who } of candidates) {
    text = text.replace(pattern(alias), () => { found.add(who); return '\n'; });
  }
  return cast.filter((c, i) => found.has(i + 1) || listed.has(c.name.trim().toLowerCase()));
}

/** Who gets a portrait: those the scenes name, villains first, then allies, then others. */
export function portraitCast(pages, cast, heroName) {
  const named = new Set(pages.flatMap((page) => charactersOnPage(page, cast, heroName)));
  return cast.filter((c) => named.has(c)).sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]).slice(0, MAX_PORTRAITS);
}

// What the user typed in “Describe changes” earlier, so that drawing them again keeps it.
const askedFor = (changes) => (changes?.length
  ? ` The user then changed: ${changes.map((text) => `"${text}"`).join('; ')}. These changes override the look and the picture.`
  : '');

export const portraitPrompt = (character, style, changes) =>
  `Character reference portrait for a comic. Draw exactly ONE character and nobody else: ${character.name}. Look: ${character.description || 'a design that fits the name'}.${askedFor(changes)} Full body from head to feet, standing, facing the viewer, on a plain light grey background with no scenery. Style: ${style}. ABSOLUTELY NO text, letters, numbers, labels, logos, signatures, watermarks, captions or speech bubbles. ${IMAGE_SAFETY_GUARD}`;

/** For a picture used only as a reference (Keep realistic features off), which is sent with the request. */
export const picturePrompt = (character, style, changes) => {
  return `Character reference portrait for a comic. The attached picture shows ${character.name}, who may be a person or an animal. Use the picture as the reference for who they are, keeping their colouring and distinctive features; you may stylise them freely to suit the art style. An animal or pet stays an animal.${askedFor(changes)} Draw only this ONE character, whole from head to feet, facing the viewer, on a plain light grey background with no scenery. Style: ${style}. ABSOLUTELY NO text, letters, numbers, labels, logos, signatures, watermarks, captions or speech bubbles. ${IMAGE_SAFETY_GUARD}`;
};

const styleOf = (styleId) => (ART_STYLES.find((s) => s.id === styleId) || ART_STYLES[0]).prompt;
const picturePart = (url) => ({ inlineData: parseDataUrl(url) });
// No imageConfig, as for the hero: a fixed shape would have the model reframe, and so redraw, the subject.
const unshaped = () => pageConfigs(false).slice(-1);

// Sends one portrait request and returns the picture as it came.
async function requestPortrait(parts, configs, label) {
  const res = await requestPage(parts, configs, label);
  const image = (res?.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData?.data);
  if (!image) throw new Error('No image returned');
  return `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
}

// A picture that cannot be read comes back unchanged; it must not reach a page request.
async function readable(raw, work) {
  const portrait = await work(raw);
  if (portrait === raw) throw new Error('The picture could not be read');
  return portrait;
}

const keptShape = (raw) => readable(raw, (url) => compressDataUrl(url, STANDARD_SIDE, 0.8));

/** Resolves to an image data URL, or null if it could not be made. Never throws. */
export async function createPortrait(character, styleId) {
  try {
    const style = styleOf(styleId);
    const member = memberById(character.id) || castMember(character.name);
    const label = `Portrait of ${character.name}`;
    // Their own picture decides how they look, so the written description (the story may have invented it) is not sent.
    if (isLocked(member)) {
      const parts = [picturePart(member.photo), { text: castPhotoPrompt(character.name, style, member.changes, IMAGE_SAFETY_GUARD) }];
      return await keptShape(await requestPortrait(parts, unshaped(), label));
    }
    const parts = member?.photo
      ? [picturePart(member.photo), { text: picturePrompt(character, style, member.changes) }]
      : [{ text: portraitPrompt(character, style, member?.changes) }];
    const raw = await requestPortrait(parts, pageConfigs(false), label);
    return await readable(raw, (url) => fitToPage(url, { longSide: STANDARD_SIDE, quality: 0.8 }));
  } catch (e) {
    addLog('warn', 'Comic', `The portrait of ${character.name} could not be made (${e.message}). Their description is used instead.`);
    return null;
  }
}

/** The current portrait with one change made to it, or null if that failed. Never throws. `request` is already cleaned. */
export async function editPortrait(character, styleId, request) {
  try {
    const member = memberById(character.id);
    const locked = isLocked(member);
    const parts = [
      picturePart(member.portrait),
      ...(locked ? [picturePart(member.photo)] : []),
      { text: castEditPrompt(character.name, styleOf(styleId), request, member.changes, locked, IMAGE_SAFETY_GUARD) },
    ];
    return await keptShape(await requestPortrait(parts, unshaped(), `Change to ${character.name}`));
  } catch (e) {
    addLog('warn', 'Comic', `The portrait of ${character.name} could not be changed (${e.message}). It is kept as it was.`);
    return null;
  }
}

export const portraitLabel = (character) =>
  `Reference portrait of ${character.name}, a supporting character who is NOT the hero:`;

/** What a page request says about the supporting characters on it. `drawn` are those whose portrait is attached. */
export function castRule(present, drawn, style) {
  if (!present.length) return '';
  const lines = present.map((c) => {
    const member = memberById(c.id) || castMember(c.name);
    const locked = isLocked(member);
    const who = `- ${c.name} (${c.role === 'other' ? 'supporting character' : c.role}).`;
    const ref = drawn.has(c.name)
      ? ` The attached image labelled "Reference portrait of ${c.name}" is ${c.name}: keep face, hair, build, outfit and colours identical to it.`
      : ' Keep face, hair, build, outfit and colours the same in every panel.';
    // A real picture outranks any written description of them.
    if (locked) return `${who}${ref} ${castPageRule(c.name, style, member.changes)}`;
    const look = c.description && !looksFromPicture(member) ? ` Look: ${c.description.replace(/[.\s]+$/, '')}.` : '';
    const asked = member?.changes?.length ? ` The user then changed: ${member.changes.join('; ')}.` : '';
    return `${who}${look}${asked}${ref}`;
  });
  const real = present.some((c) => isLocked(memberById(c.id) || castMember(c.name)));
  return `\nSUPPORTING CHARACTERS named on this page (none of them is the hero; never give one the hero's face, hair or outfit, or the hero theirs; draw each only where the panels call for them):\n${lines.join('\n')}\n${real ? `${sameRealismRule}\n` : ''}`;
}
```

### Supporting characters: the cast and the storyline
From `src/features/castStore.js`.

```js
// The open project's supporting characters (state.cast), and how they stay in step with the rows of the
// storyline. A row and its cast member share an id, so that a rename does not lose their pictures.

const key = (name) => String(name || '').trim().toLowerCase();

export const castMember = (name) => state.cast.find((c) => key(c.name) === key(name));
export const memberById = (id) => state.cast.find((c) => c.id === id);

export const savedPortrait = (name) => castMember(name)?.portrait || null;

/** True when the character's own picture decides how they look. */
export const isLocked = (c) => Boolean(c?.photo && c.keepLikeness !== false);

/** True when their look comes from an uploaded picture: what is written about them is then kept, but never sent. */
export const looksFromPicture = (c) => Boolean(c?.photo);

export const MAX_UNDO = 5;

/** What a portrait is drawn from. The name is not part of it, nor a description that a real picture outranks. */
const lookOf = (c) => JSON.stringify([
  isLocked(c) ? '' : (c.description || '').trim(),
  c.photo ? `${c.photo.length}:${c.photo.slice(-64)}` : null,
  c.photo ? c.keepLikeness !== false : null,
  state.styleId,
]);

export const isOutdated = (c) => Boolean(c?.portrait && c.portraitLook && c.portraitLook !== lookOf(c));

export function addMember(fields) {
  const member = { id: crypto.randomUUID(), name: '', role: 'other', description: '', photo: null, portrait: null, keepLikeness: true, ...fields };
  if (member.portrait) member.portraitLook = lookOf(member);
  state.cast = [...state.cast, member];
  return member;
}

const remember = (history, before) => [...(history || []), before].slice(-MAX_UNDO);

export function updateMember(id, changes) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    // A portrait with no record of its look was drawn from what is there before this change.
    const next = { ...c, ...(c.portrait && !c.portraitLook ? { portraitLook: lookOf(c) } : {}), ...changes };
    // Typed changes and Undo belong to one picture and one drawing.
    // Earlier drawings can still be gone back to, but without what was asked against another picture.
    if ('photo' in changes && changes.photo !== c.photo) Object.assign(next, { changes: [], history: (c.history || []).map((h) => ({ ...h, changes: [] })) });
    if (changes.portrait) {
      if (c.portrait) next.history = remember(next.history, { portrait: c.portrait, changes: next.changes || [], portraitLook: c.portraitLook || lookOf(c) });
      next.portraitLook = lookOf(next);
    }
    return next;
  });
}

/** Replaces the portrait with an edited one, remembering what was asked and what was there before. */
export function applyPortraitEdit(id, portrait, request) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    const before = { portrait: c.portrait, changes: c.changes || [], portraitLook: c.portraitLook || lookOf(c) };
    return { ...c, portrait, changes: [...before.changes, request], history: remember(c.history, before), portraitLook: before.portraitLook };
  });
}

export function undoPortraitEdit(id) {
  state.cast = state.cast.map((c) => (c.id === id && c.history?.length
    ? { ...c, ...c.history[c.history.length - 1], history: c.history.slice(0, -1) }
    : c));
}

export function removeMember(id) {
  state.cast = state.cast.filter((c) => c.id !== id);
}

/** Saves a portrait that was drawn while making a comic. */
export function keepPortrait({ id, name, role, description }, portrait) {
  const known = memberById(id) || castMember(name);
  if (known) updateMember(known.id, { portrait });
  else addMember({ ...(id ? { id } : {}), name, role, description, portrait });
}

/** Gives every storyline row an id: that of the cast member with its name, if there is one. Changes the rows. */
export function linkRows(rows) {
  const used = new Set(rows.map((row) => row.id).filter(Boolean));
  for (const row of rows) {
    if (row.id) continue;
    const known = castMember(row.name);
    row.id = known && !used.has(known.id) ? known.id : crypto.randomUUID();
    used.add(row.id);
  }
}

/** True for a character the story made up that nobody has edited or drawn since: shown as "New". */
export const isNewFromStory = (c) => Boolean(c?.fromStory && !c.photo && !c.portrait && !c.changes?.length
  && ['name', 'role', 'description'].every((field) => c[field] === c.fromStory[field]));

/** Adds a character the story made up to the cast, as one described in words. */
export function addStoryMember({ name, role, description }) {
  return addMember({ name, role, description, mode: 'text', fromStory: { name, role, description } });
}

/**
 * The storyline's rows brought up to date with the cast, which is the truth about every character. A row of a
 * deleted member goes. A row that never had a member (a project saved earlier) is given one. `row.written`
 * is the name the story's own text uses, which followRenames brings up to date.
 */
export function refreshRows(rows) {
  const named = rows.filter((row) => row.written || String(row.name || '').trim());
  linkRows(named);
  const used = new Set();
  const kept = named.filter((row) => {
    let member = memberById(row.id);
    if (!member) {
      if (row.written) return false;
      const known = castMember(row.name);
      if (known && !named.some((other) => other.id === known.id)) {
        row.id = known.id;
        member = known;
      } else {
        member = addMember({ id: row.id, name: row.name.trim(), role: row.role || 'other', description: row.description || '' });
      }
    }
    if (used.has(member.id)) return false;
    used.add(member.id);
    row.written ||= String(row.name || '').trim() || member.name.trim();
    // A name being retyped on the Cast screen is never cleared.
    if (member.name.trim()) row.name = member.name.trim();
    row.role = member.role || 'other';
    row.description = member.description || '';
    return true;
  });
  // The same list when nothing left it, as others may be holding it.
  return kept.length === rows.length ? rows : kept;
}

const ARTICLE = /^(the|a|an)\s+/i;
const TITLE = /^((mr|mrs|ms|miss|mx|dr|doctor|prof|professor|sir|lady|lord|captain|capt|king|queen|prince|princess|uncle|aunt|auntie|grandma|grandpa|granny|sensei|master|officer|detective|general|sergeant|old|young|little|big)\.?\s+)+/i;
// What a script calls someone for short. "The Shadow King" is not called "Shadow".
const shortName = (name) => (ARTICLE.test(name) ? name : name.replace(TITLE, '').split(/\s+/)[0] || name);
const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wholeWord = (value) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u.test(value)
  ? literal(value)
  : `(?<![\\p{L}\\p{N}])${literal(value)}(?![\\p{L}\\p{N}])`);

/** Puts characters' new names into the title, synopsis and scenes. `others` are names to be left alone. */
export function followRenames(draft, renames, others) {
  const words = new Map();
  const put = (from, to) => {
    words.set(from, to);
    words.set(from.toUpperCase(), to.toUpperCase());
  };
  // Longer names that hold an old one are matched first and left as they are.
  for (const name of [...others, ...renames.map((r) => r.to)].filter(Boolean)) put(name, name);
  const shared = (short) => others.some((name) => shortName(name) === short);
  for (const { from, to } of renames) {
    const short = shortName(from);
    if (short !== from && short.length > 1 && !shared(short) && !words.has(short)) put(short, shortName(to));
  }
  for (const { from, to } of renames) put(from, to);
  const pattern = new RegExp([...words.keys()].sort((a, b) => b.length - a.length).map(wholeWord).join('|'), 'gu');
  const swap = (value) => (typeof value === 'string' ? value.replace(pattern, (found) => words.get(found)) : value);
  draft.title = swap(draft.title);
  draft.synopsis = swap(draft.synopsis);
  for (const page of draft.pages || []) {
    for (const panel of page.panels || []) {
      for (const field of ['action', 'dialogue']) if (field in panel) panel[field] = swap(panel[field]);
      if (panel.characters) panel.characters = [panel.characters].flat().map(swap);
    }
  }
}
```

### Supporting characters: the Cast screen
From `src/features/castStudio.js`.

```js
// What the Cast screen does: lists, edits and draws supporting characters, keeping the storyline in step.

const key = (name) => String(name || '').trim().toLowerCase();
const rows = () => state.draftScript?.characters.supporting;
const rowById = (id) => rows()?.find((r) => r.id === id);

function showRows() {
  if (!rows()) return;
  renderCharacters(rows());
  updateComicGate();
}

const entry = (id) => {
  const member = memberById(id);
  const from = member || rowById(id);
  if (!from) return null;
  return {
    photo: null, portrait: null, keepLikeness: true, changes: [], history: [],
    ...from, inCast: Boolean(member), outdated: isOutdated(member), locked: isLocked(member),
  };
};

export const getCharacter = entry;

/** The project's cast, then the characters that only the storyline has so far. */
export function listCharacters() {
  const storyOnly = (rows() || []).filter((r) => r.name && !memberById(r.id) && !castMember(r.name));
  return [...state.cast, ...storyOnly].map((c) => entry(c.id));
}

/** Brings the storyline's characters up to date with the cast. */
export const readStoryline = () => syncDraftFromInputs();

/**
 * Applies an edit to the cast and to the character's storyline row. A character from the storyline joins
 * the cast once they have a picture; one being added (`create`) joins the storyline once they have a name.
 */
export function saveCharacter(id, changes, { create = false } = {}) {
  syncDraftFromInputs();
  const next = { ...changes };
  for (const field of ['name', 'description']) if (field in next) next[field] = next[field].trim();
  const row = rowById(id);
  if (memberById(id)) {
    updateMember(id, next);
  } else if (next.photo || next.portrait || (create && (next.name || next.description))) {
    addMember({ id, name: row?.name || '', role: row?.role || 'other', description: row?.description || '', ...next });
  }
  const story = Object.fromEntries(['name', 'role', 'description'].filter((f) => f in next).map((f) => [f, next[f]]));
  if (row) Object.assign(row, story);
  else if (create && next.name && rows()) rows().push({ id, name: next.name, role: next.role || 'other', description: next.description || '' });
  else return;
  showRows();
}

/** A newly added character with the name of a storyline character is that character. */
export function joinStoryRow(id) {
  syncDraftFromInputs();
  const member = memberById(id);
  const other = member?.name && rows()?.find((r) => r.id !== id && !memberById(r.id) && key(r.name) === key(member.name));
  if (!other) return;
  const description = member.description || (member.photo || member.portrait ? '' : other.description);
  updateMember(id, { description });
  state.draftScript.characters.supporting = rows().filter((r) => r.id !== id);
  Object.assign(other, { id, name: member.name, role: member.role, description });
  showRows();
}

/** Removes the character from the cast and from the storyline. */
export function deleteCharacter(id) {
  syncDraftFromInputs();
  removeMember(id);
  if (!rowById(id)) return;
  state.draftScript.characters.supporting = rows().filter((r) => r.id !== id);
  showRows();
}

/** A chosen file, resized like the hero's photo. */
export function readPicture(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) { reject(new Error('Choose a picture file.')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The picture could not be read.'));
    reader.onload = async () => {
      const picture = await compressDataUrl(reader.result, 1024, 0.9);
      // compressDataUrl hands back its input when it cannot read it.
      if (picture === reader.result) reject(new Error('The picture could not be read.'));
      else resolve(picture);
    };
    reader.readAsDataURL(file);
  });
}

/** Draws one portrait in the project's art style. Resolves false if none was made. */
export async function drawPortrait(id) {
  syncDraftFromInputs();
  const character = entry(id);
  if (!character?.name) return false;
  showLoaderOverlay(`Drawing ${character.name}`);
  try {
    const [subject] = castList([character]);
    const portrait = await createPortrait(subject, state.styleId);
    // The character may have been removed, or the project closed, while waiting.
    if (!portrait || !entry(id)) return false;
    saveCharacter(id, { portrait });
    return true;
  } finally {
    hideLoaderOverlay();
  }
}

/**
 * The picked presets and typed text as a request for the model, and as the words remembered for the user.
 * `picks` holds the values of the controls: { hairStyle, hairColor, skinColor, outfit }.
 */
export function describeChange(picks, typed, pet = false) {
  const now = {
    hairStyle: pet ? undefined : HAIR_STYLE_LABELS[picks.hairStyle],
    hairColor: HAIR_COLOR_LABELS[picks.hairColor],
    skin: pet ? undefined : SKIN_COLOR_LABELS[picks.skinColor],
    outfit: OUTFIT_LABELS[picks.outfit],
    custom: typed ? [typed] : [],
  };
  const words = [
    now.hairStyle && `hairstyle: ${now.hairStyle}`,
    now.hairColor && `${pet ? 'fur' : 'hair'} colour: ${now.hairColor}`,
    now.skin && `skin: ${now.skin}`,
    now.outfit && `outfit: ${now.outfit}`,
    typed,
  ].filter(Boolean).join('; ');
  return { request: (pet ? petInstructions : editInstructions)(now), words };
}

/** Makes the picked and typed changes to the portrait. Resolves false if not made; the portrait is then as before. */
export async function changePortrait(id, picks, text) {
  syncDraftFromInputs();
  const character = entry(id);
  if (!character?.name || !character.portrait || character.outdated) return false;
  const typed = String(text || '').trim();
  const cleaned = typed ? cleanPromptForSafety(typed, 'Character change').cleaned : '';
  const { request, words } = describeChange(picks, cleaned, character.kind === 'pet');
  if (!request) return false;
  showLoaderOverlay(`Changing ${character.name}`);
  try {
    const [subject] = castList([character]);
    const portrait = await editPortrait(subject, state.styleId, request);
    // The character may have been removed, or the project closed, while waiting.
    if (!portrait || memberById(id)?.portrait !== character.portrait) return false;
    applyPortraitEdit(id, portrait, words);
    return true;
  } finally {
    hideLoaderOverlay();
  }
}

/** Goes back to the portrait from before the last change. Costs nothing. */
export const undoChange = (id) => undoPortraitEdit(id);
```

### Cover art request
From `src/features/coverArt.js`.

```js
// Not the genre directives: those describe panels and dialogue.
const MOODS = {
  action: 'explosive energy, motion and high-contrast rim lighting',
  adventure: 'wonder and momentum, with a wide atmospheric horizon',
  dramatic: 'high emotional tension and deep chiaroscuro shadows',
  sad: 'quiet melancholy, muted tones, rain and empty space',
  comedy: 'playful comic energy, an expressive face and bright flat lighting',
};

// One is picked at random, so that title pages do not all look alike.
export const COVER_DIRECTIONS = [
  'Low-angle heroic shot, the hero towering against the sky.',
  'Close portrait of the hero, looking straight at the viewer.',
  'The hero seen from behind, looking back over one shoulder at the world of the story.',
  'Small full-body hero inside a vast, detailed setting.',
  'Dynamic diagonal composition with the hero in mid-movement.',
  'Bird\'s-eye view looking down on the hero and the surroundings.',
  'Side profile of the hero against a large, simple symbol of the story, such as the moon or a doorway.',
];

const picture = (label, url) => [{ text: label }, { inlineData: parseDataUrl(url) }];

// The ticked characters' pictures, labelled as on a page. `sent` gets a short name for each.
function characterReferences(characters, sent) {
  const parts = [];
  const drawn = new Set();
  for (const { id, name } of characters) {
    const before = sent.length;
    const portrait = savedPortrait(name);
    if (portrait) {
      drawn.add(name);
      parts.push(...picture(portraitLabel({ name }), portrait));
      sent.push(`${name}: portrait`);
    }
    // The same member that castRule writes the likeness rules for.
    const member = memberById(id) || castMember(name);
    if (isLocked(member)) {
      parts.push(...picture(`Real picture of ${name} (likeness only, ignore its background):`, member.photo));
      sent.push(`${name}: photo`);
    }
    if (sent.length === before) sent.push(`${name}: description only`);
  }
  return { parts, drawn };
}

/**
 * Asks Gemini for cover art with no lettering, in the chosen art style.
 * `guide` is page 1 of the comic, whose drawing style the cover copies. `characters` are shown beside the hero.
 * Resolves to { art, sent } (a 2:3 image data URL and short names of the pictures that went with
 * the request), or null if it could not be made. Never throws.
 */
export async function createCoverArt({ title, synopsis, styleId, genreId, print, guide, characters = [], fallback = 'The first page is used instead.' }) {
  try {
    const style = ART_STYLES.find(s => s.id === styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === genreId) || GENRES[0];
    const safeTitle = cleanPromptForSafety(title || 'Untitled Manga', 'Comic title').cleaned;
    const safeSyn = cleanPromptForSafety(synopsis || '', 'Storyline').cleaned;
    const direction = COVER_DIRECTIONS[Math.floor(Math.random() * COVER_DIRECTIONS.length)];
    const parts = [];
    const sent = [];
    if (guide) {
      // A print page is too big to send back.
      parts.push(...picture('Style guide (page 1 of this comic):', await compressDataUrl(guide, STANDARD_SIDE, 0.78)));
      sent.push('Page 1 (style guide)');
    }
    const hero = heroReferences();
    parts.push(...hero);
    if (state.hero?.image) sent.push('Hero drawing');
    if (state.hero?.keepRealistic && state.hero.originalImage) sent.push('Hero photo');
    const present = castList(characters);
    const cast = characterReferences(present, sent);
    parts.push(...cast.parts);

    const match = guide ? ' The attached image labelled "Style guide" is a page of this comic: the cover must match its art style, linework, colouring and rendering exactly. Do NOT copy its composition, its panels or any of its lettering, and do not take who appears or what anyone looks like from it.' : '';
    const likeness = hero.length ? 'CRITICAL: The picture features the hero. Keep their exact face, hair, and outfit identical to the attached reference sheet.' : 'The picture features the hero of the story.';
    const names = present.map((c) => c.name);
    const who = `ON THE COVER: ${names.length ? `the hero as the main figure, together with ${names.join(', ')}` : 'the hero only'}. No one else named in the story appears.`;
    const rules = present.length ? `${castRule(present, cast.drawn, style.prompt)}Every supporting character listed above appears on this cover, once each.` : '';
    parts.push({ text: `Draw ONE cover illustration for a comic book: a single full-bleed ${PAGE_ASPECT} portrait picture, not split into panels. ART STYLE (it comes first: the mood below must never change it): ${style.prompt}.${match} ${likeness} ${state.hero?.keepRealistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} ${who}${rules} Mood (${genre.label}), for feeling and lighting only, within that art style: ${MOODS[genre.id]}. Composition: ${direction} The story, for inspiration only and never to be written in the picture: "${safeTitle}". ${safeSyn} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks, captions, sound effects or speech bubbles anywhere. Keep calm, uncluttered space near the top and near the bottom, where a title is added later; keep every face clear of both. ${IMAGE_SAFETY_GUARD}` });
    const res = await requestPage(parts, pageConfigs(print), 'Title page');
    const image = (res?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
    if (!image) throw new Error('No image returned');
    const raw = `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
    const art = await fitToPage(raw, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
    // fitToPage hands back its input when the picture cannot be read.
    if (art === raw) throw new Error('The picture could not be read');
    return { art, sent };
  } catch (e) {
    addLog('warn', 'Comic', `The title page art could not be made (${e.message}). ${fallback}`);
    return null;
  }
}
```

### Page shape and print quality
From `src/features/pageFormat.js`.

```js
// One page shape for the whole app: 2:3 portrait, printed as a 6 × 9 in book page.
export const PAGE_ASPECT = '2:3';
export const PAGE_RATIO = 2 / 3;

/** Longest side of a stored page, in pixels. PRINT gives about 300 dpi at 8.25 in tall. */
export const STANDARD_SIDE = 1280;
export const PRINT_SIDE = 2528;

/** PDF page in points (72 per inch): 6 × 9 in, with the art in a centred 5.5 × 8.25 in box. */
export const BOOK = {
  width: 432,
  height: 648,
  art: { x: 18, y: 27, width: 396, height: 594 },
};
/** PDF keyword marking this layout, so an import can remove the margin again. */
export const BOOK_KEYWORD = 'komagen:book';

const PRINT_KEY = 'komagen_print_quality';

export function isPrintQuality() {
  try { return localStorage.getItem(PRINT_KEY) === 'true'; } catch { return false; }
}

export function setPrintQuality(on) {
  try { localStorage.setItem(PRINT_KEY, String(Boolean(on))); } catch { /* optional preference */ }
}

/**
 * Returns the picture as a 2:3 portrait page without cropping it: other shapes sit on white.
 * Differences under 2% are stretched away. Never enlarges beyond the source.
 */
export function fitToPage(dataUrl, { longSide = STANDARD_SIDE, quality = 0.78 } = {}) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natural = Math.max(img.height, img.width / PAGE_RATIO);
      const height = Math.max(3, Math.round(Math.min(longSide, natural)));
      const width = Math.round(height * PAGE_RATIO);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      const ratio = img.width / img.height;
      if (Math.abs(ratio - PAGE_RATIO) / PAGE_RATIO < 0.02) {
        ctx.drawImage(img, 0, 0, width, height);
      } else {
        const scale = Math.min(width / img.width, height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
      }
      const webp = canvas.toDataURL('image/webp', quality);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
```

<!-- appendix:end -->
