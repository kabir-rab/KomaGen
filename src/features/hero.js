import { requestUploadConsent } from './uiEvents.js';
import { state } from './state.js';
import { addLog } from './console.js';
import { renderHero } from './avatar.js';
import { persistHero } from './storage.js';

export const UPLOAD_PROMPT = 'Drop a photo or tap below to enter dual-frame preview.';

export function setHeroCreationMode(mode) {
  state.heroCreationMode = mode === 'text' ? 'text' : 'photo';
  const isPhoto = state.heroCreationMode === 'photo';
  document.getElementById('modeOptA').className = isPhoto
    ? 'py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white'
    : 'py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white';
  document.getElementById('modeOptB').className = !isPhoto
    ? 'py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white'
    : 'py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white';
  document.getElementById('heroOptionAPanel').classList.toggle('hidden', !isPhoto);
  document.getElementById('heroOptionBPanel').classList.toggle('hidden', isPhoto);
  addLog('info', 'HeroStudio', `Switched creation mode to ${isPhoto ? 'Option A (Photo Upload)' : 'Option B (From Text)'}.`);
}

export function triggerHeroUpload() {
  const input = document.getElementById('heroUploadInput');
  if (!input) {
    addLog('error', 'Upload', 'File input element missing.');
    return;
  }
  requestUploadConsent(() => {
    input.value = '';
    addLog('info', 'Upload', 'Opening file picker for reference photo...');
    input.click();
  });
}

export function clearOriginalRef() {
  if (!state.hero) return;
  state.hero.originalImage = null;
  // Undo must not bring the removed photo back.
  state.heroHistory = state.heroHistory.map((h) => ({ ...h, originalImage: null }));
  const input = document.getElementById('heroUploadInput');
  if (input) input.value = '';
  const status = document.getElementById('uploadStatusText');
  if (status) status.textContent = UPLOAD_PROMPT;
  persistHero();
  renderHero();
}

export function undoHeroEdit() {
  if (!state.heroHistory.length) return;
  state.hero = state.heroHistory.pop();
  persistHero();
  renderHero();
  addLog('info', 'Hero', 'Reverted to previous character version.');
}

export function parseDataUrl(dataUrl) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/.exec(dataUrl);
  if (match) return { mimeType: match[1], data: match[2] };
  return { mimeType: 'image/png', data: dataUrl.replace(/^data:image\/[a-z]+;base64,/, '') };
}
