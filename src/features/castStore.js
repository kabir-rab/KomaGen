// The open project's supporting characters, matched to the story's by name.
import { state } from './state.js';

const key = (name) => String(name || '').trim().toLowerCase();

export const castMember = (name) => state.cast.find((c) => key(c.name) === key(name));

export const savedPortrait = (name) => castMember(name)?.portrait || null;

/** Saves a portrait that was drawn while making a comic. */
export function keepPortrait({ name, role, description }, portrait) {
  const known = castMember(name);
  state.cast = known
    ? state.cast.map((c) => (c === known ? { ...c, portrait } : c))
    : [...state.cast, { id: crypto.randomUUID(), name, role, description, photo: null, portrait, keepLikeness: true }];
}
