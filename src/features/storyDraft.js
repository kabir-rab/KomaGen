import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { TEXT_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { ART_STYLES, GENRES } from './config.js';
import { state } from './state.js';
import { callGemini } from './api.js';
import { addLog } from './console.js';
import { escapeHtml } from './security.js';
import { hasStoryDraft, sceneKey, setStoryStep, storyCharacters, syncDraftFromInputs, updateComicGate } from './gates.js';

// Step 1 writes the storyline (title, synopsis, characters). Step 2, once confirmed, writes the scenes.

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// A character may arrive as {name, description} or as a bare name.
const character = (value) => (typeof value === 'string'
  ? { name: value.trim(), description: '' }
  : { name: text(value?.name), description: text(value?.description) });

function renderCharacters(list) {
  const field = 'w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-[#7C5CFC]';
  document.getElementById('draftCharacterList').innerHTML = list.map((c, i) => `
    <div data-character class="rounded-xl border border-white/10 bg-black/20 p-2 space-y-1.5">
      <div class="flex gap-2">
        <input data-field="name" type="text" maxlength="40" value="${escapeHtml(c.name)}" placeholder="Name" aria-label="Character ${i + 1} name" class="${field} text-sm font-semibold" />
        <button type="button" data-remove="${i}" aria-label="Remove character ${i + 1}" class="px-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs shrink-0">Remove</button>
      </div>
      <textarea data-field="description" rows="2" placeholder="Short description" aria-label="Character ${i + 1} description" class="${field} text-xs resize-none">${escapeHtml(c.description)}</textarea>
    </div>
  `).join('');
}

export function addCharacter() {
  if (!state.draftScript) return;
  syncDraftFromInputs();
  state.draftScript.characters.supporting.push({ name: '', description: '' });
  renderCharacters(state.draftScript.characters.supporting);
  updateComicGate();
}

export function removeCharacter(index) {
  if (!state.draftScript) return;
  syncDraftFromInputs();
  state.draftScript.characters.supporting.splice(index, 1);
  renderCharacters(state.draftScript.characters.supporting);
  updateComicGate();
}

// What both requests say about the comic being made.
function brief() {
  const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
  const genre = GENRES.find(g => g.id === state.genreId) || GENRES[0];
  return `Style: ${style.prompt}. Genre: ${genre.directive}. Flow: ${state.isRTL ? 'Right-to-Left' : 'Left-to-Right'}. ${TEXT_SAFETY_GUARD}`;
}

async function askForJson(prompt, label) {
  const res = await callGemini(state.textModel, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json' }
  }, label);
  return JSON.parse(res?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
}

// Runs one request with its button busy and the loader up.
async function busy(buttonId, busyText, loaderTitle, task) {
  const btn = document.getElementById(buttonId);
  const origText = btn.textContent;
  btn.textContent = busyText; btn.disabled = true;
  showLoaderOverlay(loaderTitle);
  try {
    await task();
  } catch (e) {
    addLog('error', 'Storyline', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
  } finally {
    hideLoaderOverlay();
    btn.textContent = origText; btn.disabled = false;
    updateComicGate();
  }
}

export async function draftStoryline() {
  const prompt = document.getElementById('storyPrompt').value.trim();
  if (!prompt) { addLog('warn', 'Story', 'Write a short plot first.'); return; }
  await busy('draftStoryBtn', 'Drafting storyline...', 'Drafting Storyline', async () => {
    const nameCheck = sanitizeHeroName(state.hero?.name || 'Hero');
    if (nameCheck.flagged) showSafetyBanner(nameCheck.reason);
    const safePrompt = cleanPromptForSafety(prompt, 'Story plot').cleaned;

    const sys = `Output STRICT JSON only. Plan the storyline of a ${state.pageCount}-page manga starring ${nameCheck.name} (${state.hero?.description || 'Anime hero'}). ${brief()}
Give only the title, synopsis and characters. Do not write pages, panels or scenes yet.
Required JSON schema:
{
  "title": "Short Catchy Title",
  "synopsis": "2-3 sentence summary of the storyline",
  "characters": {"hero": {"name": "${nameCheck.name}", "description": "Short description"}, "supporting": [{"name": "...", "description": "Short description"}]}
}`;
    const parsed = await askForJson(`${sys}\n\nStory idea: ${safePrompt}`, 'Draft Storyline');
    const title = text(parsed.title) || 'Untitled Manga';
    const synopsis = text(parsed.synopsis) || safePrompt;
    const supporting = [parsed.characters?.supporting || []].flat().map(character)
      .filter((c) => c.name && c.name.toLowerCase() !== nameCheck.name.toLowerCase());
    document.getElementById('draftTitleInput').value = title;
    document.getElementById('draftSynopsisInput').value = synopsis;
    renderCharacters(supporting);
    state.draftScript = { title, synopsis, characters: { hero: character(parsed.characters?.hero), supporting }, pages: [], scenesKey: null };
    document.getElementById('scenePreviewList').innerHTML = '';
    setStoryStep(2);
  });
}

export async function createScenes() {
  const draft = state.draftScript;
  if (!draft) return;
  // Nothing has changed since the scenes were written, so there is nothing to ask for.
  if (hasStoryDraft()) { setStoryStep(3); return; }
  syncDraftFromInputs();
  if (!draft.title || !draft.synopsis) {
    addLog('warn', 'Story', 'Give your comic a title and a storyline summary first.');
    document.getElementById(draft.title ? 'draftSynopsisInput' : 'draftTitleInput').focus();
    return;
  }
  await busy('createScenesBtn', 'Creating scenes...', 'Writing Scenes', async () => {
    const key = sceneKey();
    const clean = (value, label) => cleanPromptForSafety(value, label).cleaned;
    const { hero, supporting } = storyCharacters();
    const cast = {
      hero: { name: hero.name, description: clean(hero.description, 'Hero description') },
      supporting: supporting.map((c) => ({ name: clean(c.name, 'Character name'), description: clean(c.description, 'Character description') }))
    };
    const sys = `Output STRICT JSON only. Create a ${state.pageCount}-page manga script starring ${cast.hero.name}. ${brief()}
The title, synopsis and characters below are confirmed. Use exactly these character names, never rename them, and add no other named characters.
Required JSON schema:
{
  "pages": [
{"page_number": 1, "layout": "...", "panels": [{"panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "..."}]}
  ]
}`;
    const story = { title: clean(draft.title, 'Comic title'), synopsis: clean(draft.synopsis, 'Storyline'), characters: cast };
    const parsed = await askForJson(`${sys}\n\nConfirmed storyline: ${JSON.stringify(story)}`, 'Create Scenes');
    const pages = Array.isArray(parsed.pages) ? parsed.pages.filter((p) => p?.panels?.length) : [];
    if (!pages.length) throw new Error('No scenes came back. Try again.');
    // The story may have been reset while waiting.
    if (state.draftScript !== draft) return;
    draft.pages = pages;
    draft.scenesKey = key;
    setStoryStep(3);
  });
}
