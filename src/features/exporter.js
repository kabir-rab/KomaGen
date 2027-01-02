import { activity } from './uiEvents.js';
import { stampPage } from './watermark.js';
import { coverFor, renderCover } from './compose.js';
import { jspdf } from '../lib/pdf.js';
import { state } from './state.js';
import { addLog } from './console.js';
import { BOOK, BOOK_KEYWORD } from './pageFormat.js';
import { hideLoaderOverlay, setLoaderProgress, showLoaderOverlay } from './loader.js';

export function openExtractModal() {
  if (!state.activeStory) return;
  document.getElementById('extractModal').classList.remove('hidden');
}

export function closeExtractModal() { document.getElementById('extractModal').classList.add('hidden'); }

// Stops an app update from reloading the page halfway through an export.
async function whileExporting(task) {
  activity.exporting = true;
  try {
    await task();
  } finally {
    activity.exporting = false;
  }
}

const slug = (story) => (story.title || 'komagen').replace(/\s+/g, '_');

function download(url, name) {
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.${url.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`;
  link.click();
}

// The title page as the reader shows it, or null. A story is still exportable if it can't be drawn.
async function titlePage(story, type) {
  try {
    return await renderCover(story, type);
  } catch (e) {
    addLog('warn', 'Export', e.message);
    return null;
  }
}

async function saveCover(story) {
  const url = await titlePage(story, 'image/png');
  if (url) download(url, `${slug(story)}_cover`);
  return Boolean(url);
}

async function savePage(story, index) {
  try {
    download(await stampPage(story, story.pages[index], 'image/png', index + 1), `${slug(story)}_page_${index + 1}`);
  } catch (e) {
    addLog('error', 'Export', e.message);
  }
}

export async function downloadCurrentPage() {
  if (!state.activeStory) return;
  closeExtractModal();
  const story = state.activeStory;
  if (state.readerSlide === 0 && await saveCover(story)) return;
  await savePage(story, state.pageIndex);
}

export function downloadAllPagesPNG() {
  return whileExporting(downloadAll);
}

async function downloadAll() {
  const story = state.activeStory;
  if (!story) return;
  closeExtractModal();
  if (await saveCover(story)) await new Promise((resolve) => setTimeout(resolve, 350));
  for (let i = 0; i < story.pages.length; i++) {
    await savePage(story, i);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
}

let buildingPDF = false;

export async function exportStoryPDF(story) {
  // A second press from the keyboard must not start another build behind the loader.
  if (buildingPDF || !story?.pages?.length) return;
  buildingPDF = true;
  try {
    showLoaderOverlay('Building PDF', { emoji: '📕', line: 'Building PDF' });
    await whileExporting(() => buildPDF(story));
  } finally {
    hideLoaderOverlay();
    buildingPDF = false;
  }
}

// The pause lets the ring be painted before the next stretch of work.
async function showPageProgress(done, total) {
  setLoaderProgress(done, total, `Page ${Math.min(done + 1, total)} of ${total}`);
  await new Promise((resolve) => setTimeout(resolve, 30));
}

async function buildPDF(story) {
  try {
    const { jsPDF } = jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [BOOK.width, BOOK.height] });
    const { art } = BOOK;
    const addPicture = (dataUrl) => {
      const fmt = dataUrl.startsWith('data:image/webp') ? 'WEBP' : dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const props = pdf.getImageProperties(dataUrl);
      // The whole picture, centred inside the margin, whatever its shape.
      const ratio = Math.min(art.width / props.width, art.height / props.height);
      const w = props.width * ratio;
      const h = props.height * ratio;
      const x = art.x + (art.width - w) / 2;
      const y = art.y + (art.height - h) / 2;
      pdf.addImage(dataUrl, fmt, x, y, w, h);
    };
    // Already lettered and marked, so it is not stamped again.
    // The title page counts as a page of the file.
    let total = story.pages.length + (coverFor(story) ? 1 : 0);
    await showPageProgress(0, total);
    const cover = await titlePage(story);
    if (cover) addPicture(cover);
    else total = story.pages.length;
    for (let i = 0; i < story.pages.length; i++) {
      await showPageProgress(i + (cover ? 1 : 0), total);
      if (i > 0 || cover) pdf.addPage();
      addPicture(await stampPage(story, story.pages[i], undefined, i + 1));
    }
    await showPageProgress(total, total);
    // Lets an importing copy of KomaGen keep the title and reading direction, and remove the margin.
    const keywords = ['komagen:wm', BOOK_KEYWORD, ...(cover ? ['komagen:cover'] : []), ...(story.isRTL ? ['komagen:rtl'] : [])].join(' ');
    pdf.setProperties({ title: story.title || 'KomaGen comic', keywords });
    pdf.save(`${(story.title || 'komagen').replace(/\s+/g, '_')}.pdf`);
    addLog('info', 'Export', `Exported ${pdf.getNumberOfPages()}-page PDF for "${story.title}".`);
  } catch (e) {
    addLog('error', 'Export', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
  }
}

export async function exportStoryPDFByIndex(idx) {
  const story = state.stories[idx];
  if (!story) return;
  addLog('info', 'Export', `Building PDF from Library for "${story.title}"...`);
  await exportStoryPDF(story);
}

export async function exportComicPDF() {
  if (!state.activeStory?.pages?.length) return;
  // Closed first, because it sits above the loader.
  closeExtractModal();
  await exportStoryPDF(state.activeStory);
}
