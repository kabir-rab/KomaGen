import { renderHero, setHeroStep } from './avatar.js';
import { UPLOAD_PROMPT } from './hero.js';
import { defaultHeroTraits, state, untouchedHeroTraits } from './state.js';
import { persistHero } from './storage.js';
import { RESET_EVENT } from './uiEvents.js';

const byId = (id) => document.getElementById(id);

/** Returns the app to a blank hero flow, without asking. Resolves to false if it could not be saved. */
export async function clearHero() {
  state.hero = null;
  state.heroHistory = [];
  state.heroTraits = defaultHeroTraits();
  state.heroTraitsTouched = untouchedHeroTraits();
  state.heroCustomExtra = '';
  state.heroHasGenerated = false;
  state.heroCreationMode = 'text';
  state.heroStep = 1;
  state.keepRealistic = false;
  try { localStorage.setItem('komagen_keep_realistic', 'false'); } catch { /* optional preference */ }

  for (const id of ['heroName', 'heroDesc', 'heroEditPrompt', 'heroUploadInput']) {
    const el = byId(id);
    if (el) el.value = '';
  }
  delete byId('heroEditPrompt')?.dataset.lastPreset;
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

  for (const [id, value] of [['custHairStyle', state.heroTraits.hairStyle], ['custOutfit', state.heroTraits.outfit]]) {
    const el = byId(id);
    if (el) el.value = value;
  }
  for (const id of ['hairColorSwatches', 'skinColorSwatches']) {
    byId(id)?.querySelectorAll('.swatch-btn').forEach((btn, i) => btn.classList.toggle('active', i === 0));
  }

  setHeroStep(1);
  renderHero();
  window.dispatchEvent(new Event(RESET_EVENT));
  return persistHero();
}
