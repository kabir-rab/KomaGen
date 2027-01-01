export const WATERMARK = 'KomaGen';
const LOGO = `${import.meta.env.BASE_URL}icons/icon-192x192.png`;
const FONT = 'Inter, system-ui, sans-serif';
const cache = new Map();
let logo;

const load = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Could not add the watermark to an image.'));
  img.src = src;
});

/** The app logo, or null if it can't be loaded (it is tried again next time). */
const loadLogo = () => {
  logo ||= load(LOGO).catch(() => {
    logo = null;
    return null;
  });
  return logo;
};

function pill(ctx, x, y, width, height, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, width, height, height / 2);
  else ctx.rect(x, y, width, height);
  ctx.fill();
}

/** Shortens the text with an ellipsis until it fits; empty if nothing does. */
function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length) {
    chars.pop();
    const short = `${chars.join('').trimEnd()}…`;
    if (chars.length && ctx.measureText(short).width <= maxWidth) return short;
  }
  return '';
}

/** A subtle pill holding the title or the page number. */
function label(ctx, x, middle, width, text, u) {
  const height = 24 * u;
  pill(ctx, x, middle - height / 2, width, height, 'rgba(10,10,12,0.55)');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(text, x + (width - ctx.measureText(text).width) / 2, middle);
}

/** Logo and app name bottom right; if given, the story title bottom left and the page number bottom centre. */
function drawMarks(ctx, width, height, mark, title, pageNumber) {
  const u = width / 600; // sizes are for a 600px-wide page
  const insetX = width * 0.02;
  const bottom = height - height * 0.02;
  const pillHeight = 28 * u;
  const middle = bottom - pillHeight / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.font = `600 ${13 * u}px ${FONT}`;
  const icon = mark ? 20 * u : 0;
  const gap = mark ? 6 * u : 0;
  const before = mark ? 5 * u : 11 * u;
  const brandWidth = before + icon + gap + ctx.measureText(WATERMARK).width + 11 * u;
  const brandX = width - insetX - brandWidth;
  pill(ctx, brandX, bottom - pillHeight, brandWidth, pillHeight, 'rgba(10,10,12,0.55)');
  if (mark) ctx.drawImage(mark, brandX + before, middle - icon / 2, icon, icon);
  ctx.fillStyle = '#fff';
  ctx.fillText(WATERMARK, brandX + before + icon + gap, middle);

  ctx.font = `500 ${13 * u}px ${FONT}`;
  const pad = 10 * u;
  let titleEnd = brandX; // the title stops short of whatever comes next
  if (pageNumber) {
    const number = String(pageNumber);
    const numberWidth = Math.max(24 * u, ctx.measureText(number).width + 2 * pad);
    titleEnd = (width - numberWidth) / 2;
    label(ctx, titleEnd, middle, numberWidth, number, u);
  }
  const text = title && fit(ctx, title, titleEnd - 10 * u - insetX - 2 * pad);
  if (text) label(ctx, insetX, middle, ctx.measureText(text).width + 2 * pad, text, u);
}

async function mark(src, type, title, pageNumber) {
  const id = JSON.stringify([type, title, pageNumber, src]);
  if (cache.has(id)) return cache.get(id);
  const [img, brand] = await Promise.all([load(src), loadLogo()]);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 600;
  canvas.height = img.naturalHeight || 800;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  drawMarks(ctx, canvas.width, canvas.height, brand, title, pageNumber);
  const out = canvas.toDataURL(type, 0.92);
  // A copy made without the logo is not kept, so the logo can appear later.
  if (brand) {
    if (cache.size >= 60) cache.delete(cache.keys().next().value);
    cache.set(id, out);
  }
  return out;
}

/** Returns a copy of the image with the KomaGen logo pill at the bottom right. The original is untouched. */
export function watermark(src, type = 'image/jpeg') {
  return mark(src, type, '', 0);
}

/** A story page: logo pill, story title and page number (0 for none). Skips stories imported from a PDF that KomaGen had already marked. */
export function stampPage(story, src, type = 'image/jpeg', pageNumber = 0) {
  if (story.watermarked) return Promise.resolve(src);
  return mark(src, type, (story.title || '').replace(/\s+/g, ' ').trim(), pageNumber);
}
