export const WATERMARK = 'KomaGen';
const cache = new Map();

/** Returns a copy of the image with a small, faint app name at the bottom centre. The original is untouched. */
export function watermark(src, type = 'image/jpeg') {
  const id = type + src;
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not add the watermark to an image.'));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 600;
      canvas.height = img.naturalHeight || 800;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const size = Math.max(10, Math.round(Math.min(canvas.width, canvas.height) * 0.022));
      ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      // Light text with a dark edge stays legible on both white and black artwork.
      ctx.lineWidth = Math.max(2, size / 6);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      const x = canvas.width / 2;
      const y = canvas.height - size * 0.4;
      ctx.strokeText(WATERMARK, x, y);
      ctx.fillText(WATERMARK, x, y);
      const out = canvas.toDataURL(type, 0.92);
      if (cache.size >= 60) cache.delete(cache.keys().next().value);
      cache.set(id, out);
      resolve(out);
    };
    img.src = src;
  });
}

/** Skips stories imported from a PDF that KomaGen had already marked. */
export const stampPage = (story, src, type) => (story.watermarked ? Promise.resolve(src) : watermark(src, type));
