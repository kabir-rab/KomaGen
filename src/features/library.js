import { escapeHtml } from './security.js';
import { state } from './state.js';
import { refreshIcons } from './gates.js';
import { renderReader } from './reader.js';
import { switchTab } from './ui.js';
import { confirmAction } from './settings.js';
import { persistStories } from './storage.js';
import { addLog } from './console.js';

export function renderLibrary() {
  const el = document.getElementById('libraryList');
  if (!state.stories.length) {
    el.innerHTML = '<div class="text-center py-8 text-xs text-zinc-500 border border-dashed border-white/10 rounded-xl">No saved stories yet.</div>';
    return;
  }
  el.innerHTML = state.stories.map((s, idx) =>
    `<div onclick="openStory(${idx})" class="p-3 rounded-xl bg-[#141418] border border-white/10 flex items-center justify-between gap-2 cursor-pointer">
      <div class="min-w-0">
        <div class="text-xs font-semibold text-white truncate">${escapeHtml(s.title)}</div>
        <div class="text-[10px] text-zinc-400">${s.pages.length}P • ${s.isRTL ? 'RTL' : 'LTR'}${s.version ? ` • Version ${Number(s.version)}` : ''}</div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button onclick="event.stopPropagation(); exportStoryPDFByIndex(${idx});" class="text-[11px] px-2.5 py-1 rounded-lg bg-[#7C5CFC]/20 hover:bg-[#7C5CFC]/30 border border-[#7C5CFC]/40 text-[#d8b4fe] font-medium">PDF</button>
        <button onclick="event.stopPropagation(); deleteStory(${idx});" title="Delete Story" aria-label="Delete Story" class="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
      </div>
    </div>`
  ).join('');
  refreshIcons();
}

export function openStory(idx) {
  state.activeStory = state.stories[idx];
  state.readerSlide = 0;
  state.pageIndex = 0;
  state.zoom = 1;
  renderReader();
  switchTab('read');
}

export async function deleteStory(idx) {
  const story = state.stories[idx];
  const title = story?.title || 'this story';
  const ok = await confirmAction(
    'Delete Story',
    `Are you sure you want to delete "${title}"? This cannot be undone.`,
    'Delete'
  );
  if (!ok) return;
  state.stories.splice(idx, 1);
  if (state.activeStory === story) state.activeStory = null;
  await persistStories();
  renderLibrary();
  addLog('info', 'Library', `Deleted story "${title}".`);
}

export const MOCK_COMIC_PAGES = (() => {
  const makeSvg = (pageNum, title, caption, accent, layoutType) => {
    const panels = layoutType === 'splash'
      ? `<rect x="18" y="18" width="564" height="764" rx="16" fill="#14141C" stroke="${accent}" stroke-width="3"/>
         <circle cx="300" cy="370" r="140" fill="${accent}" fill-opacity="0.18"/>
         <path d="M160 640 Q300 420 440 640 Z" fill="${accent}" fill-opacity="0.45"/>
         <rect x="44" y="670" width="320" height="76" rx="14" fill="#0A0A0C" stroke="#FFFFFF" stroke-opacity="0.35"/>
         <text x="64" y="716" fill="#FFFFFF" font-size="24" font-family="Inter, sans-serif" font-weight="700">${title}</text>`
      : `<rect x="18" y="18" width="340" height="360" rx="14" fill="#14141C" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2.5"/>
         <rect x="374" y="18" width="208" height="360" rx="14" fill="#181824" stroke="${accent}" stroke-width="2.5"/>
         <rect x="18" y="394" width="220" height="388" rx="14" fill="#181824" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2.5"/>
         <rect x="254" y="394" width="328" height="388" rx="14" fill="#14141C" stroke="${accent}" stroke-width="2.5"/>
         <circle cx="478" cy="198" r="64" fill="${accent}" fill-opacity="0.35"/>
         <rect x="38" y="420" width="265" height="62" rx="12" fill="#FFFFFF"/>
         <text x="54" y="458" fill="#0A0A0C" font-size="20" font-family="Inter, sans-serif" font-weight="700">${caption}</text>`;
    const svg = `<svg viewBox="0 0 600 800" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="600" height="800" fill="#0B0B10"/>
      ${panels}
      <text x="556" y="766" text-anchor="end" fill="#A1A1AA" font-size="18" font-family="monospace">PAGE ${pageNum}</text>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
  };
  return [
    makeSvg(1, 'NEON SEED', 'Rooftop dash!', '#7C5CFC', 'splash'),
    makeSvg(2, 'NEON SEED', 'Drone cornered!', '#38BDF8', 'grid'),
    makeSvg(3, 'NEON SEED', 'A glowing core.', '#A855F7', 'grid'),
    makeSvg(4, 'NEON SEED', 'Dawn breaks.', '#10B981', 'splash')
  ];
})();
