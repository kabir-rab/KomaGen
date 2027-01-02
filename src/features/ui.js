import { state } from './state.js';
import { renderReader } from './reader.js';

export function toggleHeroGuide() { document.getElementById('heroGuideBox').classList.toggle('hidden'); }

export function fillEdit(prefix) { const input = document.getElementById('heroEditPrompt'); input.value = prefix; input.focus(); }

export function showRateLimit(seconds) {
  const banner = document.getElementById('rateLimitBanner');
  banner.classList.remove('hidden');
  const resetAt = Date.now() + seconds * 1000;
  if (state.rateLimitTimer) clearInterval(state.rateLimitTimer);
  const tick = () => {
    const rem = Math.max(0, Math.ceil((resetAt - Date.now()) / 1000));
    document.getElementById('rateLimitText').textContent = rem > 0
      ? `Retry in ${rem}s (estimated reset at ${new Date(resetAt).toLocaleTimeString()}).`
      : 'Cooldown complete — you can retry now.';
    if (rem <= 0) clearInterval(state.rateLimitTimer);
  };
  tick();
  state.rateLimitTimer = setInterval(tick, 1000);
}

export function dismissRateLimit() {
  document.getElementById('rateLimitBanner').classList.add('hidden');
  if (state.rateLimitTimer) clearInterval(state.rateLimitTimer);
}

export const TAB_EVENT = 'komagen:tab';

export function switchTab(tab) {
  ['projects', 'hero', 'cast', 'create', 'library', 'read'].forEach(t => {
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
  });
  if (tab === 'read') renderReader();
  // Hero, cast and story are inside a project.
  const navTab = ['hero', 'cast', 'create'].includes(tab) ? 'projects' : tab;
  window.dispatchEvent(new CustomEvent(TAB_EVENT, { detail: tab }));
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === navTab;
    btn.classList.toggle('text-[#7C5CFC]', active);
    btn.classList.toggle('font-semibold', active);
    btn.classList.toggle('text-zinc-500', !active);
  });
}
