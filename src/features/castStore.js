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

export const MAX_UNDO = 5;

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

const remember = (history, before) => [...(history || []), before].slice(-MAX_UNDO);

export function updateMember(id, changes) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    // A portrait with no record of its look was drawn from what is there before this change.
    const next = { ...c, ...(c.portrait && !c.portraitLook ? { portraitLook: lookOf(c) } : {}), ...changes };
    // Typed changes and Undo belong to one picture and one drawing.
    // Earlier drawings can still be gone back to, but without what was asked against another picture.
    if ('photo' in changes && changes.photo !== c.photo) Object.assign(next, { changes: [], history: (c.history || []).map((h) => ({ ...h, changes: [] })) });
    if (changes.portrait) {
      if (c.portrait) next.history = remember(next.history, { portrait: c.portrait, changes: next.changes || [], portraitLook: c.portraitLook || lookOf(c) });
      next.portraitLook = lookOf(next);
    }
    return next;
  });
}

/** Replaces the portrait with an edited one, remembering what was asked and what was there before. */
export function applyPortraitEdit(id, portrait, request) {
  state.cast = state.cast.map((c) => {
    if (c.id !== id) return c;
    const before = { portrait: c.portrait, changes: c.changes || [], portraitLook: c.portraitLook || lookOf(c) };
    return { ...c, portrait, changes: [...before.changes, request], history: remember(c.history, before), portraitLook: before.portraitLook };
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

/** True for a character the story made up that nobody has edited or drawn since: shown as "New". */
export const isNewFromStory = (c) => Boolean(c?.fromStory && !c.photo && !c.portrait && !c.changes?.length
  && ['name', 'role', 'description'].every((field) => c[field] === c.fromStory[field]));

/** Adds a character the story made up to the cast, as one described in words. */
export function addStoryMember({ name, role, description }) {
  return addMember({ name, role, description, mode: 'text', fromStory: { name, role, description } });
}

/**
 * The storyline's rows brought up to date with the cast, which is the truth about every character. A row of a
 * deleted member goes. A row that never had a member (a project saved earlier) is given one. `row.written`
 * is the name the story's own text uses, which followRenames brings up to date.
 */
export function refreshRows(rows) {
  const named = rows.filter((row) => row.written || String(row.name || '').trim());
  linkRows(named);
  const used = new Set();
  const kept = named.filter((row) => {
    let member = memberById(row.id);
    if (!member) {
      if (row.written) return false;
      const known = castMember(row.name);
      if (known && !named.some((other) => other.id === known.id)) {
        row.id = known.id;
        member = known;
      } else {
        member = addMember({ id: row.id, name: row.name.trim(), role: row.role || 'other', description: row.description || '' });
      }
    }
    if (used.has(member.id)) return false;
    used.add(member.id);
    row.written ||= String(row.name || '').trim() || member.name.trim();
    // A name being retyped on the Cast screen is never cleared.
    if (member.name.trim()) row.name = member.name.trim();
    row.role = member.role || 'other';
    row.description = member.description || '';
    return true;
  });
  // The same list when nothing left it, as others may be holding it.
  return kept.length === rows.length ? rows : kept;
}

const ARTICLE = /^(the|a|an)\s+/i;
const TITLE = /^((mr|mrs|ms|miss|mx|dr|doctor|prof|professor|sir|lady|lord|captain|capt|king|queen|prince|princess|uncle|aunt|auntie|grandma|grandpa|granny|sensei|master|officer|detective|general|sergeant|old|young|little|big)\.?\s+)+/i;
// What a script calls someone for short. "The Shadow King" is not called "Shadow".
const shortName = (name) => (ARTICLE.test(name) ? name : name.replace(TITLE, '').split(/\s+/)[0] || name);
const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wholeWord = (value) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u.test(value)
  ? literal(value)
  : `(?<![\\p{L}\\p{N}])${literal(value)}(?![\\p{L}\\p{N}])`);

/** Puts characters' new names into the title, synopsis and scenes. `others` are names to be left alone. */
export function followRenames(draft, renames, others) {
  const words = new Map();
  const put = (from, to) => {
    words.set(from, to);
    words.set(from.toUpperCase(), to.toUpperCase());
  };
  // Longer names that hold an old one are matched first and left as they are.
  for (const name of [...others, ...renames.map((r) => r.to)].filter(Boolean)) put(name, name);
  const shared = (short) => others.some((name) => shortName(name) === short);
  for (const { from, to } of renames) {
    const short = shortName(from);
    if (short !== from && short.length > 1 && !shared(short) && !words.has(short)) put(short, shortName(to));
  }
  for (const { from, to } of renames) put(from, to);
  const pattern = new RegExp([...words.keys()].sort((a, b) => b.length - a.length).map(wholeWord).join('|'), 'gu');
  const swap = (value) => (typeof value === 'string' ? value.replace(pattern, (found) => words.get(found)) : value);
  draft.title = swap(draft.title);
  draft.synopsis = swap(draft.synopsis);
  for (const page of draft.pages || []) {
    for (const panel of page.panels || []) {
      for (const field of ['action', 'dialogue']) if (field in panel) panel[field] = swap(panel[field]);
      if (panel.characters) panel.characters = [panel.characters].flat().map(swap);
    }
  }
}
