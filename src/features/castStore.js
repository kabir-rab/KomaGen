// The open project's supporting characters (state.cast), and how they stay in step with the rows of the
// storyline. A row and its cast member share an id, so that a rename does not lose their pictures.
import { state } from './state.js';

const key = (name) => String(name || '').trim().toLowerCase();

export const castMember = (name) => state.cast.find((c) => key(c.name) === key(name));
export const memberById = (id) => state.cast.find((c) => c.id === id);

export const savedPortrait = (name) => castMember(name)?.portrait || null;

/** True when the character's own picture decides how they look. */
export const isLocked = (c) => Boolean(c?.photo && c.keepLikeness !== false);

/** True when their look comes from an uploaded picture: what is written about them is then kept, but never sent. */
export const looksFromPicture = (c) => Boolean(c?.photo);

const MAX_UNDO = 5;

/** What a portrait is drawn from. The name is not part of it, nor a description that a real picture outranks. */
const lookOf = (c) => JSON.stringify([
  isLocked(c) ? '' : (c.description || '').trim(),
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
    // Typed changes and Undo belong to one picture and one drawing.
    if ('photo' in changes && changes.photo !== c.photo) Object.assign(next, { changes: [], history: [] });
    if (changes.portrait) Object.assign(next, { portraitLook: lookOf(next), history: [] });
    return next;
  });
}

/** Replaces the portrait with an edited one, remembering what was asked and what was there before. */
export function applyPortraitEdit(id, portrait, request) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    const before = { portrait: c.portrait, changes: c.changes || [], portraitLook: c.portraitLook || lookOf(c) };
    return { ...c, portrait, changes: [...before.changes, request], history: [...(c.history || []), before].slice(-MAX_UNDO), portraitLook: before.portraitLook };
  });
}

export function undoPortraitEdit(id) {
  state.cast = state.cast.map((c) => (c.id === id && c.history?.length
    ? { ...c, ...c.history[c.history.length - 1], history: c.history.slice(0, -1) }
    : c));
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
