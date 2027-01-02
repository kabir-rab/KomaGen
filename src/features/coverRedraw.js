// Draws the title page of the latest comic again, without redrawing any of its pages.
import { renderScenePreview } from './comic.js';
import { addLog } from './console.js';
import { createCoverArt } from './coverArt.js';
import { hasHeroBase } from './gates.js';
import { renderLibrary } from './library.js';
import { hideLoaderOverlay, setLoaderProgress, showLoaderOverlay } from './loader.js';
import { isPrintQuality } from './pageFormat.js';
import { saveActive } from './projects.js';
import { renderReader } from './reader.js';
import { latestComic } from './redraw.js';
import { coverCharacters } from './roster.js';
import { state } from './state.js';
import { persistStories } from './storage.js';
import { switchTab } from './ui.js';

let drawing = false;

/**
 * One image request for a new title page of the open project's latest comic, in the style that comic
 * was drawn in. Resolves true once it is saved; otherwise the old title page is kept.
 */
export async function redrawCover() {
  if (drawing) return false;
  const latest = latestComic();
  if (!latest || !hasHeroBase()) {
    addLog('warn', 'Comic', 'Make a comic with a hero first, then its title page can be redrawn.');
    return false;
  }
  drawing = true;
  const { comic, story } = latest;
  const projectId = state.projectId;
  // False once the user has moved to another project, or deleted the comic.
  const current = () => state.projectId === projectId && state.stories.includes(story);
  try {
    showLoaderOverlay('Redrawing the Title Page');
    setLoaderProgress(0, 1, 'Title page');
    const styleId = comic.keys.global.style || state.styleId;
    const heroName = state.hero?.name || '';
    const result = await createCoverArt({
      title: story.title,
      synopsis: state.draftScript?.synopsis || '',
      styleId,
      genreId: comic.keys.global.genre || state.genreId,
      print: isPrintQuality(),
      guide: story.pages[0],
      characters: coverCharacters(),
      fallback: 'The old title page is kept.',
    });
    if (!current() || !result) return false;
    const old = story.cover;
    const seed = old?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    story.cover = { ...old, art: result.art, seed, styleId, hero: heroName };
    if (!(await persistStories())) {
      story.cover = old;
      addLog('error', 'Comic', 'The new title page could not be saved, so the old one is kept.');
      return false;
    }
    if (!current()) return true;
    if (state.draftScript) state.draftScript.cover = { ...state.draftScript.cover, sent: result.sent };
    state.activeStory = story;
    state.readerSlide = 0;
    state.pageIndex = 0;
    state.zoom = 1;
    renderLibrary();
    renderReader();
    switchTab('read');
    renderScenePreview();
    await saveActive();
    return true;
  } catch (e) {
    addLog('error', 'Comic', e.message);
    return false;
  } finally {
    setLoaderProgress();
    hideLoaderOverlay();
    drawing = false;
  }
}
