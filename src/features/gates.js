import * as lucide from '../lib/icons.js';
import { state } from './state.js';
import { addLog } from './console.js';
import { sanitizeHeroName, scanTextSafety } from './safety.js';
import { renderScenePreview } from './comic.js';
import { applyRowEdits } from './castStore.js';

export function hasHeroBase() {
  return Boolean(state.hero?.image);
}

export const CHARACTER_ROLES = ['villain', 'ally', 'other'];

/** Anything that is not a known role, including none at all, is "other". */
export const roleOf = (value) => {
  const role = String(value || '').trim().toLowerCase();
  return CHARACTER_ROLES.includes(role) ? role : 'other';
};

/** Copies the step 2 fields into the draft. The fields are the truth, even when left empty. */
export function syncDraftFromInputs() {
  const draft = state.draftScript;
  if (!draft) return;
  const titleEl = document.getElementById('draftTitleInput');
  const synEl = document.getElementById('draftSynopsisInput');
  const list = document.getElementById('draftCharacterList');
  if (titleEl) draft.title = titleEl.value.trim();
  if (synEl) draft.synopsis = synEl.value.trim();
  if (list) {
    const before = draft.characters.supporting;
    draft.characters.supporting = [...list.querySelectorAll('[data-character]')].map((row) => ({
      ...(row.dataset.castId ? { id: row.dataset.castId } : {}),
      name: row.querySelector('[data-field="name"]').value.trim(),
      role: roleOf(row.querySelector('[data-field="role"]')?.value),
      description: row.querySelector('[data-field="description"]').value.trim()
    }));
    applyRowEdits(before, draft.characters.supporting);
  }
}

/** The cast as it would be sent now: the app's hero, then every supporting character with a name. */
export function storyCharacters() {
  const saved = state.draftScript?.characters;
  return {
    hero: {
      name: sanitizeHeroName(state.hero?.name || 'Hero').name,
      description: (state.hero?.description || saved?.hero?.description || 'Anime hero').trim()
    },
    supporting: (saved?.supporting || []).filter((c) => c.name)
  };
}

/** Everything the scenes are written from. Scenes made from a different value are stale. */
export function sceneKey() {
  syncDraftFromInputs();
  const { synopsis } = state.draftScript || {};
  const { hero, supporting } = storyCharacters();
  // The title is lettered by the app and a supporting character's looks only affect drawing, so neither
  // means writing the scenes again. Rows' ids change nothing in the story.
  const cast = { hero, supporting: supporting.map(({ name, role }) => ({ name, role })) };
  return JSON.stringify([synopsis, cast, state.pageCount, state.genreId, state.styleId, state.isRTL]);
}

/** True only when there are scenes and nothing they were written from has changed. */
export function hasStoryDraft() {
  if (!state.draftScript?.pages?.length) return false;
  return state.draftScript.scenesKey === sceneKey();
}

// comic.js asks this before drawing. Scenes are never made up here: they must exist and be current.
export function ensureDraftPages() {
  return hasStoryDraft();
}

/** Step 2's hero line, stale warning and button label. */
function updateStorylineStatus() {
  const draft = state.draftScript;
  const fresh = hasStoryDraft();
  const stale = Boolean(draft?.pages?.length) && !fresh;
  const hero = draft ? storyCharacters().hero : null;
  const nameEl = document.getElementById('draftHeroName');
  const descEl = document.getElementById('draftHeroDesc');
  if (nameEl) nameEl.textContent = hero?.name || '';
  if (descEl) descEl.textContent = hero?.description || '';
  document.getElementById('sceneStaleNote')?.classList.toggle('hidden', !stale);
  const btn = document.getElementById('createScenesBtn');
  if (btn && !btn.disabled) {
    btn.textContent = fresh ? 'View scenes →' : stale ? 'Confirm & recreate scenes →' : 'Confirm & create scenes →';
  }
}

export function updateComicGate() {
  const btn = document.getElementById('genComicBtn');
  const note = document.getElementById('comicGateNote');
  const text = document.getElementById('comicGateText');
  updateStorylineStatus();
  if (!btn || !note) return;
  const heroReady = hasHeroBase();
  const storyReady = hasStoryDraft();
  const canGenerate = heroReady && storyReady;
  btn.disabled = !canGenerate;
  if (!canGenerate) {
    const missing = [];
    if (!heroReady) missing.push('Hero character');
    if (!storyReady) missing.push('Story draft');
    const stale = Boolean(state.draftScript?.pages?.length) && !storyReady;
    if (text) {
      text.textContent = stale
        ? 'These scenes are out of date. Go back to 2. Storyline and recreate them.'
        : `Complete ${missing.join(' & ')} before generating the comic output.`;
    }
    document.getElementById('comicGateHeroBtn')?.classList.toggle('hidden', heroReady);
    note.classList.remove('hidden');
  } else {
    note.classList.add('hidden');
  }
}

export function hasValidHeroName() {
  const raw = (document.getElementById('heroName')?.value || '').trim();
  if (!raw) return false;
  return !scanTextSafety(raw).flagged;
}

export function canUnlockHeroStep2() {
  return hasHeroBase() && hasValidHeroName();
}


export function setStoryStep(n) {
  if (n > 1 && !state.draftScript) {
    addLog('warn', 'StoryFlow', 'Draft a storyline in Step 1 first.');
    updateComicGate();
    return;
  }
  syncDraftFromInputs();
  if (n === 3 && !hasStoryDraft()) {
    addLog('warn', 'StoryFlow', 'Create the scenes from your storyline first.');
    n = 2;
  }
  state.storyStep = n;
  [1, 2, 3].forEach(i => {
    document.getElementById('story-step-' + i).classList.toggle('hidden', i !== n);
    const btn = document.getElementById('storyStepBtn' + i);
    btn.className = i === n
      ? 'py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white'
      : 'py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white';
  });
  if (n === 3) renderScenePreview();
  updateComicGate();
}

export function refreshIcons() {
  if (lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
}
