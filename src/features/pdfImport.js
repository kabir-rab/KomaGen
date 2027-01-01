import { activity } from './uiEvents.js';
import { state } from './state.js';
import { persistStories } from './storage.js';
import { renderLibrary } from './library.js';
import { addLog } from './console.js';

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
    if (doc.numPages > MAX_PAGES) throw new Error(`The PDF has more than ${MAX_PAGES} pages.`);

    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress(n, doc.numPages);
      const page = await doc.getPage(n);
      const { width, height } = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: MAX_SIDE / Math.max(width, height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
      // JPEG, because every browser can write it and the PDF export can read it.
      pages.push(canvas.toDataURL('image/jpeg', 0.85));
    }

    const info = (await doc.getMetadata().catch(() => null))?.info || {};
    const title = cleanTitle(info.Title) || cleanTitle(file.name.replace(/\.pdf$/i, '')) || 'Imported comic';
    const isRTL = String(info.Keywords || '').includes('komagen:rtl');
    state.stories.unshift({ title, isRTL, pages, pageLayouts: [], imported: true, watermarked: String(info.Keywords || '').includes('komagen:wm') });
    await persistStories();
    renderLibrary();
    addLog('info', 'Library', `Imported "${title}" (${pages.length} pages).`);
    return title;
  } finally {
    await task.destroy();
  }
}
