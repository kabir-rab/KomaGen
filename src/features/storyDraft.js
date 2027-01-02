import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { TEXT_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { ART_STYLES, GENRES } from './config.js';
import { state } from './state.js';
import { callGemini } from './api.js';
import { addLog } from './console.js';
import { escapeHtml } from './security.js';
import { addStoryMember, castMember, isLocked, isNewFromStory, looksFromPicture, memberById, removeMember, updateMember } from './castStore.js';
import { editCharacter, editHero, newCharacter } from './editLink.js';
import { expectNewCharacter } from './roster.js';
import { confirmAction } from './settings.js';
import { hasStoryDraft, roleOf, sceneKey, setStoryStep, storyCharacters, syncDraftFromInputs, updateComicGate } from './gates.js';

// Step 1 writes the storyline (title, synopsis, characters). Step 2, once confirmed, writes the scenes.

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const ROLE_LABELS = { villain: 'Villain', ally: 'Ally', other: 'Other' };

// A character may arrive as {name, role, description} or as a bare name.
const character = (value) => (typeof value === 'string'
  ? { name: value.trim(), role: 'other', description: '' }
  : { name: text(value?.name), role: roleOf(value?.role), description: text(value?.description) });

// ---- Step 2's cards. Nothing is typed on them: a character is edited on their own screen.

const BADGE = 'shrink-0 text-[10px] px-1.5 py-0.5 rounded border';

// Where a character's look comes from, in one line.
function lookLine(member) {
  const changed = (member.changes || []).map((text) => ` · ${text}`).join('');
  if (member.photo) return `${isLocked(member) ? 'Real likeness from picture' : 'From picture'}${changed}`;
  const description = (member.description || '').trim();
  if (!description) return `No description yet${changed}`;
  const source = member.fromStory?.description === member.description ? 'From the story' : 'Your description';
  return `${source}: ${description}${changed}`;
}

function heroLine() {
  const hero = state.hero;
  const changed = Object.values(hero?.changes || {}).flat().filter((v) => typeof v === 'string' && v).map((text) => ` · ${text}`).join('');
  if (hero?.originalImage) return `${hero.keepRealistic ? 'Real likeness from picture' : 'From picture'}${changed}`;
  return `Your description: ${storyCharacters().hero.description}${changed}`;
}

// A portrait, else a picture, else an initial. Returns the box; the picture is set afterwards.
const face = (name, src) => (src
  ? '<img alt="" class="w-full h-full object-cover" />'
  : escapeHtml([...String(name || '').trim()][0]?.toUpperCase() || '?'));

const card = (member) => `
  <div data-character data-cast-id="${escapeHtml(member.id)}" class="rounded-xl border border-white/10 bg-black/20 overflow-hidden">
    <button type="button" data-edit-member class="w-full min-h-[64px] flex items-center gap-3 p-2 text-left hover:bg-white/5">
      <span data-face aria-hidden="true" class="w-14 h-14 shrink-0 rounded-xl border border-white/10 overflow-hidden bg-black/40 flex items-center justify-center text-lg font-semibold text-zinc-500">${face(member.name, member.portrait || member.photo)}</span>
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-center gap-1.5">
          <span data-name class="min-w-0 break-words text-sm font-semibold text-white">${escapeHtml(member.name || 'Unnamed character')}</span>
          <span data-role class="${BADGE} border-[#7C5CFC]/30 bg-[#7C5CFC]/15 text-[#d8b4fe]">${ROLE_LABELS[roleOf(member.role)]}</span>
          ${isNewFromStory(member) ? `<span data-new class="${BADGE} border-amber-400/40 bg-amber-400/20 text-amber-200 font-semibold">New</span>` : ''}
        </span>
        <span data-look class="mt-0.5 line-clamp-3 break-words text-[11px] text-zinc-400">${escapeHtml(lookLine(member))}</span>
      </span>
      <span aria-hidden="true" class="pr-1 text-zinc-500">›</span>
    </button>
    <button type="button" data-remove-member class="w-full min-h-[44px] border-t border-white/5 text-[11px] text-rose-300 hover:bg-rose-500/10">Remove from story</button>
  </div>`;

// “+ Add from Cast” is open.
let picking = false;

function picker(rows) {
  const inStory = new Set(rows.map((r) => r.id));
  const others = state.cast.filter((m) => m.name.trim() && !inStory.has(m.id));
  if (!others.length) return '<p class="text-[11px] text-zinc-500">Everyone in your Cast is in this story.</p>';
  return `<div role="group" aria-label="Add from Cast" class="flex flex-wrap gap-1.5">${others.map((m) => `
    <button type="button" data-add-member="${escapeHtml(m.id)}" class="min-h-[44px] max-w-full break-words rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 text-xs text-white">${escapeHtml(m.name.trim())}</button>`).join('')}
  </div>`;
}

// Draws into `box` only when something it shows has changed, so that a tap is not lost to a redraw.
function fill(box, html, pictures) {
  const shown = JSON.stringify([html, pictures.map((p) => p && `${p.length}:${p.slice(-64)}`)]);
  if (box.dataset.shown === shown && box.childNodes.length) return;
  box.dataset.shown = shown;
  box.innerHTML = html;
  // Set afterwards, so that whole pictures are not written into the markup.
  const sources = pictures.filter(Boolean);
  box.querySelectorAll('img').forEach((img, i) => { img.src = sources[i]; });
}

/** Draws the hero's card and one for each supporting character, as the draft and cast are now. */
export function renderStoryCards() {
  const list = document.getElementById('draftCharacterList');
  if (!list) return;
  const draft = state.draftScript;
  const heroName = document.getElementById('draftHeroName');
  const heroDesc = document.getElementById('draftHeroDesc');
  const heroFace = document.getElementById('draftHeroFace');
  const options = document.getElementById('castPicker');
  if (!draft) {
    picking = false;
    for (const el of [list, heroName, heroDesc, heroFace, options]) el?.replaceChildren();
    return;
  }
  const name = storyCharacters().hero.name;
  if (heroName) heroName.textContent = name;
  if (heroDesc) heroDesc.textContent = heroLine();
  if (heroFace) fill(heroFace, face(name, state.hero?.image), [state.hero?.image || null]);
  const members = draft.characters.supporting.map((row) => memberById(row.id)).filter(Boolean);
  fill(list, members.map(card).join(''), members.map((m) => m.portrait || m.photo || null));
  if (options) fill(options, picking ? picker(draft.characters.supporting) : '', []);
  document.getElementById('addFromCastBtn')?.setAttribute('aria-expanded', String(picking));
}

/** Brings the cards up to date after the draft's characters or the cast were changed elsewhere. */
export function renderCharacters() {
  syncDraftFromInputs();
  renderStoryCards();
}

/** Takes the character out of the story. They stay in the Cast, and a new draft leaves them out. */
export function removeFromStory(id) {
  const draft = state.draftScript;
  if (!draft) return;
  draft.characters.supporting = draft.characters.supporting.filter((r) => r.id !== id);
  draft.removed = [...new Set([...(draft.removed || []), id])];
  updateComicGate();
}

export function addFromCast(id) {
  const draft = state.draftScript;
  const member = memberById(id);
  if (!draft || !member || draft.characters.supporting.some((r) => r.id === id)) return;
  const name = member.name.trim();
  draft.characters.supporting.push({ id, name, written: name, role: roleOf(member.role), description: member.description || '' });
  draft.removed = (draft.removed || []).filter((other) => other !== id);
  picking = false;
  updateComicGate();
}

/** A tap anywhere among the step 2 characters. */
export function onStoryCharactersClick(event) {
  const button = event.target.closest('button');
  if (!button || !state.draftScript) return;
  const id = button.closest('[data-cast-id]')?.dataset.castId;
  if (button.matches('[data-edit-hero]')) editHero();
  else if (button.matches('[data-edit-member]')) editCharacter(id);
  else if (button.matches('[data-remove-member]')) removeFromStory(id);
  else if (button.matches('[data-add-member]')) addFromCast(button.dataset.addMember);
  else if (button.id === 'addFromCastBtn') { picking = !picking; renderStoryCards(); }
  else if (button.id === 'newStoryCharacterBtn') {
    picking = false;
    expectNewCharacter();
    newCharacter();
  }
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

// The model's characters with the project's cast in them. Whoever is in the cast keeps the cast's name, role,
// description and picture; the rest join it, marked as new.
function withCast(supporting, members, disposable) {
  const waiting = [...members];
  const take = (name) => {
    const at = waiting.findIndex((m) => key(m.name) === key(name) || key(cleanPromptForSafety(m.name, 'Character name').cleaned) === key(name));
    return at < 0 ? null : waiting.splice(at, 1)[0];
  };
  const unused = new Set(disposable);
  const rows = [];
  const add = (m) => {
    if (rows.some((r) => r.id === m.id)) return;
    const name = m.name.trim();
    rows.push({ id: m.id, name, written: name, role: roleOf(m.role), description: m.description || '' });
  };
  for (const c of supporting) {
    const member = take(c.name) || castMember(c.name);
    if (!member) {
      add(addStoryMember({ name: c.name, role: c.role, description: c.description }));
    } else if (unused.delete(member.id)) {
      // Made up by an earlier draft and never touched: this draft describes them afresh.
      const fresh = { name: member.name, role: c.role, description: c.description };
      updateMember(member.id, { ...fresh, fromStory: fresh });
      add(memberById(member.id));
    } else {
      add(member);
    }
  }
  waiting.forEach(add);
  // The others an earlier draft made up, and nobody has touched, were that draft's alone.
  for (const id of unused) removeMember(id);
  return rows;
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
    const removed = state.draftScript?.removed || [];
    const others = state.cast.filter((c) => c.name.trim() && key(c.name) !== key(nameCheck.name) && !removed.includes(c.id));
    const members = others.filter((c) => !isNewFromStory(c));
    const disposable = others.filter(isNewFromStory).map((c) => c.id);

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
      .filter((c) => c.name && c.name.toLowerCase() !== nameCheck.name.toLowerCase()), members, disposable);
    document.getElementById('draftTitleInput').value = title;
    document.getElementById('draftSynopsisInput').value = synopsis;
    const kept = removed.filter((id) => !supporting.some((r) => r.id === id));
    state.draftScript = { title, synopsis, characters: { hero: character(parsed.characters?.hero), supporting }, pages: [], scenesKey: null, removed: kept };
    picking = false;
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
  if (draft.pages?.length) {
    const ok = await confirmAction('Recreate scenes', 'New scenes will replace the ones you have. Any edits you made to the pages will be lost.', 'Recreate scenes');
    if (!ok || state.draftScript !== draft) return;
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
