// What the Cast screen does: lists, edits and draws supporting characters, keeping the storyline in step.
import { state } from './state.js';
import { addMember, applyPortraitEdit, castMember, isLocked, isOutdated, memberById, removeMember, undoPortraitEdit, updateMember } from './castStore.js';
import { castList, createPortrait, editPortrait } from './castArt.js';
import { syncDraftFromInputs, updateComicGate } from './gates.js';
import { renderCharacters } from './storyDraft.js';
import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { compressDataUrl } from './storage.js';
import { cleanPromptForSafety } from './safety.js';

const key = (name) => String(name || '').trim().toLowerCase();
const rows = () => state.draftScript?.characters.supporting;
const rowById = (id) => rows()?.find((r) => r.id === id);

function showRows() {
  if (!rows()) return;
  renderCharacters(rows());
  updateComicGate();
}

const entry = (id) => {
  const member = memberById(id);
  const from = member || rowById(id);
  if (!from) return null;
  return {
    photo: null, portrait: null, keepLikeness: true, changes: [], history: [],
    ...from, inCast: Boolean(member), outdated: isOutdated(member), locked: isLocked(member),
  };
};

export const getCharacter = entry;

/** The project's cast, then the characters that only the storyline has so far. */
export function listCharacters() {
  const storyOnly = (rows() || []).filter((r) => r.name && !memberById(r.id) && !castMember(r.name));
  return [...state.cast, ...storyOnly].map((c) => entry(c.id));
}

/** Copies anything typed on the storyline screen to the cast. */
export const readStoryline = () => syncDraftFromInputs();

/**
 * Applies an edit to the cast and to the character's storyline row. A character from the storyline joins
 * the cast once they have a picture; one being added (`create`) joins the storyline once they have a name.
 */
export function saveCharacter(id, changes, { create = false } = {}) {
  syncDraftFromInputs();
  const next = { ...changes };
  for (const field of ['name', 'description']) if (field in next) next[field] = next[field].trim();
  const row = rowById(id);
  if (memberById(id)) {
    updateMember(id, next);
  } else if (next.photo || next.portrait || (create && (next.name || next.description))) {
    addMember({ id, name: row?.name || '', role: row?.role || 'other', description: row?.description || '', ...next });
  }
  const story = Object.fromEntries(['name', 'role', 'description'].filter((f) => f in next).map((f) => [f, next[f]]));
  if (row) Object.assign(row, story);
  else if (create && next.name && rows()) rows().push({ id, name: next.name, role: next.role || 'other', description: next.description || '' });
  else return;
  showRows();
}

/** A newly added character with the name of a storyline character is that character. */
export function joinStoryRow(id) {
  syncDraftFromInputs();
  const member = memberById(id);
  const other = member?.name && rows()?.find((r) => r.id !== id && !memberById(r.id) && key(r.name) === key(member.name));
  if (!other) return;
  const description = member.description || (member.photo || member.portrait ? '' : other.description);
  updateMember(id, { description });
  state.draftScript.characters.supporting = rows().filter((r) => r.id !== id);
  Object.assign(other, { id, name: member.name, role: member.role, description });
  showRows();
}

/** The same, for a name typed on the storyline screen. Changes the row's fields in place, to keep the focus. */
export function linkStoryRow(element) {
  const name = element.querySelector('[data-field="name"]').value;
  const member = castMember(name);
  if (!member || memberById(element.dataset.castId)) return;
  if (element.parentElement.querySelector(`[data-cast-id="${CSS.escape(member.id)}"]`)) return;
  element.dataset.castId = member.id;
  const description = element.querySelector('[data-field="description"]');
  if (!description.value.trim()) {
    description.value = member.description;
    element.querySelector('[data-field="role"]').value = member.role;
  }
  syncDraftFromInputs();
  updateMember(member.id, {
    role: element.querySelector('[data-field="role"]').value,
    description: description.value.trim(),
  });
  updateComicGate();
}

/** Removes the character from the cast and from the storyline. */
export function deleteCharacter(id) {
  syncDraftFromInputs();
  removeMember(id);
  if (!rowById(id)) return;
  state.draftScript.characters.supporting = rows().filter((r) => r.id !== id);
  showRows();
}

/** A chosen file, resized like the hero's photo. */
export function readPicture(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) { reject(new Error('Choose a picture file.')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The picture could not be read.'));
    reader.onload = async () => {
      const picture = await compressDataUrl(reader.result, 1024, 0.9);
      // compressDataUrl hands back its input when it cannot read it.
      if (picture === reader.result) reject(new Error('The picture could not be read.'));
      else resolve(picture);
    };
    reader.readAsDataURL(file);
  });
}

/** Draws one portrait in the project's art style. Resolves false if none was made. */
export async function drawPortrait(id) {
  syncDraftFromInputs();
  const character = entry(id);
  if (!character?.name) return false;
  showLoaderOverlay(`Drawing ${character.name}`);
  try {
    const [subject] = castList([character]);
    const portrait = await createPortrait(subject, state.styleId);
    // The character may have been removed, or the project closed, while waiting.
    if (!portrait || !entry(id)) return false;
    saveCharacter(id, { portrait });
    return true;
  } finally {
    hideLoaderOverlay();
  }
}

/** Makes the typed change to the portrait. Resolves false if it was not made; the portrait is then as before. */
export async function changePortrait(id, text) {
  syncDraftFromInputs();
  const character = entry(id);
  const typed = String(text || '').trim();
  if (!typed || !character?.name || !character.portrait || character.outdated) return false;
  showLoaderOverlay(`Changing ${character.name}`);
  try {
    const [subject] = castList([character]);
    const request = cleanPromptForSafety(typed, 'Character change').cleaned;
    const portrait = await editPortrait(subject, state.styleId, request);
    // The character may have been removed, or the project closed, while waiting.
    if (!portrait || memberById(id)?.portrait !== character.portrait) return false;
    applyPortraitEdit(id, portrait, request);
    return true;
  } finally {
    hideLoaderOverlay();
  }
}

/** Goes back to the portrait from before the last change. Costs nothing. */
export const undoChange = (id) => undoPortraitEdit(id);
