import { castMember, isLocked, keepPortrait, memberById, savedPortrait } from './castStore.js';
import { addComic, saveActive, tagStory } from './projects.js';
import { comicTitle, drawnKeys, redrawPlan } from './redraw.js';
import { realisticPageRule } from './likeness.js';
import { escapeHtml } from './security.js';
import { state } from './state.js';
import { ensureDraftPages, hasHeroBase, hasStoryDraft, updateComicGate } from './gates.js';
import { addLog } from './console.js';
import { hideLoaderOverlay, setLoaderProgress, showLoaderOverlay } from './loader.js';
import { ART_STYLES, GENRES } from './config.js';
import { parseDataUrl } from './hero.js';
import { IMAGE_SAFETY_GUARD, cleanPromptForSafety } from './safety.js';
import { callGemini } from './api.js';
import { KEY_EVENT } from './keyCheck.js';
import { PAGE_ASPECT, PRINT_SIDE, STANDARD_SIDE, fitToPage, isPrintQuality } from './pageFormat.js';
import { compressDataUrl, persistStories } from './storage.js';
import { renderLibrary } from './library.js';
import { renderReader } from './reader.js';
import { switchTab } from './ui.js';
import { createCoverArt } from './coverArt.js';
import { roster } from './roster.js';
import { castList, castRule, charactersOnPage, createPortrait, portraitCast, portraitLabel } from './castArt.js';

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

// The supporting characters a page can be ticked for.
const namedRows = () => (state.draftScript?.characters?.supporting || []).filter((c) => c.name);

function whoGroup(page, idx, rows) {
  if (!rows.length) return '';
  const here = new Set(charactersOnPage(page, rows, state.hero?.name || '').map((c) => c.id));
  return `
      <div role="group" aria-label="Who's in page ${escapeHtml(page.page_number)}" class="space-y-1">
        <div class="text-[11px] font-semibold text-white">Who's in this page</div>
        <div class="flex flex-wrap gap-1.5">
          ${rows.map((c) => {
    const on = here.has(c.id);
    return `<button type="button" data-who="${escapeHtml(c.id)}" data-who-page="${idx}" aria-pressed="${on}" class="min-h-[44px] min-w-[44px] px-3 rounded-lg border text-xs ${on ? 'bg-[#7C5CFC]/25 border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-400'}"><span aria-hidden="true">${on ? '✓ ' : ''}</span>${escapeHtml(c.name)}</button>`;
  }).join('')}
        </div>
        <div class="text-[10px] text-zinc-500">Ticked characters have their pictures sent with this page.</div>
      </div>`;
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

export function renderScenePreview() {
  const container = document.getElementById('scenePreviewList');
  if (!state.draftScript?.pages?.length) {
    editing = null;
    container.innerHTML = '<div class="text-xs text-zinc-500 text-center py-6">No scenes drafted yet.</div>';
    renderComicActions(null);
    return;
  }
  state.draftScript.title = document.getElementById('draftTitleInput').value.trim() || state.draftScript.title;
  state.draftScript.synopsis = document.getElementById('draftSynopsisInput').value.trim() || state.draftScript.synopsis;

  if (!state.draftScript.pages.includes(editing)) editing = null;
  const typed = editing ? typedValues() : [];
  const plan = redrawPlan();
  const usedLayouts = new Set();
  const totalPages = state.draftScript.pages.length;
  // Unless everything is drawn again.
  const kept = plan && !plan.reasons.length ? keptLayouts(plan) : null;
  const rows = namedRows();
  const unfolded = new Set([...container.querySelectorAll('[data-scene-page]')].filter((el) => el.querySelector('[data-sent][open]')).map((el) => Number(el.dataset.scenePage)));
  container.innerHTML = state.draftScript.pages.map((pg, idx) => {
    pg.dynamicLayout = pickDynamicPageLayout(pg, idx, totalPages, state.genreId, usedLayouts);
    const arch = kept?.[idx] || pg.dynamicLayout;
    const open = pg === editing;
    return `
    <div data-scene-page="${idx}" class="bg-[#141418] border border-white/10 rounded-2xl p-3.5 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-[#c4b5fd] shrink-0">Page ${escapeHtml(pg.page_number)}</span>
        <span class="text-[10px] px-2 py-0.5 rounded bg-[#7C5CFC]/15 border border-[#7C5CFC]/30 text-[#d8b4fe] truncate">${arch.label}</span>
      </div>
      <div class="text-[10px] text-zinc-400">Structure: ${arch.grid} • Gutters: ${arch.gutters}</div>
      <div class="space-y-1.5">
        ${(pg.panels || []).map(p => (open ? editFields(p) : panelText(p))).join('')}
      </div>
      ${whoGroup(pg, idx, rows)}
      ${sentList(pg, unfolded.has(idx))}
      ${open ? `
      <div class="flex gap-2">
        <button type="button" data-cancel-scene class="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300">Cancel</button>
        <button type="button" data-save-scene class="flex-1 py-2.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-xs text-white font-semibold">Save</button>
      </div>` : `
      <div class="flex items-center justify-between gap-2">
        <span>${plan ? statusChip(plan.changed[idx]) : ''}</span>
        <button type="button" data-edit-scene="${idx}" aria-label="Edit page ${escapeHtml(pg.page_number)}" ${editing ? 'disabled' : ''} class="px-4 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#c4b5fd] disabled:opacity-40">Edit</button>
      </div>`}
    </div>
  `;
  }).join('');
  typed.forEach((values, i) => {
    const row = container.querySelectorAll('[data-panel]')[i];
    for (const [field, value] of Object.entries(values)) row.querySelector(`[data-field="${field}"]`).value = value;
  });
  renderComicActions(plan);
}

/** Ticks or unticks a supporting character for a page. From then on the ticks say who is in it. */
export function toggleWho(index, id) {
  const page = state.draftScript?.pages?.[index];
  if (!page) return;
  const ids = charactersOnPage(page, namedRows(), state.hero?.name || '').map((c) => c.id);
  page.who = ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
  renderScenePreview();
  [...document.querySelectorAll(`#scenePreviewList [data-who-page="${index}"]`)].find((el) => el.dataset.who === id)?.focus({ preventScroll: true });
  saveActive();
}

export function editScene(index) {
  editing = state.draftScript?.pages?.[index] || null;
  renderScenePreview();
  document.querySelector('#scenePreviewList [data-field="action"]')?.focus({ preventScroll: true });
}

export function cancelSceneEdit() {
  editing = null;
  renderScenePreview();
}

export function saveSceneEdit() {
  if (!editing) return;
  const labels = { camera: 'Camera', action: 'Panel action', dialogue: 'Dialogue' };
  const values = typedValues();
  const empty = values.findIndex((v) => !v.action.trim());
  if (empty !== -1) {
    addLog('warn', 'Story', 'Every panel needs an action.');
    document.querySelectorAll('#scenePreviewList [data-field="action"]')[empty].focus();
    return;
  }
  values.forEach((value, i) => {
    const panel = editing.panels[i];
    const words = () => JSON.stringify([panel.action, panel.dialogue].map((v) => String(v || '').trim()));
    const before = words();
    for (const field of Object.keys(labels)) panel[field] = cleanPromptForSafety(value[field], labels[field]).cleaned;
    // The scene writer's list of who is in the panel was for the old words. Ticks (page.who) stay.
    if (words() !== before) delete panel.characters;
  });
  editing = null;
  // The storyline is untouched, so the scenes stay current.
  renderScenePreview();
  saveActive();
}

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
      parts.push({ text: `Manga Page artwork. Story context: ${safeSyn}. CRITICAL: Keep the hero's exact face, hair, and outfit identical to the attached reference sheet. ${realistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} Style: ${style.prompt}. Genre: ${genre.directive}. DYNAMIC PAGE LAYOUT (MUST DIFFER FROM ADJACENT PAGES): ${arch.label} — ${arch.grid}, gutters: ${arch.gutters}. Do NOT reuse a uniform grid across consecutive pages. The whole image is a single ${PAGE_ASPECT} portrait book page, even if panels inside it are wide. Reading order: ${state.isRTL ? 'Japanese Right-to-Left' : 'Left-to-Right'}. NEVER draw a title, header, footer, page number or the comic's name anywhere. The only text is the dialogue and captions inside the panels, and sound effects. The panels fill the whole page with only a thin border around them, except for a small plain strip (about 6% of the page height) left at the very bottom. ${IMAGE_SAFETY_GUARD}${castRule(present, portraits)} Panels:\n${safePanels}` });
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

    const newStory = { title: comicTitle(), isRTL: state.isRTL, pages, pageLayouts };
    const oldCover = plan?.story.cover;
    if (oldCover) {
      // The same picture; the title and hero name are lettered over it afresh.
      newStory.cover = { ...oldCover, hero: heroName };
    } else {
      // Made while the hero is still here. Without art, the title page is drawn over page 1.
      let art = null;
      if (!plan) {
        btn.textContent = 'Drawing the title page...';
        setLoaderProgress(done, steps, 'Title page');
        art = await createCoverArt({ title: newStory.title, synopsis: script.synopsis || '', styleId: state.styleId, genreId: state.genreId, print });
      }
      newStory.cover = { art, seed: crypto.getRandomValues(new Uint32Array(1))[0], styleId: state.styleId, hero: heroName };
    }
    await tagStory(newStory);
    state.stories.unshift(newStory);
    const saved = await persistStories();
    state.activeStory = newStory;
    state.readerSlide = 0;
    state.pageIndex = 0;
    state.zoom = 1;
    renderLibrary();
    renderReader();
    switchTab('read');
    // The project keeps the hero and story, so that they can be changed and drawn again.
    if (saved) {
      await addComic(newStory, { keys, layouts: layoutIds });
    } else {
      addLog('error', 'Comic', 'The comic could not be saved to the Library. Export it before closing.');
    }
  } catch (e) {
    addLog('error', 'Comic', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
  } finally {
    setLoaderProgress();
    hideLoaderOverlay();
    btn.disabled = false;
    btn.textContent = origText;
    drawing = false;
    updateComicGate();
    renderScenePreview();
  }
}
