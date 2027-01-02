// Everyone who can be put on a page or the title page: the storyline's characters, then the rest of the project's cast.
import { castMember, memberById } from './castStore.js';
import { state } from './state.js';

const key = (name) => String(name || '').trim().toLowerCase();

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
