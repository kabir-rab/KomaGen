// Everyone who can be put on a page or the title page: the storyline's characters, then the rest of the project's cast.
import { castMember, memberById } from './castStore.js';
import { state } from './state.js';

const key = (name) => String(name || '').trim().toLowerCase();

// “+ New character” on the storyline screen: whoever joins the cast before the user is back is in the story.
let awaiting = null;

/** Call before opening the editor on a new character. state.addNextCastToStory marks that one is expected. */
export function expectNewCharacter() {
  if (!state.draftScript) return;
  state.addNextCastToStory = true;
  awaiting = { draft: state.draftScript, known: new Set(state.cast.map((c) => c.id)) };
}

/** Puts the expected character into the story. Called once the story is on show again. */
export function includeNewCharacters() {
  if (!state.addNextCastToStory) return;
  state.addNextCastToStory = false;
  // Another project or a new draft since then: they were not meant for this one.
  if (awaiting?.draft !== state.draftScript) return;
  const rows = state.draftScript.characters.supporting;
  for (const m of state.cast) {
    const name = m.name?.trim();
    if (!name || awaiting.known.has(m.id) || rows.some((r) => r.id === m.id)) continue;
    rows.push({ id: m.id, name, written: name, role: m.role || 'other', description: m.description || '' });
  }
  awaiting = null;
}

export function roster() {
  const rows = (state.draftScript?.characters?.supporting || []).filter((c) => c.name);
  const taken = new Set(rows.flatMap((c) => [c.id, memberById(c.id)?.id, castMember(c.name)?.id]).filter(Boolean));
  const names = new Set([...rows.map((c) => key(c.name)), key(state.hero?.name)]);
  const others = (state.cast || [])
    .filter((m) => m.name?.trim() && !taken.has(m.id) && !names.has(key(m.name)))
    .map((m) => ({ id: m.id, name: m.name.trim(), role: m.role, description: m.description || '' }));
  return [...rows, ...others];
}

/** Who the title page shows beside the hero: the user's ticks (draftScript.cover.who), or else the first villain. */
export function coverCharacters() {
  const all = roster();
  const who = state.draftScript?.cover?.who;
  if (Array.isArray(who)) return all.filter((c) => who.includes(c.id));
  return all.filter((c) => c.role === 'villain').slice(0, 1);
}
