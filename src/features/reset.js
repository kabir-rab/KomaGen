import { confirmAction, renderSelectors, syncRtlUI } from './settings.js';
import { state } from './state.js';
import { setStoryStep, updateComicGate } from './gates.js';
import { addLog } from './console.js';

export async function resetStory() {
  const ok = await confirmAction(
    'Reset Story',
    'This will clear your plot, drafted storyline, and scene preview. Continue?',
    'Reset Story'
  );
  if (!ok) return;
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
  const styleSel = document.getElementById('styleSelect');

  if (promptEl) promptEl.value = '';
  if (titleEl) titleEl.value = '';
  if (synEl) synEl.value = '';
  if (sceneList) sceneList.innerHTML = '';
  if (safetyNote) safetyNote.classList.add('hidden');
  if (styleSel) styleSel.value = 'shonen';

  syncRtlUI();

  renderSelectors();
  setStoryStep(1);
  updateComicGate();
  addLog('info', 'StoryStudio', 'Story draft, plot, and scene preview reset.');
}

export function syncHeroSummary() {
  const nm = document.getElementById('heroName').value || 'Hero';
  document.getElementById('heroSummaryName')?.replaceChildren(nm);
  document.getElementById('heroFinalName')?.replaceChildren(nm);
}
