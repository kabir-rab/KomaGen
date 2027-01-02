import { activity } from './uiEvents.js';
import { state } from './state.js';
import { persistStories } from './storage.js';
import { renderLibrary } from './library.js';
import { addLog } from './console.js';
import { BOOK, BOOK_KEYWORD, PRINT_SIDE, STANDARD_SIDE, isPrintQuality } from './pageFormat.js';

export const MAX_FILE_MB = 50;
export const MAX_PAGES = 40;
const MAX_SIDE = 1280;

async function loadPdfJs() {
  // Loaded only when someone imports, to keep start-up quick. The legacy build supports older iPhones.
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

/** Longest side, in pixels, that the sharpest picture on a book page can give the art area. */
async function sourceSide(pdfjs, page) {
  const { fnArray, argsArray } = await page.getOperatorList();
  const sides = fnArray.flatMap((fn, i) => {
    if (fn !== pdfjs.OPS.paintImageXObject) return [];
    const [, w, h] = argsArray[i];
    return [BOOK.art.height * Math.max(w / BOOK.art.width, h / BOOK.art.height)];
  });
  return sides.length ? Math.max(...sides) : Infinity;
}

/** The view that renders only the art area of a KomaGen book page, leaving out the white margin. */
async function artViewport(pdfjs, page) {
  const { width, height } = page.getViewport({ scale: 1 });
  const unit = Math.min(width / BOOK.width, height / BOOK.height);
  const artWidth = BOOK.art.width * unit;
  const artHeight = BOOK.art.height * unit;
  const target = isPrintQuality() ? PRINT_SIDE : STANDARD_SIDE;
  const side = Math.min(target, await sourceSide(pdfjs, page));
  const scale = side / Math.max(artWidth, artHeight);
  const offsetX = (-(width - artWidth) / 2) * scale;
  const offsetY = (-(height - artHeight) / 2) * scale;
  return {
    viewport: page.getViewport({ scale, offsetX, offsetY }),
    width: artWidth * scale,
    height: artHeight * scale,
  };
}

function wholeViewport(page) {
  const { width, height } = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: MAX_SIDE / Math.max(width, height) });
  return { viewport, width: viewport.width, height: viewport.height };
}

const cleanTitle = (value) => String(value || '').replace(/[<>"'&`\\]/g, '').replace(/_+/g, ' ').trim().slice(0, 80);

/** Turns each PDF page into an image and saves the result as a story in the library. */
export async function importPdf(file, onProgress = () => {}) {
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`The file is over ${MAX_FILE_MB} MB.`);

  activity.importing = true;
  try {
    return await readPdf(file, onProgress);
  } finally {
    activity.importing = false;
  }
}

async function readPdf(file, onProgress) {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const doc = await task.promise.catch((e) => {
      throw new Error(e?.name === 'PasswordException' ? 'Password-protected PDFs aren’t supported.' : 'That PDF couldn’t be opened.');
    });
    const info = (await doc.getMetadata().catch(() => null))?.info || {};
    const keywords = String(info.Keywords || '');
    const isBook = keywords.includes(BOOK_KEYWORD);
    // A KomaGen title page is page 1. It does not count towards the limit.
    const hasCover = isBook && keywords.includes('komagen:cover') && doc.numPages > 1;
    if (doc.numPages - (hasCover ? 1 : 0) > MAX_PAGES) throw new Error(`The PDF has more than ${MAX_PAGES} pages.`);

    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress(n, doc.numPages, n - 1);
      const page = await doc.getPage(n);
      const { viewport, width, height } = isBook ? await artViewport(pdfjs, page) : wholeViewport(page);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width);
      canvas.height = Math.round(height);
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      // JPEG, because every browser can write it and the PDF export can read it.
      pages.push(canvas.toDataURL('image/jpeg', 0.85));
    }

    onProgress(doc.numPages, doc.numPages, doc.numPages);

    const cover = hasCover ? { finished: pages.shift() } : null;
    const title = cleanTitle(info.Title) || cleanTitle(file.name.replace(/\.pdf$/i, '')) || 'Imported comic';
    const isRTL = keywords.includes('komagen:rtl');
    state.stories.unshift({ title, isRTL, pages, pageLayouts: [], imported: true, watermarked: keywords.includes('komagen:wm'), ...(cover && { cover }) });
    await persistStories();
    renderLibrary();
    addLog('info', 'Library', `Imported "${title}" (${pages.length} pages).`);
    return title;
  } finally {
    await task.destroy();
  }
}
