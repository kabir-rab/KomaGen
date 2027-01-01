import { activity } from './uiEvents.js';
import { stampPage } from './watermark.js';
import { jspdf } from '../lib/pdf.js';
import { state } from './state.js';
import { addLog } from './console.js';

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

async function savePage(story, index) {
  try {
    const url = await stampPage(story, story.pages[index], 'image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug(story)}_page_${index + 1}.${url.startsWith('data:image/jpeg') ? 'jpg' : 'png'}`;
    link.click();
  } catch (e) {
    addLog('error', 'Export', e.message);
  }
}

export async function downloadCurrentPage() {
  if (!state.activeStory) return;
  closeExtractModal();
  await savePage(state.activeStory, state.pageIndex);
}

export function downloadAllPagesPNG() {
  return whileExporting(downloadAll);
}

async function downloadAll() {
  const story = state.activeStory;
  if (!story) return;
  closeExtractModal();
  for (let i = 0; i < story.pages.length; i++) {
    await savePage(story, i);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
}

export function exportStoryPDF(story) {
  return whileExporting(() => buildPDF(story));
}

async function buildPDF(story) {
  if (!story?.pages?.length) return;
  try {
    const { jsPDF } = jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    for (let i = 0; i < story.pages.length; i++) {
      if (i > 0) pdf.addPage();
      const dataUrl = await stampPage(story, story.pages[i]);
      const fmt = dataUrl.startsWith('data:image/webp') ? 'WEBP' : dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const props = pdf.getImageProperties(dataUrl);
      const ratio = Math.min(pw / props.width, ph / props.height);
      const w = props.width * ratio;
      const h = props.height * ratio;
      const x = (pw - w) / 2;
      const y = (ph - h) / 2;
      pdf.addImage(dataUrl, fmt, x, y, w, h);
    }
    // Lets an importing copy of KomaGen keep the title and reading direction.
    pdf.setProperties({ title: story.title || 'KomaGen comic', keywords: story.isRTL ? 'komagen:wm komagen:rtl' : 'komagen:wm' });
    pdf.save(`${(story.title || 'komagen').replace(/\s+/g, '_')}.pdf`);
    addLog('info', 'Export', `Exported ${story.pages.length}-page PDF for "${story.title}".`);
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
  const btn = document.getElementById('exportPdfBtn');
  const orig = btn.innerHTML;
  btn.textContent = 'Building PDF...';
  try {
    await exportStoryPDF(state.activeStory);
  } finally {
    btn.innerHTML = orig;
    closeExtractModal();
  }
}
