// Opening a character's edit screen from the story, and coming back.
import { TAB_EVENT, switchTab } from './ui.js';
import { setHeroStep } from './avatar.js';
import { hasHeroBase } from './gates.js';

/** Asks the Cast screen to open its editor; the detail is { id }, null for a new character. */
export const EDIT_CHARACTER_EVENT = 'komagen:edit-character';

let fromStory = false;
const listeners = new Set();

function setFromStory(value) {
  fromStory = value;
  listeners.forEach((listener) => listener());
}

// Any change of tab, closing the project included, ends the visit.
window.addEventListener(TAB_EVENT, () => setFromStory(false));

export const openedFromStory = () => fromStory;

export function subscribeEditLink(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The tab is switched first: that closes any editor already open and ends an earlier visit.
function visit(tab) {
  switchTab(tab);
  setFromStory(true);
}

function openCharacter(id) {
  visit('cast');
  window.dispatchEvent(new CustomEvent(EDIT_CHARACTER_EVENT, { detail: { id } }));
}

/** Opens a supporting character's editor; `id` is the cast member's. */
export function editCharacter(id) { if (id) openCharacter(id); }

/** Opens the editor on a character who does not exist yet. */
export function newCharacter() { openCharacter(null); }

/** Opens the hero's editor: a drawn hero where changes are made, otherwise where it was left. */
export function editHero() {
  visit('hero');
  if (hasHeroBase()) setHeroStep(4);
}

/** The Story screen keeps the step it was on. */
export const backToStory = () => switchTab('create');
