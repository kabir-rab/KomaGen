// Projects: each is a saved copy of the hero and story screens, its cast and its comic versions.
// They live in their own database, so that earlier versions of the app keep working with their data
// (comics stay in the old 'stories' key, and the old 'hero' key is copied from, never written).
import { state } from './state.js';
import { addLog } from './console.js';
import { idbGet, idbSet } from './storage.js';
import { syncDraftFromInputs, setStoryStep, updateComicGate } from './gates.js';
import { renderHero, resetHeroPicks, setHeroStep } from './avatar.js';
import { clearHero } from './heroReset.js';
import { clearStory } from './reset.js';
import { renderCharacters } from './storyDraft.js';
import { renderSelectors, syncRtlUI } from './settings.js';
import { renderScenePreview } from './comic.js';
import { switchTab } from './ui.js';
import { RESET_EVENT } from './uiEvents.js';

const DB = 'komagen_projects';
const STORE = 'projects';
const MIGRATED = 'komagen_projects_migrated';

function run(mode, work) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

// ---- Pictures are stored as files (Blobs), about a quarter smaller than text. In memory they stay data URLs.
function toBlob(url) {
  const [head, body] = url.split(',');
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: head.slice(5).split(';')[0] });
}
const toUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});
function pack(value) {
  if (typeof value === 'string') return /^data:image\/[^,]*;base64,/.test(value) ? toBlob(value) : value;
  if (Array.isArray(value)) return value.map(pack);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pack(v)]));
  return value;
}
async function unpack(value) {
  if (value instanceof Blob) return toUrl(value);
  if (Array.isArray(value)) return Promise.all(value.map(unpack));
  if (value && typeof value === 'object') {
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await unpack(v)])));
  }
  return value;
}
const sizeOf = (value) => {
  if (value instanceof Blob) return value.size;
  if (typeof value === 'string') return value.length;
  if (value && typeof value === 'object') return Object.values(value).reduce((n, v) => n + sizeOf(v), 0);
  return 0;
};

// ---- Change notices for React
let revision = 0;
const listeners = new Set();
export const subscribeProjects = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const projectsRevision = () => revision;
export const notifyProjects = () => { revision += 1; listeners.forEach((fn) => fn()); };

export async function getProject(id) {
  const record = await run('readonly', (s) => s.get(id));
  return record ? unpack(record) : null;
}

async function put(record) {
  await run('readwrite', (s) => s.put(pack(record)));
  notifyProjects();
}

const newRecord = (data = null, name = '') => ({
  id: crypto.randomUUID(), customName: name, createdAt: Date.now(), updatedAt: Date.now(), data, comics: [],
});

export function projectName(record) {
  const d = record?.data;
  const hero = d?.hero?.name || d?.nameInput;
  return record?.customName || d?.draft?.title || (hero ? `${hero}'s project` : 'Untitled project');
}

/** What the list shows, newest first. */
export async function listProjects() {
  const records = await run('readonly', (s) => s.getAll());
  return Promise.all(records.sort((a, b) => b.updatedAt - a.updatedAt).map(async (r) => {
    const d = r.data || {};
    const thumb = d.hero?.image || d.hero?.originalImage;
    return {
      id: r.id,
      name: projectName(r),
      updatedAt: r.updatedAt,
      thumb: thumb ? await unpack(thumb) : null,
      heroName: d.hero?.name || d.nameInput || '',
      heroStep: d.heroStep || 1,
      hasHero: Boolean(d.hero?.image),
      pages: d.draft?.pages?.length || 0,
      comics: (r.comics || []).filter((c) => state.stories.some((s) => s.id === c.storyId)).length,
      bytes: sizeOf(r),
    };
  }));
}

// ---- The open project
const value = (id) => document.getElementById(id)?.value || '';

function capture() {
  if (state.draftScript) syncDraftFromInputs();
  return {
    hero: state.hero, heroHistory: state.heroHistory, nameInput: value('heroName'), descInput: value('heroDesc'),
    heroStep: state.heroStep, heroCreationMode: state.heroCreationMode, heroTraits: state.heroTraits,
    keepRealistic: state.keepRealistic,
    prompt: value('storyPrompt'), genreId: state.genreId, styleId: state.styleId,
    pageCount: state.pageCount, isRTL: state.isRTL, draft: state.draftScript, storyStep: state.storyStep,
    cast: state.cast,
  };
}

const hasContent = (d) => Boolean(d.nameInput || d.descInput || d.hero?.image || d.hero?.originalImage || d.prompt || d.draft || d.cast?.length);

// Long strings are pictures: their length and end are enough to tell them apart.
// The hero's step is left out: merely looking at a project must not move it up the list.
const signature = (d) => JSON.stringify(d, (key, v) => {
  if (key === 'heroStep') return undefined;
  return typeof v === 'string' && v.length > 2000 ? `${v.length}:${v.slice(-64)}` : v;
});

let current = null; // the open project's record, unpacked
let lastSignature = '';
let paused = false;
let queue = Promise.resolve(true);

/** The open project's record as last saved, or null if none has been written yet. */
export const openRecord = () => current;

/** Writes the screens into the open project, starting one if there is something to keep. Resolves false if it failed. */
export function saveActive() {
  queue = queue.then(async () => {
    if (paused || !state.ready) return true;
    const data = capture();
    if (!current && !hasContent(data)) return true;
    const sig = signature(data) + JSON.stringify([state.comics, current?.customName]);
    if (current && sig === lastSignature) return true;
    const record = current || newRecord();
    const before = record.data?.hero?.originalImage;
    const next = { ...record, data: structuredClone(data), comics: structuredClone(state.comics), updatedAt: Date.now() };
    await run('readwrite', (s) => s.put(pack(next)));
    current = next;
    state.projectId = next.id;
    lastSignature = sig;
    // Only now, so that what is drawn again reads the record just saved.
    notifyProjects();
    // A photo the user removed must not linger in the copy kept for older versions.
    if (before && data.hero?.originalImage !== before) await purgeLegacyPhoto(before);
    return true;
  }).catch((e) => {
    addLog('warn', 'Storage', 'The project could not be saved: ' + e.message);
    return false;
  });
  return queue;
}

export async function purgeLegacyPhoto(url) {
  try {
    const legacy = await idbGet('hero');
    if (legacy?.originalImage === url) await idbSet('hero', { ...legacy, originalImage: null });
  } catch (e) {
    addLog('warn', 'Storage', 'An older copy of the photo could not be removed: ' + e.message);
  }
}

async function clearWorking() {
  paused = true;
  try {
    // A save already being written would otherwise reopen the project once it finished.
    await queue;
    current = null;
    lastSignature = '';
    state.projectId = null;
    state.cast = [];
    state.comics = [];
    await clearHero();
    clearStory();
  } finally {
    paused = false;
  }
}

function show(data) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  state.hero = data.hero || null;
  state.heroHistory = data.heroHistory || [];
  state.heroHasGenerated = Boolean(data.hero?.image);
  state.heroCreationMode = data.heroCreationMode || 'photo';
  if (data.heroTraits) state.heroTraits = data.heroTraits;
  state.keepRealistic = data.keepRealistic !== false;
  set('heroName', data.nameInput || data.hero?.name);
  set('heroDesc', data.descInput ?? data.hero?.description);
  resetHeroPicks();
  setHeroStep(data.heroStep || (data.hero?.image ? 4 : 1));
  renderHero();

  state.genreId = data.genreId || 'action';
  state.styleId = data.styleId || 'shonen';
  state.pageCount = data.pageCount || 2;
  state.isRTL = Boolean(data.isRTL);
  state.draftScript = data.draft || null;
  state.cast = data.cast || [];
  syncRtlUI();
  renderSelectors();
  set('styleSelect', state.styleId);
  set('storyPrompt', data.prompt);
  if (state.draftScript) {
    set('draftTitleInput', state.draftScript.title);
    set('draftSynopsisInput', state.draftScript.synopsis);
    renderCharacters(state.draftScript.characters.supporting);
    if (state.draftScript.pages?.length) renderScenePreview();
  }
  setStoryStep(state.draftScript ? data.storyStep || 2 : 1);
  updateComicGate();
  // Components with their own copy of a setting (the realism switch) read it again.
  window.dispatchEvent(new Event(RESET_EVENT));
}

export async function openProject(id) {
  if (!(await saveActive())) return;
  const record = await getProject(id);
  if (!record) return;
  await clearWorking();
  paused = true;
  try {
    state.comics = structuredClone(record.comics || []);
    state.projectId = id;
    // A copy: the screens change these objects, and the record must keep what was last saved.
    if (record.data) show(structuredClone(record.data));
    current = record;
    lastSignature = record.data ? signature(capture()) + JSON.stringify([state.comics, record.customName]) : '';
  } finally {
    paused = false;
  }
  notifyProjects();
  switchTab('projects');
}

/** Saves and shuts the open project, leaving the hero and story screens blank. */
export async function closeProject() {
  const saved = await saveActive();
  // Never clear screens whose contents could not be stored.
  if (!saved) return false;
  // A project nothing was put into is not worth keeping in the list.
  const empty = current && !current.customName && !current.comics?.length && !(current.data && hasContent(current.data));
  const emptyId = empty ? current.id : null;
  await clearWorking();
  if (emptyId) await run('readwrite', (s) => s.delete(emptyId));
  notifyProjects();
  return true;
}

export async function newProject() {
  if (!(await closeProject())) return;
  const record = newRecord();
  await put(record);
  current = record;
  state.projectId = record.id;
  notifyProjects();
  navigator.storage?.persist?.().catch(() => {});
  switchTab('hero');
}

export async function deleteProject(id) {
  const record = await getProject(id);
  if (state.projectId === id) await clearWorking();
  await run('readwrite', (s) => s.delete(id));
  if (record?.data?.hero?.originalImage) await purgeLegacyPhoto(record.data.hero.originalImage);
  notifyProjects();
}

/** Gives a project a name of the user's own; an empty one returns it to the automatic name. Without an id, names the open screens' project. */
export async function renameProject(id, name) {
  const clean = String(name || '').replace(/[<>]/g, '').trim().slice(0, 60);
  if (!id || (state.projectId === id && current)) {
    // In the save queue, so that a save already being written cannot undo the name.
    queue = queue.then(() => {
      if (current) current = { ...current, customName: clean };
      // Nothing saved yet: a name is reason enough to start the project.
      else if (clean) current = newRecord(null, clean);
      return true;
    });
    await saveActive();
    return;
  }
  const record = await getProject(id);
  if (record) await put({ ...record, customName: clean });
}

export async function duplicateProject(id) {
  await saveActive();
  const record = await getProject(id);
  if (record) await put({ ...newRecord(record.data, `${projectName(record)} copy`.slice(0, 60)) });
}

/** Marks a new comic as a version of the open project. Call before saving it to the Library. */
export async function tagStory(story) {
  await saveActive();
  story.id = crypto.randomUUID();
  if (state.projectId) {
    story.projectId = state.projectId;
    story.version = Math.max(0, ...state.comics.map((c) => c.version)) + 1;
  }
}

/** Records a comic that has been saved. `meta` is whatever is needed to redraw it later. */
export async function addComic(story, meta = {}) {
  if (!story.projectId) return;
  state.comics = [...state.comics, { ...meta, storyId: story.id, version: story.version, at: Date.now() }];
  await saveActive();
}

/** Once at start: a hero saved by an earlier version becomes the first project. The old copy is left alone. */
async function migrate() {
  if (localStorage.getItem(MIGRATED)) return;
  const hero = await idbGet('hero');
  if (hero?.image || hero?.originalImage || hero?.name) {
    await put(newRecord({
      hero, nameInput: hero.name || '', descInput: hero.description || '', heroStep: hero.image ? 4 : 1,
      keepRealistic: hero.keepRealistic !== false, cast: [],
    }));
  }
  localStorage.setItem(MIGRATED, '1');
}

export async function initProjects() {
  try {
    await migrate();
  } catch (e) {
    addLog('warn', 'Storage', 'Your earlier hero could not be copied into a project: ' + e.message);
  }
  state.ready = true;
  notifyProjects();
  setInterval(saveActive, 1000);
  window.addEventListener('pagehide', saveActive);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveActive(); });
}
