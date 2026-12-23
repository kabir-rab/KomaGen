import { jspdf } from '../lib/pdf.js';
import { state } from './state.js';
import { addLog } from './console.js';

export function openExtractModal() {
  if (!state.activeStory) return;
  document.getElementById('extractModal').classList.remove('hidden');
}

export function closeExtractModal() { document.getElementById('extractModal').classList.add('hidden'); }

export function downloadCurrentPage() {
  if (!state.activeStory) return;
  const a = document.createElement('a');
  a.href = state.activeStory.pages[state.pageIndex];
  a.download = `${(state.activeStory.title || 'komagen').replace(/\s+/g, '_')}_page_${state.pageIndex + 1}.png`;
  a.click();
  closeExtractModal();
}

export function downloadAllPagesPNG() {
  if (!state.activeStory) return;
  state.activeStory.pages.forEach((src, i) => {
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = src;
      a.download = `${(state.activeStory.title || 'komagen').replace(/\s+/g, '_')}_page_${i + 1}.png`;
      a.click();
    }, i * 350);
  });
  closeExtractModal();
}

export async function exportStoryPDF(story) {
  if (!story?.pages?.length) return;
  try {
    const { jsPDF } = jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    for (let i = 0; i < story.pages.length; i++) {
      if (i > 0) pdf.addPage();
      const dataUrl = story.pages[i];
      const fmt = dataUrl.startsWith('data:image/webp') ? 'WEBP' : dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const props = pdf.getImageProperties(dataUrl);
      const ratio = Math.min(pw / props.width, ph / props.height);
      const w = props.width * ratio;
      const h = props.height * ratio;
      const x = (pw - w) / 2;
      const y = (ph - h) / 2;
      pdf.addImage(dataUrl, fmt, x, y, w, h);
    }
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
