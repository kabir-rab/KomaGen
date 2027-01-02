import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { TEXT_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { ART_STYLES, GENRES } from './config.js';
import { state } from './state.js';
import { callGemini } from './api.js';
import { addLog } from './console.js';
import { escapeHtml } from './security.js';
import { castMember, linkRows, looksFromPicture, memberById, updateMember } from './castStore.js';
import { CHARACTER_ROLES, hasStoryDraft, roleOf, sceneKey, setStoryStep, storyCharacters, syncDraftFromInputs, updateComicGate } from './gates.js';

// Step 1 writes the storyline (title, synopsis, characters). Step 2, once confirmed, writes the scenes.

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const ROLE_LABELS = { villain: 'Villain', ally: 'Ally', other: 'Other' };

// A character may arrive as {name, role, description} or as a bare name.
const character = (value) => (typeof value === 'string'
  ? { name: value.trim(), role: 'other', description: '' }
  : { name: text(value?.name), role: roleOf(value?.role), description: text(value?.description) });

/** A storyline row of a character with a picture shows no looks box. The box keeps its text. */
export function showPictureLook(row, pictured) {
  row.querySelector('[data-field="description"]').classList.toggle('hidden', pictured);
  row.querySelector('[data-picture-look]').classList.toggle('hidden', !pictured);
}

export function renderCharacters(list) {
  const field = 'w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-[#7C5CFC]';
  linkRows(list);
  document.getElementById('draftCharacterList').innerHTML = list.map((c, i) => `
    <div data-character data-cast-id="${escapeHtml(c.id)}" class="rounded-xl border border-white/10 bg-black/20 p-2 space-y-1.5">
      <div class="flex gap-2">
        <input data-field="name" type="text" maxlength="40" value="${escapeHtml(c.name)}" placeholder="Name" aria-label="Character ${i + 1} name" class="${field} min-w-0 text-sm font-semibold" />
        <select data-field="role" aria-label="Character ${i + 1} role" class="bg-black/40 border border-white/10 rounded-lg px-1.5 text-xs text-white shrink-0 focus:outline-none focus:border-[#7C5CFC]">
          ${CHARACTER_ROLES.map((role) => `<option value="${role}"${role === roleOf(c.role) ? ' selected' : ''}>${ROLE_LABELS[role]}</option>`).join('')}
        </select>
        <button type="button" data-remove="${i}" aria-label="Remove character ${i + 1}" class="px-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs shrink-0">Remove</button>
      </div>
      <textarea data-field="description" rows="2" placeholder="Looks: hair, face, build, clothes, colours" aria-label="Character ${i + 1} description" class="${field} text-xs resize-none">${escapeHtml(c.description)}</textarea>
      <p data-picture-look class="hidden text-[11px] text-zinc-400">Their look comes from their picture.</p>
    </div>
  `).join('');
  document.querySelectorAll('#draftCharacterList [data-character]').forEach((row, i) => {
    showPictureLook(row, looksFromPicture(memberById(list[i].id) || castMember(list[i].name)));
  });
}

export function addCharacter() {
  if (!state.draftScript) return;
  syncDraftFromInputs();
  state.draftScript.characters.supporting.push({ name: '', role: 'other', description: '' });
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

const key = (name) => name.trim().toLowerCase();

// What the storyline request says about the characters the project already has.
function castBrief(members) {
  if (!members.length) return '';
  const given = members.map((c) => ({
    name: cleanPromptForSafety(c.name, 'Character name').cleaned,
    role: roleOf(c.role),
    // A picture decides their look, so what is written about them stays here.
    description: looksFromPicture(c) ? '' : cleanPromptForSafety(c.description || '', 'Character description').cleaned,
    ...(c.photo ? { hasPicture: true } : {}),
  }));
  return `\nThe project already has these supporting characters. Use these characters, with these exact names and roles: put every one of them in "supporting" with the description given, and add others only if the story needs them. Where "hasPicture" is true and the description is empty, their look comes from a picture, so leave it empty.
Project characters: ${JSON.stringify(given)}`;
}

// The writer must not put into words a look that a picture decides: the words would contradict it in the drawing.
function looksRule(members) {
  const names = members.filter((m) => m && (m.photo || (m.portrait && !m.description)))
    .map((m) => cleanPromptForSafety(m.name, 'Character name').cleaned);
  const others = names.length ? `, or of these characters, whose look comes from a picture: ${names.join(', ')}` : '';
  return `In the synopsis and in panel actions, do not describe the appearance (hair, face, build, clothes, colours) of the hero${others}.`;
}

// The model's characters with the project's cast in them. The cast's own name, role and description win.
function withCast(supporting, members) {
  const waiting = [...members];
  const take = (name) => {
    const at = waiting.findIndex((m) => key(m.name) === key(name) || key(cleanPromptForSafety(m.name, 'Character name').cleaned) === key(name));
    return at < 0 ? null : waiting.splice(at, 1)[0];
  };
  const row = (m, drafted = '') => {
    // A look is only made up for someone who has no picture to contradict.
    const description = m.description || (m.photo || m.portrait ? '' : drafted);
    if (description !== m.description) updateMember(m.id, { description });
    return { id: m.id, name: m.name.trim(), role: roleOf(m.role), description };
  };
  const listed = supporting.map((c) => {
    const member = take(c.name);
    return member ? row(member, c.description) : c;
  });
  return [...listed, ...waiting.map((m) => row(m))];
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
    // Anything still being typed on the storyline screen reaches the cast first.
    syncDraftFromInputs();
    const members = state.cast.filter((c) => c.name.trim() && key(c.name) !== key(nameCheck.name));

    const sys = `Output STRICT JSON only. Plan the storyline of a ${state.pageCount}-page manga starring ${nameCheck.name} (${state.hero?.description || 'Anime hero'}). ${brief()}
Give only the title, synopsis and characters. Do not write pages, panels or scenes yet.
Required JSON schema:
{
  "title": "Short Catchy Title",
  "synopsis": "2-3 sentence summary of the storyline",
  "characters": {"hero": {"name": "${nameCheck.name}", "description": "Short description"}, "supporting": [{"name": "...", "role": "villain | ally | other", "description": "Their look: hair, face, build, clothing, colours"}]}
}
Give each supporting character one role, and a short, concrete description of how they look, so that an artist can draw them the same way every time.
${looksRule(members)}${castBrief(members)}`;
    const parsed = await askForJson(`${sys}\n\nStory idea: ${safePrompt}`, 'Draft Storyline');
    const title = text(parsed.title) || 'Untitled Manga';
    const synopsis = text(parsed.synopsis) || safePrompt;
    const supporting = withCast([parsed.characters?.supporting || []].flat().map(character)
      .filter((c) => c.name && c.name.toLowerCase() !== nameCheck.name.toLowerCase()), members);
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
    const members = supporting.map((c) => memberById(c.id) || castMember(c.name));
    const cast = {
      hero: { name: hero.name, description: clean(hero.description, 'Hero description') },
      supporting: supporting.map((c, i) => ({
        name: clean(c.name, 'Character name'),
        role: roleOf(c.role),
        ...(looksFromPicture(members[i]) ? {} : { description: clean(c.description, 'Character description') }),
      }))
    };
    const sys = `Output STRICT JSON only. Create a ${state.pageCount}-page manga script starring ${cast.hero.name}. ${brief()}
The title, synopsis and characters below are confirmed. Use exactly these character names, never rename them, and add no other named characters.
In each panel's action, call every character who appears by name.
In each panel's "characters", list the exact names of the supporting characters visible in it, including any the text calls something else, such as "the dog" or "she". Leave out the hero. Use [] when none is visible.
${looksRule(members)}
Required JSON schema:
{
  "pages": [
{"page_number": 1, "layout": "...", "panels": [{"panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "...", "characters": ["..."]}]}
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
