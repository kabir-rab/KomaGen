// One page shape for the whole app: 2:3 portrait, printed as a 6 × 9 in book page.
export const PAGE_ASPECT = '2:3';
export const PAGE_RATIO = 2 / 3;

/** Longest side of a stored page, in pixels. PRINT gives about 300 dpi at 8.25 in tall. */
export const STANDARD_SIDE = 1280;
export const PRINT_SIDE = 2528;

/** PDF page in points (72 per inch): 6 × 9 in, with the art in a centred 5.5 × 8.25 in box. */
export const BOOK = {
  width: 432,
  height: 648,
  art: { x: 18, y: 27, width: 396, height: 594 },
};
/** PDF keyword marking this layout, so an import can remove the margin again. */
export const BOOK_KEYWORD = 'komagen:book';

const PRINT_KEY = 'komagen_print_quality';

export function isPrintQuality() {
  try { return localStorage.getItem(PRINT_KEY) === 'true'; } catch { return false; }
}

export function setPrintQuality(on) {
  try { localStorage.setItem(PRINT_KEY, String(Boolean(on))); } catch { /* optional preference */ }
}

/**
 * Returns the picture as a 2:3 portrait page without cropping it: other shapes sit on white.
 * Differences under 2% are stretched away. Never enlarges beyond the source.
 */
export function fitToPage(dataUrl, { longSide = STANDARD_SIDE, quality = 0.78 } = {}) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natural = Math.max(img.height, img.width / PAGE_RATIO);
      const height = Math.max(3, Math.round(Math.min(longSide, natural)));
      const width = Math.round(height * PAGE_RATIO);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      const ratio = img.width / img.height;
      if (Math.abs(ratio - PAGE_RATIO) / PAGE_RATIO < 0.02) {
        ctx.drawImage(img, 0, 0, width, height);
      } else {
        const scale = Math.min(width / img.width, height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
      }
      const webp = canvas.toDataURL('image/webp', quality);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
