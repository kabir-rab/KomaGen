import { keepPortrait, savedPortrait } from './castStore.js';
import { addComic, tagStory } from './projects.js';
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

export function renderScenePreview() {
  const container = document.getElementById('scenePreviewList');
  if (!state.draftScript?.pages?.length) {
    container.innerHTML = '<div class="text-xs text-zinc-500 text-center py-6">No scenes drafted yet.</div>';
    return;
  }
  state.draftScript.title = document.getElementById('draftTitleInput').value.trim() || state.draftScript.title;
  state.draftScript.synopsis = document.getElementById('draftSynopsisInput').value.trim() || state.draftScript.synopsis;

  const usedLayouts = new Set();
  const totalPages = state.draftScript.pages.length;
  container.innerHTML = state.draftScript.pages.map((pg, idx) => {
    const arch = pickDynamicPageLayout(pg, idx, totalPages, state.genreId, usedLayouts);
    pg.dynamicLayout = arch;
    return `
    <div class="bg-[#141418] border border-white/10 rounded-2xl p-3.5 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-[#c4b5fd]">Page ${escapeHtml(pg.page_number)}</span>
        <span class="text-[10px] px-2 py-0.5 rounded bg-[#7C5CFC]/15 border border-[#7C5CFC]/30 text-[#d8b4fe] truncate">${arch.label}</span>
      </div>
      <div class="text-[10px] text-zinc-400">Structure: ${arch.grid} • Gutters: ${arch.gutters}</div>
      <div class="space-y-1.5">
        ${(pg.panels || []).map(p => `
          <div class="p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-y-0.5">
            <div class="text-zinc-300"><strong class="text-white">Panel ${escapeHtml(p.panel)}</strong> (${escapeHtml(p.camera || 'Shot')}): ${escapeHtml(p.action)}</div>
            ${p.dialogue ? `<div class="text-[#d8b4fe] italic">"${escapeHtml(p.dialogue)}"</div>` : '<div class="text-zinc-500 italic">(silent)</div>'}
          </div>
        `).join('')}
      </div>
    </div>
  `;
  }).join('');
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
    // A portrait already saved in the project is reused: it is only paid for once.
    const portraits = new Map();
    for (const { name } of cast) {
      const url = savedPortrait(name);
      if (url) portraits.set(name, url);
    }
    const toDraw = portraitCast(script.pages || [], cast, heroName).filter((c) => !portraits.has(c.name));
    // One step for each portrait and page, and one for the title page.
    const steps = toDraw.length + totalPages + 1;
    let done = 0;
    for (const character of toDraw) {
      btn.textContent = `Drawing ${character.name}...`;
      setLoaderProgress(done++, steps, `Drawing ${character.name}`);
      const portrait = await createPortrait(character, state.styleId);
      if (portrait) {
        portraits.set(character.name, portrait);
        keepPortrait(character, portrait);
      }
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

    const newStory = { title: script.title || 'Untitled Manga', isRTL: state.isRTL, pages, pageLayouts };
    // Made while the hero is still here. Without art, the title page is drawn over page 1.
    btn.textContent = 'Drawing the title page...';
    setLoaderProgress(done, steps, 'Title page');
    const art = await createCoverArt({ title: newStory.title, synopsis: script.synopsis || '', styleId: state.styleId, genreId: state.genreId, print });
    newStory.cover = { art, seed: crypto.getRandomValues(new Uint32Array(1))[0], styleId: state.styleId, hero: state.hero?.name || '' };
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
      await addComic(newStory);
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
    updateComicGate();
  }
}
