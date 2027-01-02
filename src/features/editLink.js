// Opening a character's edit screen from the story, and coming back.
import { TAB_EVENT, switchTab } from './ui.js';
import { goToHeroStep } from './avatar.js';
import { hasValidHeroName } from './gates.js';

/** Asks the Cast screen to open its editor; the detail is { id }, null for a new character. */
export const EDIT_CHARACTER_EVENT = 'komagen:edit-character';

let fromStory = false;
const listeners = new Set();

function setFromStory(value) {
  fromStory = value;
  listeners.forEach((listener) => listener());
}

// Any change of tab, closing the project included, ends the visit. Every way onto the Hero screen opens the
// hero: a named one on Mode, otherwise on Name. Nothing drawn or uploaded is touched.
window.addEventListener(TAB_EVENT, ({ detail }) => {
  setFromStory(false);
  if (detail === 'hero') goToHeroStep(hasValidHeroName() ? 2 : 1);
});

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

/** Opens the hero's editor. */
export function editHero() { visit('hero'); }

/** The Story screen keeps the step it was on. */
export const backToStory = () => switchTab('create');
