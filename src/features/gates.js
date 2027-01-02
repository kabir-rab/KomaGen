import * as lucide from '../lib/icons.js';
import { state } from './state.js';
import { addLog } from './console.js';
import { sanitizeHeroName, scanTextSafety } from './safety.js';
import { renderScenePreview } from './comic.js';
import { followRenames, refreshRows } from './castStore.js';
import { renderStoryCards } from './storyDraft.js';
import { includeNewCharacters } from './roster.js';

export function hasHeroBase() {
  return Boolean(state.hero?.image);
}

export const CHARACTER_ROLES = ['villain', 'ally', 'other'];

/** Anything that is not a known role, including none at all, is "other". */
export const roleOf = (value) => {
  const role = String(value || '').trim().toLowerCase();
  return CHARACTER_ROLES.includes(role) ? role : 'other';
};

// What the scenes are written from, with every character under the name the story's text uses. Looks, the art
// style and the reading direction are not part of it: they only affect drawing, so changing them never means
// writing the scenes again.
function keyOf(draft) {
  const supporting = (draft?.characters?.supporting || [])
    .map((c) => ({ name: c.written || c.name, role: c.role }))
    .filter((c) => c.name);
  const cast = { hero: { name: sanitizeHeroName(state.hero?.name || 'Hero').name }, supporting };
  return JSON.stringify([draft?.synopsis, cast, state.pageCount, state.genreId]);
}

// Keys saved earlier also held the hero's description, and ended with the art style and reading direction.
// Those two are dropped only while they match: scenes that were out of date because of them stay so.
function upgradeKey(draft) {
  if (!draft.scenesKey) return;
  const parts = JSON.parse(draft.scenesKey);
  delete parts[1].hero.description;
  if (parts.length === 6 && parts[4] === state.styleId && parts[5] === state.isRTL) parts.length = 4;
  draft.scenesKey = JSON.stringify(parts);
}

const onStoryScreen = () => document.getElementById('tab-create')?.classList.contains('hidden') === false;

// Names changed on the Cast screen reach the story's text once the story is on show again, not while they are
// still being typed. Scenes that were current stay so, as their text is changed with them.
function applyRenames(draft) {
  const rows = draft.characters.supporting;
  const renames = rows.filter((r) => r.name && r.written && r.written !== r.name).map((r) => ({ from: r.written, to: r.name, row: r }));
  if (!renames.length) return;
  const current = draft.scenesKey === keyOf(draft);
  const others = [state.hero?.name, ...state.cast.map((c) => c.name.trim())]
    .filter((name) => name && !renames.some((r) => r.to === name));
  followRenames(draft, renames, others);
  for (const { row, to } of renames) row.written = to;
  if (current) draft.scenesKey = keyOf(draft);
  for (const [id, value] of [['draftTitleInput', draft.title], ['draftSynopsisInput', draft.synopsis]]) {
    const el = document.getElementById(id);
    if (el) el.value = value || '';
  }
}

/** Copies the typed title and synopsis into the draft, and brings its characters up to date with the cast. */
export function syncDraftFromInputs() {
  const draft = state.draftScript;
  if (!draft) return;
  const titleEl = document.getElementById('draftTitleInput');
  const synEl = document.getElementById('draftSynopsisInput');
  // The fields are the truth, even when left empty.
  if (titleEl) draft.title = titleEl.value.trim();
  if (synEl) draft.synopsis = synEl.value.trim();
  upgradeKey(draft);
  draft.characters.supporting = refreshRows(draft.characters.supporting);
  if (!onStoryScreen()) return;
  includeNewCharacters();
  applyRenames(draft);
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
  return keyOf(state.draftScript);
}

/** True only when there are scenes and nothing they were written from has changed. */
export function hasStoryDraft() {
  if (!state.draftScript?.pages?.length) return false;
  // The key first, as taking it brings a saved one up to date.
  const key = sceneKey();
  return state.draftScript.scenesKey === key;
}

// comic.js asks this before drawing. Scenes are never made up here: they must exist and be current.
export function ensureDraftPages() {
  return hasStoryDraft();
}

/** Step 2's characters, stale warning and button label. */
function updateStorylineStatus() {
  syncDraftFromInputs();
  renderStoryCards();
  const draft = state.draftScript;
  const fresh = hasStoryDraft();
  const stale = Boolean(draft?.pages?.length) && !fresh;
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
