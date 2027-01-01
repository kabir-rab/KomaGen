// The one place a finished picture is built, so the reader, PNG and PDF always match.
import { loadCoverFonts } from './coverFonts.js';
import { PAGE_RATIO } from './pageFormat.js';
import { drawTitle } from './titleArt.js';
import { watermark } from './watermark.js';

const MIN_HEIGHT = 1264;
const cache = new Map();

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * The title page description of a story, or null if it has none (imported PDFs keep their own pages).
 * Stories saved before title pages get a stable one over their first page.
 */
export function coverFor(story) {
  if (story?.cover) return story.cover;
  if (!story?.pages?.length || story.imported) return null;
  return { art: null, seed: hash(`${story.title}|${story.pages.length}|${story.pages[0].length}`), styleId: null, hero: '' };
}

const load = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Could not draw the title page.'));
  img.src = src;
});

/** The finished title page as a data URL, or null when the story has none. */
export async function renderCover(story, type = 'image/jpeg') {
  const cover = coverFor(story);
  if (!cover) return null;
  // From an imported PDF: already lettered and marked.
  if (cover.finished) return cover.finished;
  const art = cover.art || story.pages[0];
  const id = [type, story.title, cover.seed, cover.styleId, cover.hero, art].join('|');
  if (cache.has(id)) return cache.get(id);

  await loadCoverFonts();
  const img = await load(art);
  const canvas = document.createElement('canvas');
  canvas.height = Math.max(MIN_HEIGHT, img.naturalHeight);
  canvas.width = Math.round(canvas.height * PAGE_RATIO);
  const ctx = canvas.getContext('2d');
  // The art fills the page; older, differently shaped pages are trimmed at the sides.
  const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  drawTitle(ctx, { width: canvas.width, height: canvas.height, title: story.title || 'Untitled Manga', hero: cover.hero || '', styleId: cover.styleId || 'shonen', seed: cover.seed });
  const out = await watermark(canvas.toDataURL(type, 0.92), type);
  if (cache.size >= 12) cache.delete(cache.keys().next().value);
  cache.set(id, out);
  return out;
}
