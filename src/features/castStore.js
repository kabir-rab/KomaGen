// The open project's supporting characters (state.cast), and how they stay in step with the rows of the
// storyline. A row and its cast member share an id, so that a rename does not lose their pictures.
import { state } from './state.js';

const key = (name) => String(name || '').trim().toLowerCase();

export const castMember = (name) => state.cast.find((c) => key(c.name) === key(name));
export const memberById = (id) => state.cast.find((c) => c.id === id);

export const savedPortrait = (name) => castMember(name)?.portrait || null;

/** What a portrait is drawn from. The name is not part of it. */
const lookOf = (c) => JSON.stringify([
  (c.description || '').trim(),
  c.photo ? `${c.photo.length}:${c.photo.slice(-64)}` : null,
  c.photo ? c.keepLikeness !== false : null,
  state.styleId,
]);

export const isOutdated = (c) => Boolean(c?.portrait && c.portraitLook && c.portraitLook !== lookOf(c));

export function addMember(fields) {
  const member = { id: crypto.randomUUID(), name: '', role: 'other', description: '', photo: null, portrait: null, keepLikeness: true, ...fields };
  if (member.portrait) member.portraitLook = lookOf(member);
  state.cast = [...state.cast, member];
  return member;
}

export function updateMember(id, changes) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    // A portrait with no record of its look was drawn from what is there before this change.
    const next = { ...c, ...(c.portrait && !c.portraitLook ? { portraitLook: lookOf(c) } : {}), ...changes };
    if (changes.portrait) next.portraitLook = lookOf(next);
    return next;
  });
}

export function removeMember(id) {
  state.cast = state.cast.filter((c) => c.id !== id);
}

/** Saves a portrait that was drawn while making a comic. */
export function keepPortrait({ id, name, role, description }, portrait) {
  const known = memberById(id) || castMember(name);
  if (known) updateMember(known.id, { portrait });
  else addMember({ ...(id ? { id } : {}), name, role, description, portrait });
}

/** Gives every storyline row an id: that of the cast member with its name, if there is one. Changes the rows. */
export function linkRows(rows) {
  const used = new Set(rows.map((row) => row.id).filter(Boolean));
  for (const row of rows) {
    if (row.id) continue;
    const known = castMember(row.name);
    row.id = known && !used.has(known.id) ? known.id : crypto.randomUUID();
    used.add(row.id);
  }
}

/** Copies what was changed in the storyline rows to the cast. A name being retyped is never cleared. */
export function applyRowEdits(before, after) {
  for (const row of after) {
    const old = row.id && before.find((r) => r.id === row.id);
    if (!old || !memberById(row.id)) continue;
    const changes = Object.fromEntries(['name', 'role', 'description']
      .filter((field) => row[field] !== old[field] && (field !== 'name' || row.name))
      .map((field) => [field, row[field]]));
    if (Object.keys(changes).length) updateMember(row.id, changes);
  }
}
