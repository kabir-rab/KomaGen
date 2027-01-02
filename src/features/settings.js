import { announceKey, checkKey } from './keyCheck.js';
import { saveApiKey } from './security.js';
import { state } from './state.js';
import { ART_STYLES, DEFAULT_IMAGE_MODEL, DEFAULT_TEXT_MODEL, GENRES } from './config.js';
import { addLog } from './console.js';

export function openInfoModal() { document.getElementById('infoModal')?.classList.remove('hidden'); }

export function closeInfoModal() { document.getElementById('infoModal')?.classList.add('hidden'); }

// Moves on whenever the dialog opens or closes, so a key check that finishes late saves nothing.
let settingsVisit = 0;
let checkingKey = false;

const KEY_PROBLEMS = {
  invalid: 'Google didn’t accept that key, so nothing was saved. Your old key is still in place.',
  unknown: 'Couldn’t reach Google to check the new key, so nothing was saved. Your old key is still in place. Check your connection and try again.',
};

function showSettingsState(checking, problem = '') {
  checkingKey = checking;
  const btn = document.getElementById('settingsSaveBtn');
  btn.disabled = checking;
  btn.textContent = checking ? 'Checking…' : 'Save Settings';
  for (const id of ['apiKeyInput', 'textModelInput', 'imageModelInput']) document.getElementById(id).readOnly = checking;
  const error = document.getElementById('settingsError');
  error.textContent = problem;
  error.classList.toggle('hidden', !problem);
}

export function openSettings() {
  settingsVisit += 1;
  showSettingsState(false);
  document.getElementById('apiKeyInput').value = state.apiKey;
  document.getElementById('textModelInput').value = state.textModel;
  document.getElementById('imageModelInput').value = state.imageModel;
  document.getElementById('settingsModal').classList.remove('hidden');
}

export function closeSettings() {
  settingsVisit += 1;
  showSettingsState(false);
  document.getElementById('settingsModal').classList.add('hidden');
}

export async function saveSettings() {
  if (checkingKey) return;
  const apiKey = document.getElementById('apiKeyInput').value.trim();
  const textModel = document.getElementById('textModelInput').value.trim() || DEFAULT_TEXT_MODEL;
  const imageModel = document.getElementById('imageModelInput').value.trim() || DEFAULT_IMAGE_MODEL;
  // Only a new key is checked: model names can be saved offline, and an emptied field removes the key.
  if (apiKey && apiKey !== state.apiKey) {
    const visit = settingsVisit;
    showSettingsState(true);
    const result = await checkKey(apiKey);
    if (visit !== settingsVisit) return;
    showSettingsState(false, KEY_PROBLEMS[result]);
    if (result !== 'valid') return;
  }
  state.apiKey = apiKey;
  state.textModel = textModel;
  state.imageModel = imageModel;
  saveApiKey(state.apiKey).catch(() => addLog('warn', 'Settings', 'Could not save the key. It will last until you close the app.'));
  localStorage.setItem('komagen_text_model', state.textModel);
  localStorage.setItem('komagen_image_model', state.imageModel);
  const lbl = document.getElementById('apiBtnLabel'); if (lbl) lbl.textContent = state.apiKey ? 'Ready' : 'API';
  addLog('info', 'Settings', `Saved. Text: ${state.textModel} | Image: ${state.imageModel}`);
  closeSettings();
  announceKey();
}

export function syncRtlUI() {
  const active = Boolean(state.isRTL);
  const btn = document.getElementById('rtlToggleBtn');
  const badge = document.getElementById('rtlBadge');
  const track = document.getElementById('rtlSwitchTrack');
  const thumb = document.getElementById('rtlSwitchThumb');
  const readerBtn = document.getElementById('readerRtlBtn');

  if (btn) {
    btn.setAttribute('aria-checked', String(active));
    btn.className = active
      ? 'w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs bg-[#7C5CFC]/15 border-[#7C5CFC]/50 text-[#e9d5ff] transition'
      : 'w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs bg-white/5 border-white/10 text-zinc-300 transition';
  }
  if (badge) {
    badge.textContent = active ? 'RTL ON' : 'LTR';
    badge.className = active ? 'font-mono text-[10px] font-bold text-[#e9d5ff]' : 'font-mono text-[10px] text-zinc-400';
  }
  if (track) {
    track.className = active
      ? 'w-10 h-5 rounded-full bg-[#7C5CFC] p-0.5 flex items-center transition'
      : 'w-10 h-5 rounded-full bg-white/15 p-0.5 flex items-center transition';
  }
  if (thumb) {
    thumb.className = active
      ? 'w-4 h-4 rounded-full bg-white transition-transform translate-x-5'
      : 'w-4 h-4 rounded-full bg-zinc-300 transition-transform translate-x-0';
  }
  if (readerBtn) {
    readerBtn.textContent = state.readerRTL ? 'RTL' : 'LTR';
    readerBtn.className = state.readerRTL
      ? 'reader-glass rounded-full px-2.5 py-1.5 text-[11px] font-mono text-[#d8b4fe] hover:bg-white/10'
      : 'reader-glass rounded-full px-2.5 py-1.5 text-[11px] font-mono text-zinc-300 hover:bg-white/10';
  }
}

export function toggleReaderRTL() {
  state.readerRTL = !state.readerRTL;
  syncRtlUI();
}

export function toggleRTL() {
  state.isRTL = !state.isRTL;
  syncRtlUI();
}

export function renderSelectors() {
  document.getElementById('genreChips').innerHTML = GENRES.map(g =>
    `<button onclick="state.genreId='${g.id}'; renderSelectors();" class="px-3 py-1.5 rounded-lg text-xs font-medium border ${state.genreId === g.id ? 'bg-[#7C5CFC]/20 border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-400'}">${g.label}</button>`
  ).join('');
  const sel = document.getElementById('styleSelect');
  if (!sel.children.length) {
    sel.innerHTML = ART_STYLES.map(s => `<option value="${s.id}" class="bg-[#141418]">${s.label}</option>`).join('');
    sel.onchange = () => { state.styleId = sel.value; };
  }
  document.getElementById('pageCountBtns').innerHTML = [1,2,3,4].map(n =>
    `<button onclick="state.pageCount=${n}; renderSelectors();" class="py-2 rounded-xl text-xs font-semibold border ${state.pageCount === n ? 'bg-[#7C5CFC] border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-400'}">${n}P</button>`
  ).join('');
  document.getElementById('pageCountLabel').textContent = `${state.pageCount} ${state.pageCount === 1 ? 'Page' : 'Pages'}`;
}

export let _confirmResolver = null;

export function confirmAction(title, message, okLabel = 'Confirm') {
  return new Promise((resolve) => {
    _confirmResolver = resolve;
    const modal = document.getElementById('confirmModal');
    document.getElementById('confirmTitle').textContent = title || 'Confirm Action';
    document.getElementById('confirmMessage').textContent = message || 'Are you sure you want to continue?';
    document.getElementById('confirmOkBtn').textContent = okLabel;
    modal.classList.remove('hidden');
  });
}

export function resolveConfirm(accepted) {
  document.getElementById('confirmModal').classList.add('hidden');
  const r = _confirmResolver;
  _confirmResolver = null;
  if (typeof r === 'function') r(Boolean(accepted));
}
