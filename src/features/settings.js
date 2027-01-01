import { announceKey } from './keyCheck.js';
import { saveApiKey } from './security.js';
import { state } from './state.js';
import { ART_STYLES, DEFAULT_IMAGE_MODEL, DEFAULT_TEXT_MODEL, GENRES } from './config.js';
import { addLog } from './console.js';

export function openInfoModal() { document.getElementById('infoModal')?.classList.remove('hidden'); }

export function closeInfoModal() { document.getElementById('infoModal')?.classList.add('hidden'); }

export function openSettings() {
  document.getElementById('apiKeyInput').value = state.apiKey;
  document.getElementById('textModelInput').value = state.textModel;
  document.getElementById('imageModelInput').value = state.imageModel;
  document.getElementById('settingsModal').classList.remove('hidden');
}

export function closeSettings() { document.getElementById('settingsModal').classList.add('hidden'); }

export function saveSettings() {
  state.apiKey = document.getElementById('apiKeyInput').value.trim();
  state.textModel = document.getElementById('textModelInput').value.trim() || DEFAULT_TEXT_MODEL;
  state.imageModel = document.getElementById('imageModelInput').value.trim() || DEFAULT_IMAGE_MODEL;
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
