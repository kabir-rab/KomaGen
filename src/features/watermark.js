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

/** Logo and app name bottom right; the story title, if given, bottom left. */
function drawMarks(ctx, width, height, mark, title) {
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

  if (!title) return;
  ctx.font = `500 ${13 * u}px ${FONT}`;
  const pad = 10 * u;
  const text = fit(ctx, title, brandX - 10 * u - insetX - 2 * pad);
  if (!text) return;
  const titleHeight = 24 * u;
  pill(ctx, insetX, middle - titleHeight / 2, ctx.measureText(text).width + 2 * pad, titleHeight, 'rgba(10,10,12,0.35)');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(text, insetX + pad, middle);
}

async function mark(src, type, title) {
  const id = JSON.stringify([type, title, src]);
  if (cache.has(id)) return cache.get(id);
  const [img, brand] = await Promise.all([load(src), loadLogo()]);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 600;
  canvas.height = img.naturalHeight || 800;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  drawMarks(ctx, canvas.width, canvas.height, brand, title);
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
  return mark(src, type, '');
}

/** A story page: logo pill plus the story title. Skips stories imported from a PDF that KomaGen had already marked. */
export function stampPage(story, src, type = 'image/jpeg') {
  if (story.watermarked) return Promise.resolve(src);
  return mark(src, type, (story.title || '').replace(/\s+/g, ' ').trim());
}
