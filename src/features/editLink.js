// Opening a character's edit screen from the story, and coming back.
import { switchTab } from './ui.js';

/** Opens a supporting character's editor; `id` is the cast member's. */
export function editCharacter(id) { void id; switchTab('cast'); }

/** Opens the hero's editor. */
export function editHero() { switchTab('hero'); }

/** Opens the editor on a character who does not exist yet. */
export function newCharacter() { switchTab('cast'); }
