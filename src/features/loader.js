import { setRing } from './ring.js';

export const FUN_LOADER_LINES = [
  { emoji: '⚡', msg: 'Charging anime aura & dramatic rim lighting...' },
  { emoji: '✒️', msg: 'Dipping the G-pen for crisp manga ink lines...' },
  { emoji: '🌀', msg: 'Drawing speed lines so the wind looks faster...' },
  { emoji: '✨', msg: 'Locking facial likeness so your hero stays iconic...' },
  { emoji: '🎬', msg: 'Framing panels like a midnight shonen finale...' }
];

export let _loaderCycle = null;

/** `still` ({ emoji, line }) replaces the rotating art lines, for waits that draw nothing. */
export function showLoaderOverlay(title = 'Generating Magic', still) {
  const overlay = document.getElementById('loaderOverlay');
  const titleEl = document.getElementById('loaderTitle');
  const msgEl = document.getElementById('loaderMessage');
  const emojiEl = document.getElementById('loaderEmoji');
  if (!overlay) return;
  if (titleEl) titleEl.textContent = title;
  let i = 0;
  const tick = () => {
    const item = FUN_LOADER_LINES[i % FUN_LOADER_LINES.length];
    if (emojiEl) emojiEl.textContent = item.emoji;
    if (msgEl) msgEl.textContent = item.msg;
    i++;
  };
  if (_loaderCycle) { clearInterval(_loaderCycle); _loaderCycle = null; }
  if (still) {
    if (emojiEl) emojiEl.textContent = still.emoji;
    if (msgEl) msgEl.textContent = still.line;
  } else {
    tick();
    _loaderCycle = setInterval(tick, 1700);
  }
  setLoaderProgress();
  overlay.classList.remove('hidden');
}

export function hideLoaderOverlay() {
  if (_loaderCycle) { clearInterval(_loaderCycle); _loaderCycle = null; }
  const overlay = document.getElementById('loaderOverlay');
  if (overlay) overlay.classList.add('hidden');
}

/** Shows how far a known amount of work has got, e.g. setLoaderProgress(2, 3, 'Page 2 of 3'). No arguments: unknown. */
export function setLoaderProgress(done, total, label = '') {
  setRing(document.querySelector('#loaderOverlay .kg-ring'), total ? done / total : null);
  const count = document.getElementById('loaderCount');
  if (count) count.textContent = label;
}
