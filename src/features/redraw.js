// What changed since the latest comic version, so that only those pages are drawn again.
// Each comic records keys (short fingerprints) of what it was drawn from; see addComic in comic.js.
import { charactersOnPage, portraitCast } from './castArt.js';
import { castMember, isLocked, memberById, savedPortrait } from './castStore.js';
import { roleOf } from './gates.js';
import { isPrintQuality } from './pageFormat.js';
import { state } from './state.js';

function hash(value) {
  const text = JSON.stringify(value ?? null);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${text.length}.${(h >>> 0).toString(36)}`;
}

// A change to any of these alters every picture. Not the title: the app letters it itself.
// Nor the reference photo: removing it must not force a paid redraw, and a new likeness is a new hero picture.
const GLOBAL_LABELS = { hero: 'the hero', style: 'the art style', genre: 'the genre', direction: 'the reading direction', print: 'print quality' };

const globalKey = () => ({
  hero: hash([state.hero?.image, state.hero?.keepRealistic ? state.hero.changes || {} : 'styled']),
  style: state.styleId,
  genre: state.genreId,
  direction: state.isRTL,
  print: isPrintQuality(),
});

const named = () => (state.draftScript?.characters?.supporting || []).filter((c) => c.name);

// The panels, and the look of each supporting character named in them.
function pageKey(page) {
  const panels = (page.panels || []).map((p) => [p.camera, p.action, p.dialogue].map((v) => String(v || '').trim()));
  const cast = charactersOnPage(page, named(), state.hero?.name || '').map((c) => {
    const portrait = savedPortrait(c.name);
    const member = memberById(c.id) || castMember(c.name);
    // A real picture outranks the description, so only the picture counts then.
    const look = isLocked(member) ? { photo: hash(member.photo) } : String(c.description || '').trim();
    return [c.name, roleOf(c.role), look, portrait && hash(portrait)];
  });
  return hash([panels, cast]);
}

export const drawnKeys = () => ({ global: globalKey(), pages: (state.draftScript?.pages || []).map(pageKey) });

/** The newest comic version of the open project, if it is still in the Library and records what it was drawn from. */
function latestComic() {
  const comic = state.comics.reduce((best, c) => (!best || c.version > best.version ? c : best), null);
  if (!comic?.keys) return null;
  const story = state.stories.find((s) => s.id === comic.storyId);
  return story ? { comic, story } : null;
}

export const comicTitle = () => state.draftScript?.title || 'Untitled Manga';

/** How many portraits a comic would have to draw for these pages (all of them when none are given). */
function portraitsNeeded(indices) {
  const pages = state.draftScript.pages;
  const cast = named();
  const heroName = state.hero?.name || '';
  const wanted = new Set((indices ? indices.map((i) => pages[i]) : pages).flatMap((p) => charactersOnPage(p, cast, heroName)));
  return portraitCast(pages, cast, heroName).filter((c) => wanted.has(c) && !savedPortrait(c.name)).length;
}

/** Null when there is no earlier version to compare with. */
export function redrawPlan() {
  const latest = latestComic();
  const pages = state.draftScript?.pages;
  if (!latest || !pages?.length) return null;
  const { comic, story } = latest;
  const now = drawnKeys();
  const reasons = Object.keys(GLOBAL_LABELS).filter((k) => now.global[k] !== comic.keys.global[k]).map((k) => GLOBAL_LABELS[k]);
  const changed = now.pages.map((key, i) => reasons.length > 0 || key !== comic.keys.pages[i] || !story.pages[i]);
  const redraw = changed.flatMap((c, i) => (c ? [i] : []));
  const titleChanged = story.title !== comicTitle();
  return {
    comic,
    story,
    reasons,
    changed,
    redraw,
    titleChanged,
    // A new version is also worth saving when pages were only removed.
    dirty: redraw.length > 0 || titleChanged || pages.length !== story.pages.length,
    images: redraw.length + portraitsNeeded(redraw),
    // Every portrait still missing, every page and the title page.
    fullImages: portraitsNeeded() + pages.length + 1,
  };
}
