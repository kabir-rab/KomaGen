import { confirmAction, renderSelectors, syncRtlUI } from './settings.js';
import { state } from './state.js';
import { setStoryStep, updateComicGate } from './gates.js';
import { addLog } from './console.js';

export async function resetStory() {
  const ok = await confirmAction(
    'Reset Story',
    'This will clear your plot, drafted storyline, characters, and scene preview. Continue?',
    'Reset Story'
  );
  if (!ok) return;
  clearStory();
  addLog('info', 'StoryStudio', 'Story draft, plot, and scene preview reset.');
}

/** Returns Story Studio to its default blank state. Synchronous, no confirmation. */
export function clearStory() {
  state.draftScript = null;
  state.storyStep = 1;
  state.genreId = 'action';
  state.styleId = 'shonen';
  state.pageCount = 2;
  state.isRTL = false;

  const promptEl = document.getElementById('storyPrompt');
  const titleEl = document.getElementById('draftTitleInput');
  const synEl = document.getElementById('draftSynopsisInput');
  const sceneList = document.getElementById('scenePreviewList');
  const safetyNote = document.getElementById('storySafetyNote');

  if (promptEl) promptEl.value = '';
  if (titleEl) titleEl.value = '';
  if (synEl) synEl.value = '';
  document.getElementById('draftCharacterList')?.replaceChildren();
  if (sceneList) sceneList.innerHTML = '';
  if (safetyNote) {
    safetyNote.textContent = '';
    safetyNote.classList.add('hidden');
  }

  syncRtlUI();
  renderSelectors();
  // After renderSelectors, which fills the style options if they are still empty.
  const styleSel = document.getElementById('styleSelect');
  if (styleSel) styleSel.value = state.styleId;
  setStoryStep(1);
  updateComicGate();
}

export function syncHeroSummary() {
  const nm = document.getElementById('heroName').value || 'Hero';
  document.getElementById('heroSummaryName')?.replaceChildren(nm);
  document.getElementById('heroFinalName')?.replaceChildren(nm);
}
