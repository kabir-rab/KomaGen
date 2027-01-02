# KomaGen: specification

**Version 1.0.0-beta.43.** This describes the app fully enough for a developer or an AI model to build it again from scratch. Data and prompts in the appendix are copied from the code by `npm run spec`.

## 1. Product

A browser app that turns a hero and a story idea into a short manga, using Google's Gemini API with **the user's own key**. Installable, usable on phones first, and free of any server of its own.

Flow: add a key → make a hero → write a story → render pages → read, export and share.

## 2. Technology

- React 18 and Vite 6, Tailwind CSS 3, `vite-plugin-pwa` (Workbox `generateSW`).
- `jspdf` (export), `pdfjs-dist` legacy build loaded only on import, `lucide` icons.
- Static hosting under a sub-path (GitHub Pages), so `base: './'` and all asset URLs are relative.
- React draws the markup once; plain modules change it by element id. A rebuild may use React state throughout, provided behaviour is the same.

## 3. Look

Dark only. Background `#0A0A0C`, cards `#141418`, borders white at 10%, accent `#7C5CFC` (hover `#6B48F5`), pale accent text `#c4b5fd`. Errors rose, warnings amber, success emerald. Fonts Inter and Noto Sans JP. Rounded corners (12 to 24 px). Buttons and inputs large enough to tap.

## 4. Screens

### Always present
- **Header:** icon and name "KomaGen" (no version), **Get app** (when it applies), **How it works** (i), **Settings** (cog) with a red count of unread errors.
- **Bottom navigation:** Hero, Create, Library, Read.
- **Banners:** storage nearly full, content filtered, rate limited (60-second countdown), downloading new version (small ring), update ready. Each can be dismissed or acted on.

### Loading screen
Shown at launch: the pencil ring around the app icon, a status line and the version. A static copy in `index.html` shows before React loads. Status: "Checking for updates…", "Downloading new version…", "Restarting…". Closes at once when offline or when there is no update; checking alone takes at most 3 seconds. It stays during a download, with **Continue without waiting**, after which the normal update rules apply. A restart that never happens is abandoned after 5 seconds. It fades into the app.

### Waiting
Every wait uses the same **pencil ring**: a pencil draws a ring, which fills instead where the amount of work is known. AI waits show it around a changing emoji, with one changing line and a count such as "Page 2 of 3" (the title is for screen readers only). Importing and building PDFs show the page count and fill the ring. The title page wait and the "Checking…" messages use a small ring. With reduced motion the ring only fades.

### Key lock screen
Covers the app and makes it inert until Google accepts a key. Title "Add your Gemini API key", link to Google AI Studio, password field, **Save and continue**, and **Get app**. The key is checked with `GET {models}?pageSize=1` and header `x-goog-api-key`: 200 or 429 is valid; 400, 401 or 403 invalid; anything else unknown. A new key is saved only if valid. A key saved earlier still opens the app when Google cannot be reached. A rejected key, or removing it, locks the app again.

### Install arrow
After the loading screen, if the app is not installed and can be, an arrow points to the visible **Get app** button with "Install KomaGen" and **Skip**. It never blocks use, hides while a dialog or menu is open, and never returns after Skip, Get app or installing.

### Hero, five steps
A preview stage sits above. A restart button asks, then clears the hero.

1. **Name.** Empty field. Live safety status ("Safe name" or "Flagged"); nothing shown when empty. **Next** or Enter; an empty name says "Please enter a character name". Trim, remove `<>`, at most 32 characters.
2. **Creation mode.** **Text to Character** or **Upload Image**.
3. **Text:** description box (empty, with an example placeholder) and **Generate**. **Photo:** drop zone or tap, upload status line, **Keep realistic features** switch (on by default; a choice lasts until the next fresh start), clear-photo button, **Generate**.
4. **Customise.** Hair style (bob, spiky, long, ponytail), outfit (techwear, uniform, armor, cloak), six hair colours (silver `#E2E8F0`, crimson `#EF4444`, cobalt `#3B82F6`, violet `#A855F7`, obsidian `#18181B`, amber `#F59E0B`), five skin tones (`#FDE2D2`, `#F1C29B`, `#D99B6C`, `#B57449`, `#7D4B2B`). Chosen presets are written into an edit box, before any text the user adds. **Apply Changes / Regenerate** sends an edit; **Finalize Character**. Both drop-downs start on "Keep current". An edit sends **only** what was just picked or typed, and picks reset afterwards. A colour-only change keeps cut, length, hairline, thinning areas and adds no hair. A note warns that some styles add hair. **Undo last change** restores the previous hero (until reload).
5. **Finalise.** **Download / Save** (watermarked PNG), **Tweak More**, **Start Story**, **Start Over**.

Labels read "Step N of 5 · …" with five dots. Steps above 1 need a valid name. With a photo, the stage shows original and result side by side, then shrinks the original to a corner badge. Tapping a picture opens it full screen with zoom. A failed generation stays on the step and opens the console.

**Upload warning.** Before the file picker, and after a drag and drop: only pictures of people who consented; **no images of children**; nothing explicit, violent, hateful, private or ID documents; the picture is sent to Google. **Cancel** or **I agree, continue**.

### Create (Story Studio), three tabs
A reset button asks, then clears the story.
1. **Plot:** text box with live safety warning, genre chips, art style list, page count 1 to 4 (default 2), right-to-left switch, **Draft Storyline & Scenes**.
2. **Storyline:** editable title, summary and supporting characters: name, role (`villain`, `ally` or `other`; missing or unknown means `other`) and a look description (hair, face, build, clothing, colours), with add and remove. **Re-draft**, then **Confirm & create scenes** (**View scenes** when nothing changed). Changing the title, summary, characters, hero, page count, genre, style or direction makes scenes stale: say so and block step 3 and generation until they are recreated.
3. **Scenes:** each page with its layout name, grid, gutters and panels (camera, action, dialogue). A **Print quality** switch (off by default, remembered) sits above **Confirm & Generate Comic Pages**, which is enabled only with a hero picture and a draft; otherwise say what is missing.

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
Six steps, each a screenshot, title and one instruction, with Back and Next: add key, name hero, create hero, write story, library, read and share.

## 5. Generation

All calls are `POST {base}/{model}:generateContent` with the key in the `x-goog-api-key` header, never in the address. HTTP 429 or `RESOURCE_EXHAUSTED` shows the rate banner. 401, 403 or `API_KEY_INVALID` locks the app. Image calls ask for `responseModalities: ['TEXT', 'IMAGE']`; the storyline call asks for `application/json`.

1. **Hero:** from a description, or from a photo. With **Keep realistic features** use the likeness prompt. Art style words apply to linework, shading and background, not anatomy.
2. **Edit:** send the current hero (and the original photo if realistic) with only the requested change. Lock everything else. Record it in `hero.changes`, which overrides the real photo in later edits, pages and the cover.
3. **Storyline, two requests:** first JSON with title, synopsis and characters only; after the user confirms, a second request with those exact values and names returns the pages of panels. No placeholder pages.
4. **Pages:** one call per page, in order. Ask for 2:3 portrait with `generationConfig.imageConfig.aspectRatio`, plus `generationConfig.imageConfig.imageSize: "2K"` when **Print quality** is on. If Google refuses the request (HTTP 400, not a bad key), retry without the size, then without the shape. Fit every result onto a 2:3 page without cropping: white around other shapes, differences under 2% stretched. Send the hero sheet, the original photo if realistic, and the previous page for continuity, each labelled. Choose a layout for each page, avoiding repeats. The prompt gives no title or page numbers and forbids headers, footers and the comic's name; panels fill the page, leaving a plain strip about 6% high at the bottom for the marks.
5. **Character portraits:** before drawing pages, ask the image model for one full-body portrait, plain background and no lettering, of each supporting character named in the scenes: at most 3, villains first, then allies, then others. A page request attaches only the portraits of characters whose name, or first name no one shares, appears in its actions or dialogue, each labelled with the name, after the hero references and before the previous page; the prompt also describes every character named. A failed portrait is logged and the page relies on the description. Portraits are not saved and the cover does not use them.
6. While waiting, show a full-screen loader with rotating lines. Its ring counts one step for each portrait, page and title page.

**Fresh start.** After all pages render **and the story is saved**, open the reader and reset both the hero and story flows to blank. If a page or the save fails, keep everything.

Images are resized in the browser and stored as WebP (JPEG where WebP cannot be written): uploaded photo 1024 px at 0.9, hero 1024 px at 0.8, pages 1280 px at 0.78, or 2528 px at 0.9 with **Print quality** (off by default; the previous-page reference stays at 1280 px).

## 5a. Title pages

Every new comic has a title page before page 1.

- **Art:** after all story pages succeed, one extra image request makes cover art in the chosen art style and genre mood, with the hero references, a random composition and **no lettering**. If it fails, page 1 is used as the art; the comic is still saved.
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
| IndexedDB `komagen_db_v6` / `store` | `hero` | `{name, description, image, originalImage, sourceLabel, keepRealistic}`; `null` means cleared |
| same | `stories` | `[{title, isRTL, pages[], pageLayouts[], cover?, imported?, watermarked?}]` |
| IndexedDB `komagen_secure` / `secrets` | `apiKey` | `{key, iv, data}`: AES-GCM 256, key not extractable |
| `localStorage` | `komagen_text_model`, `komagen_image_model` | Model choices |
| `localStorage` | `komagen_keep_realistic_v2` (off only when `false`), `komagen_print_quality`, `komagen_reader_controls` | Preferences |
| `localStorage` | `komagen_install_hint_done` | Install arrow dismissed |
| `sessionStorage` | `komagen_update_reload` | Stops an update reload loop |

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
- After a saved comic, both flows are blank, also after reload. After a failure, nothing is lost.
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
  const origText = btn.textContent;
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
    if (state.hero?.image) state.heroHistory.push({ ...state.hero, isSvgPreview: false });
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
    btn.textContent = origText;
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

function renderCharacters(list) {
  const field = 'w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-[#7C5CFC]';
  document.getElementById('draftCharacterList').innerHTML = list.map((c, i) => `
    <div data-character class="rounded-xl border border-white/10 bg-black/20 p-2 space-y-1.5">
      <div class="flex gap-2">
        <input data-field="name" type="text" maxlength="40" value="${escapeHtml(c.name)}" placeholder="Name" aria-label="Character ${i + 1} name" class="${field} min-w-0 text-sm font-semibold" />
        <select data-field="role" aria-label="Character ${i + 1} role" class="bg-black/40 border border-white/10 rounded-lg px-1.5 text-xs text-white shrink-0 focus:outline-none focus:border-[#7C5CFC]">
          ${CHARACTER_ROLES.map((role) => `<option value="${role}"${role === roleOf(c.role) ? ' selected' : ''}>${ROLE_LABELS[role]}</option>`).join('')}
        </select>
        <button type="button" data-remove="${i}" aria-label="Remove character ${i + 1}" class="px-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs shrink-0">Remove</button>
      </div>
      <textarea data-field="description" rows="2" placeholder="Looks: hair, face, build, clothes, colours" aria-label="Character ${i + 1} description" class="${field} text-xs resize-none">${escapeHtml(c.description)}</textarea>
    </div>
  `).join('');
}

export function addCharacter() {
  if (!state.draftScript) return;
  syncDraftFromInputs();
  state.draftScript.characters.supporting.push({ name: '', role: 'other', description: '' });
  renderCharacters(state.draftScript.characters.supporting);
  updateComicGate();
}

export function removeCharacter(index) {
  if (!state.draftScript) return;
  syncDraftFromInputs();
  state.draftScript.characters.supporting.splice(index, 1);
  renderCharacters(state.draftScript.characters.supporting);
  updateComicGate();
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

    const sys = `Output STRICT JSON only. Plan the storyline of a ${state.pageCount}-page manga starring ${nameCheck.name} (${state.hero?.description || 'Anime hero'}). ${brief()}
Give only the title, synopsis and characters. Do not write pages, panels or scenes yet.
Required JSON schema:
{
  "title": "Short Catchy Title",
  "synopsis": "2-3 sentence summary of the storyline",
  "characters": {"hero": {"name": "${nameCheck.name}", "description": "Short description"}, "supporting": [{"name": "...", "role": "villain | ally | other", "description": "Their look: hair, face, build, clothing, colours"}]}
}
Give each supporting character one role, and a short, concrete description of how they look, so that an artist can draw them the same way every time.`;
    const parsed = await askForJson(`${sys}\n\nStory idea: ${safePrompt}`, 'Draft Storyline');
    const title = text(parsed.title) || 'Untitled Manga';
    const synopsis = text(parsed.synopsis) || safePrompt;
    const supporting = [parsed.characters?.supporting || []].flat().map(character)
      .filter((c) => c.name && c.name.toLowerCase() !== nameCheck.name.toLowerCase());
    document.getElementById('draftTitleInput').value = title;
    document.getElementById('draftSynopsisInput').value = synopsis;
    renderCharacters(supporting);
    state.draftScript = { title, synopsis, characters: { hero: character(parsed.characters?.hero), supporting }, pages: [], scenesKey: null };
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
  await busy('createScenesBtn', 'Creating scenes...', 'Writing Scenes', async () => {
    const key = sceneKey();
    const clean = (value, label) => cleanPromptForSafety(value, label).cleaned;
    const { hero, supporting } = storyCharacters();
    const cast = {
      hero: { name: hero.name, description: clean(hero.description, 'Hero description') },
      supporting: supporting.map((c) => ({ name: clean(c.name, 'Character name'), role: roleOf(c.role), description: clean(c.description, 'Character description') }))
    };
    const sys = `Output STRICT JSON only. Create a ${state.pageCount}-page manga script starring ${cast.hero.name}. ${brief()}
The title, synopsis and characters below are confirmed. Use exactly these character names, never rename them, and add no other named characters.
In each panel's action, call every character who appears by name.
Required JSON schema:
{
  "pages": [
{"page_number": 1, "layout": "...", "panels": [{"panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "..."}]}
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

export async function renderComicPages() {
  const storyReady = ensureDraftPages() && hasStoryDraft();
  if (!hasHeroBase() || !storyReady) {
    addLog('warn', 'Comic', 'Complete both Character and Story flows before generating the comic.');
    updateComicGate();
    return;
  }
  const btn = document.getElementById('genComicBtn');
  const origText = btn.textContent;
  btn.disabled = true;
  showLoaderOverlay('Drawing Manga Pages');
  setLoaderProgress();
  try {
    const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === state.genreId) || GENRES[0];
    const script = state.draftScript;
    const pages = [];
    const pageLayouts = [];
    const usedLayouts = new Set();
    let prevImg = null;
    const print = isPrintQuality();
    const configs = pageConfigs(print);
    const totalPages = (script.pages || []).length;
    const heroName = state.hero?.name || '';
    const cast = castList(script.characters?.supporting);
    const toDraw = portraitCast(script.pages || [], cast, heroName);
    // One step for each portrait and page, and one for the title page.
    const steps = toDraw.length + totalPages + 1;
    let done = 0;
    const portraits = new Map();
    for (const character of toDraw) {
      btn.textContent = `Drawing ${character.name}...`;
      setLoaderProgress(done++, steps, `Drawing ${character.name}`);
      const portrait = await createPortrait(character, state.styleId);
      if (portrait) portraits.set(character.name, portrait);
    }
    for (let idx = 0; idx < totalPages; idx++) {
      const p = script.pages[idx];
      const arch = p.dynamicLayout || pickDynamicPageLayout(p, idx, totalPages, state.genreId, usedLayouts);
      usedLayouts.add(arch.id);
      pageLayouts.push(arch.label);
      btn.textContent = `Drawing page ${p.page_number}/${totalPages} (${arch.label})...`;
      setLoaderProgress(done++, steps, `Page ${idx + 1} of ${totalPages}`);
      const parts = heroReferences();
      const present = charactersOnPage(p, cast, heroName);
      for (const { name } of present) {
        if (portraits.has(name)) parts.push({ text: portraitLabel({ name }) }, { inlineData: parseDataUrl(portraits.get(name)) });
      }
      const realistic = Boolean(state.hero?.keepRealistic);
      if (prevImg) parts.push({ text: 'Previous page (story continuity only, not a likeness source):' }, { inlineData: parseDataUrl(prevImg) });
      const panelsTxt = (p.panels || []).map(x => `Panel ${x.panel}: ${x.action} ${x.dialogue ? `"${x.dialogue}"` : ''}`).join('\n');
      const safeSyn = cleanPromptForSafety(script.synopsis || '', 'Storyline').cleaned;
      const safePanels = cleanPromptForSafety(panelsTxt, 'Panel script').cleaned;
      parts.push({ text: `Manga Page artwork. Story context: ${safeSyn}. CRITICAL: Keep the hero's exact face, hair, and outfit identical to the attached reference sheet. ${realistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} Style: ${style.prompt}. Genre: ${genre.directive}. DYNAMIC PAGE LAYOUT (MUST DIFFER FROM ADJACENT PAGES): ${arch.label} — ${arch.grid}, gutters: ${arch.gutters}. Do NOT reuse a uniform grid across consecutive pages. The whole image is a single ${PAGE_ASPECT} portrait book page, even if panels inside it are wide. Reading order: ${state.isRTL ? 'Japanese Right-to-Left' : 'Left-to-Right'}. NEVER draw a title, header, footer, page number or the comic's name anywhere. The only text is the dialogue and captions inside the panels, and sound effects. The panels fill the whole page with only a thin border around them, except for a small plain strip (about 6% of the page height) left at the very bottom. ${IMAGE_SAFETY_GUARD}${castRule(present, portraits)} Panels:\n${safePanels}` });
      const imgRes = await requestPage(parts, configs, `Page ${p.page_number}`);
      const imgPart = (imgRes?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
      if (!imgPart) throw new Error(`No image returned for page ${p.page_number}`);
      const rawImgData = `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
      const imgData = await fitToPage(rawImgData, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
      // A print page is too big to send back as the continuity reference.
      prevImg = print ? await compressDataUrl(imgData, STANDARD_SIDE, 0.78) : imgData;
      pages.push(imgData);
    }
```

### Supporting characters: portraits and page wording
From `src/features/castArt.js`.

```js
// Keeps supporting characters looking the same: who is on which page, their reference portraits,
// and what each page request says about them. Portraits are used for one comic and never saved.

export const MAX_PORTRAITS = 3;
const ROLE_ORDER = { villain: 0, ally: 1, other: 2 };
const ARTICLES = /^(the|a|an)\s+/i;
const TITLES = /^((mr|mrs|ms|miss|mx|dr|doctor|prof|professor|sir|lady|lord|captain|capt|king|queen|prince|princess|uncle|aunt|auntie|grandma|grandpa|granny|sensei|master|officer|detective|general|sergeant|old|young|little|big)\.?\s+)+/i;

/** The supporting characters as they are written into prompts. */
export const castList = (supporting = []) => supporting.filter((c) => c.name).map((c) => ({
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
  return cast.filter((_, i) => found.has(i + 1));
}

/** Who gets a portrait: those the scenes name, villains first, then allies, then others. */
export function portraitCast(pages, cast, heroName) {
  const named = new Set(pages.flatMap((page) => charactersOnPage(page, cast, heroName)));
  return cast.filter((c) => named.has(c)).sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]).slice(0, MAX_PORTRAITS);
}

export const portraitPrompt = (character, style) =>
  `Character reference portrait for a comic. Draw exactly ONE character and nobody else: ${character.name}. Look: ${character.description || 'a design that fits the name'}. Full body from head to feet, standing, facing the viewer, on a plain light grey background with no scenery. Style: ${style}. ABSOLUTELY NO text, letters, numbers, labels, logos, signatures, watermarks, captions or speech bubbles. ${IMAGE_SAFETY_GUARD}`;

/** Resolves to an image data URL, or null if it could not be made. Never throws. */
export async function createPortrait(character, styleId) {
  try {
    const style = ART_STYLES.find((s) => s.id === styleId) || ART_STYLES[0];
    const res = await requestPage([{ text: portraitPrompt(character, style.prompt) }], pageConfigs(false), `Portrait of ${character.name}`);
    const image = (res?.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData?.data);
    if (!image) throw new Error('No image returned');
    const raw = `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
    const portrait = await fitToPage(raw, { longSide: STANDARD_SIDE, quality: 0.8 });
    // fitToPage hands back its input when the picture cannot be read; such a picture must not reach a page request.
    if (portrait === raw) throw new Error('The picture could not be read');
    return portrait;
  } catch (e) {
    addLog('warn', 'Comic', `The portrait of ${character.name} could not be made (${e.message}). Their description is used instead.`);
    return null;
  }
}

export const portraitLabel = (character) =>
  `Reference portrait of ${character.name}, a supporting character who is NOT the hero:`;

/** What a page request says about the supporting characters on it. `drawn` are those whose portrait is attached. */
export function castRule(present, drawn) {
  if (!present.length) return '';
  const lines = present.map((c) => {
    const look = c.description ? ` Look: ${c.description.replace(/[.\s]+$/, '')}.` : '';
    const ref = drawn.has(c.name)
      ? ` The attached image labelled "Reference portrait of ${c.name}" is ${c.name}: keep face, hair, build, outfit and colours identical to it.`
      : ' Keep face, hair, build, outfit and colours the same in every panel.';
    return `- ${c.name} (${c.role === 'other' ? 'supporting character' : c.role}).${look}${ref}`;
  });
  return `\nSUPPORTING CHARACTERS named on this page (none of them is the hero; never give one the hero's face, hair or outfit, or the hero theirs; draw each only where the panels call for them):\n${lines.join('\n')}\n`;
}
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

/**
 * Asks Gemini for cover art with no lettering, in the chosen art style.
 * Resolves to a 2:3 image data URL, or null if it could not be made. Never throws.
 */
export async function createCoverArt({ title, synopsis, styleId, genreId, print }) {
  try {
    const style = ART_STYLES.find(s => s.id === styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === genreId) || GENRES[0];
    const safeTitle = cleanPromptForSafety(title || 'Untitled Manga', 'Comic title').cleaned;
    const safeSyn = cleanPromptForSafety(synopsis || '', 'Storyline').cleaned;
    const direction = COVER_DIRECTIONS[Math.floor(Math.random() * COVER_DIRECTIONS.length)];
    const parts = heroReferences();
    const likeness = parts.length ? 'CRITICAL: The picture features the hero. Keep their exact face, hair, and outfit identical to the attached reference sheet.' : 'The picture features the hero of the story.';
    parts.push({ text: `Draw ONE cover illustration for a comic book: a single full-bleed ${PAGE_ASPECT} portrait picture, not split into panels. ${likeness} ${state.hero?.keepRealistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} Style: ${style.prompt}. Mood (${genre.label}): ${MOODS[genre.id]}. Composition: ${direction} The story, for inspiration only and never to be written in the picture: "${safeTitle}". ${safeSyn} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks, captions, sound effects or speech bubbles anywhere. Keep calm, uncluttered space near the top and near the bottom, where a title is added later; keep the hero's face clear of both. ${IMAGE_SAFETY_GUARD}` });
    const res = await requestPage(parts, pageConfigs(print), 'Title page');
    const image = (res?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
    if (!image) throw new Error('No image returned');
    const raw = `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
    const art = await fitToPage(raw, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
    // fitToPage hands back its input when the picture cannot be read.
    if (art === raw) throw new Error('The picture could not be read');
    return art;
  } catch (e) {
    addLog('warn', 'Comic', `The title page art could not be made (${e.message}). The first page is used instead.`);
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
