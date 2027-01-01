import { renderHero, resetHeroPicks, setHeroStep } from './avatar.js';
import { UPLOAD_PROMPT } from './hero.js';
import { defaultHeroTraits, state } from './state.js';
import { persistHero } from './storage.js';
import { RESET_EVENT } from './uiEvents.js';

const byId = (id) => document.getElementById(id);

/** Returns the app to a blank hero flow, without asking. Resolves to false if it could not be saved. */
export async function clearHero() {
  state.hero = null;
  state.heroHistory = [];
  state.heroTraits = defaultHeroTraits();
  state.heroHasGenerated = false;
  state.heroCreationMode = 'text';
  state.heroStep = 1;
  state.keepRealistic = true;
  try { localStorage.removeItem('komagen_keep_realistic_v2'); } catch { /* optional preference */ }

  for (const id of ['heroName', 'heroDesc', 'heroUploadInput']) {
    const el = byId(id);
    if (el) el.value = '';
  }
  resetHeroPicks();
  for (const id of ['heroNameStatus', 'heroNameHint', 'persistentHeroName', 'heroModeBadge', 'heroSummaryName', 'heroSummaryDesc']) {
    byId(id)?.replaceChildren();
  }
  byId('heroNameHint')?.classList.add('hidden');
  byId('uploadStatusText')?.replaceChildren(UPLOAD_PROMPT);

  // The lightbox may still hold a hero picture that was opened earlier.
  for (const id of ['heroPreviewImg', 'heroOrigPreviewImg', 'origRefThumb', 'lightboxImg']) {
    byId(id)?.removeAttribute('src');
  }
  byId('lightboxModal')?.classList.add('hidden');
  byId('heroSvgPreview')?.replaceChildren();

  setHeroStep(1);
  renderHero();
  window.dispatchEvent(new Event(RESET_EVENT));
  return persistHero();
}
