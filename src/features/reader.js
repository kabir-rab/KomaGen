import { syncRtlUI } from './settings.js';
import { stampPage } from './watermark.js';
import { coverFor, renderCover } from './compose.js';
import { escapeHtml } from './security.js';
import { state } from './state.js';
import { refreshIcons } from './gates.js';
import { addLog } from './console.js';
import { ringMarkup } from './ring.js';

export function getTotalSlides() {
  const n = state.activeStory?.pages?.length || 0;
  return n + 2; // Cover + pages + End Screen
}

export function toggleReaderControls() {
  state.readerControlsVisible = !state.readerControlsVisible;
  localStorage.setItem('komagen_reader_controls', String(state.readerControlsVisible));
  syncReaderControlsVisibility();
}

export function syncReaderControlsVisibility() {
  const hidden = !state.readerControlsVisible;
  ['readerPrevBtn', 'readerNextBtn', 'mobilePrevBtn', 'mobileNextBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('is-hidden-mode', hidden);
  });
  const dot = document.getElementById('controlsToggleDot');
  if (dot) dot.className = state.readerControlsVisible ? 'w-2 h-2 rounded-full bg-[#7C5CFC]' : 'w-2 h-2 rounded-full bg-zinc-500';
}

export function toggleReaderOverlayUI(force) {
  state.readerUiVisible = typeof force === 'boolean' ? force : !state.readerUiVisible;
  const top = document.getElementById('readerTopBar');
  const bot = document.getElementById('readerBottomBar');
  const prog = document.getElementById('readerProgressTrack');
  if (top) top.classList.toggle('reader-ui-hidden', !state.readerUiVisible);
  if (bot) bot.classList.toggle('reader-ui-hidden-bottom', !state.readerUiVisible);
  if (prog) prog.style.opacity = state.readerUiVisible ? '1' : '0.35';
}

export function clampPan() {
  const vp = document.getElementById('readerViewport');
  if (!vp || state.zoom <= 1) {
    state.panX = 0;
    state.panY = 0;
    return;
  }
  const rect = vp.getBoundingClientRect();
  const maxPanX = Math.max(0, (rect.width * (state.zoom - 1)) / 2);
  const maxPanY = Math.max(0, (rect.height * (state.zoom - 1)) / 2);
  state.panX = Math.max(-maxPanX, Math.min(maxPanX, state.panX));
  state.panY = Math.max(-maxPanY, Math.min(maxPanY, state.panY));
}

export function applyActiveSlideZoom(animate = true) {
  const inner = document.querySelector(`.reader-slide[data-slide="${state.readerSlide}"] .reader-slide-inner`);
  if (inner) {
    inner.classList.toggle('dragging', !animate);
    inner.style.transform = `translate3d(${state.panX}px, ${state.panY}px, 0) scale(${state.zoom})`;
  }
  const zl = document.getElementById('zoomLabel');
  if (zl) zl.textContent = `${Math.round(state.zoom * 100)}%`;
}

export function resetZoom() {
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  applyActiveSlideZoom(true);
}

export function adjustZoom(delta) {
  if (state.readerSlide === 0 || state.readerSlide >= getTotalSlides() - 1) return;
  state.zoom = Math.min(4, Math.max(1, Number((state.zoom + delta).toFixed(2))));
  clampPan();
  applyActiveSlideZoom(true);
}

// The cover slide for stories without a title page, and for one that could not be drawn.
function plainCover(story) {
  const pages = story.pages || [];
  return `
      <div class="reader-slide-inner reader-cover px-6 pt-14 pb-24">
        <div class="cover-enter relative w-full max-w-sm h-full overflow-hidden border border-white/15 shadow-2xl bg-[#141418]">
          <img data-stamp src="${escapeHtml(pages[0] || '')}" alt="Cover" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex flex-col justify-end p-6 gap-3 reader-cover-text">
            <span class="self-start text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#7C5CFC]/30 border border-[#7C5CFC]/50 text-[#e9d5ff]">Cover · ${pages.length} Pages</span>
            <h3 class="text-2xl font-bold text-white tracking-tight">${escapeHtml(story.title || 'Untitled Manga')}</h3>
            ${startButton('mt-1 self-start')}
          </div>
        </div>
      </div>`;
}

const startButton = (place) => `
  <button type="button" onclick="goToReaderSlide(1)" class="pill-btn ${place} px-5 py-2.5 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
    <span>Start Reading</span>
    <span class="swipe-pulse">→</span>
  </button>`;

// The finished title page, whole. The padding keeps it clear of the reader's own bars and arrows.
const titlePage = () => `
      <div class="reader-slide-inner reader-title flex-col gap-3 px-3 sm:px-16 pt-14 pb-28">
        <div class="cover-enter relative flex-1 min-h-0 w-full">
          <div data-cover-wait role="status" class="absolute inset-0 flex items-center justify-center">${ringMarkup({ size: 56 })}<span class="sr-only">Drawing the title page...</span></div>
          <img data-cover alt="Title page" class="hidden absolute inset-0 m-auto max-w-full max-h-full object-contain shadow-2xl" />
        </div>
        ${startButton('shrink-0')}
      </div>`;

function stampImages(story, root) {
  root.querySelectorAll('img[data-stamp]').forEach((img) => {
    stampPage(story, img.getAttribute('src'), undefined, Number(img.dataset.page) || 0).then((url) => { img.src = url; }).catch(() => {});
  });
}

// Drawing takes a moment. If the reader was rebuilt meanwhile, `slide` is no longer on the page.
async function showTitlePage(story, slide) {
  try {
    const url = await renderCover(story);
    if (!slide.isConnected) return;
    const img = slide.querySelector('img[data-cover]');
    img.src = url;
    await img.decode();
    img.classList.remove('hidden');
    slide.querySelector('[data-cover-wait]').remove();
  } catch (e) {
    if (!slide.isConnected) return;
    addLog('warn', 'Reader', e.message);
    slide.innerHTML = plainCover(story);
    stampImages(story, slide);
  }
}

export function buildReaderSlides() {
  const track = document.getElementById('readerTrack');
  if (!track) return;
  const story = state.activeStory;
  const pages = story.pages || [];
  const hasTitlePage = Boolean(coverFor(story));

  const coverSlide = `
    <div class="reader-slide" data-slide="0">${hasTitlePage ? titlePage() : plainCover(story)}
    </div>`;

  const pageSlides = pages.map((srcImg, idx) => `
    <div class="reader-slide" data-slide="${idx + 1}">
      <div class="reader-slide-inner p-3 sm:p-5">
        <img data-stamp data-page="${idx + 1}" src="${escapeHtml(srcImg)}" alt="Page ${idx + 1}" class="max-w-full max-h-full object-contain shadow-2xl" />
      </div>
    </div>`).join('');

  const endSlide = `
    <div class="reader-slide" data-slide="${pages.length + 1}">
      <div class="reader-slide-inner reader-end px-6 pt-14 pb-24">
        <div class="end-card-in relative w-full max-w-sm rounded-3xl bg-[#141418]/95 border border-white/15 p-7 text-center space-y-4 overflow-hidden shadow-2xl">
          <span class="sparkle-dot bg-[#7C5CFC]" style="top:16%;left:18%;animation-delay:0s"></span>
          <span class="sparkle-dot bg-emerald-400" style="top:24%;right:20%;animation-delay:0.5s"></span>
          <span class="sparkle-dot bg-amber-300" style="bottom:22%;left:26%;animation-delay:1s"></span>
          <div class="reader-end-tick w-14 h-14 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-2xl text-emerald-300">✓</div>
          <div class="space-y-1">
            <div class="text-[11px] uppercase tracking-widest text-[#c4b5fd] font-semibold">Issue Complete</div>
            <h3 class="text-2xl font-bold text-white">The End</h3>
            <p class="text-xs text-zinc-400">You finished "${escapeHtml(story.title || 'Untitled Manga')}".</p>
          </div>
          <div class="reader-end-actions flex flex-col gap-2 pt-1">
            <button type="button" onclick="goToReaderSlide(0)" class="pill-btn w-full py-3 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-xs font-semibold">Read Again</button>
            <button type="button" onclick="switchTab('library')" class="pill-btn w-full py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-200 text-xs font-semibold">Back to Library</button>
          </div>
        </div>
      </div>
    </div>`;

  track.innerHTML = coverSlide + pageSlides + endSlide;
  stampImages(story, track);
  if (hasTitlePage) showTitlePage(story, track.querySelector('.reader-slide[data-slide="0"]'));
}

export function goToReaderSlide(idx, animate = true) {
  const total = getTotalSlides();
  state.readerSlide = Math.max(0, Math.min(total - 1, Number(idx) || 0));
  state.pageIndex = Math.max(0, Math.min((state.activeStory?.pages?.length || 1) - 1, state.readerSlide - 1));
  resetZoom();

  const track = document.getElementById('readerTrack');
  if (track) {
    track.classList.toggle('dragging', !animate);
    track.style.transform = `translate3d(${-state.readerSlide * 100}%, 0, 0)`;
  }

  const scrubber = document.getElementById('readerScrubber');
  if (scrubber) {
    scrubber.max = String(Math.max(1, total - 1));
    scrubber.value = String(state.readerSlide);
  }

  const fill = document.getElementById('readerProgressFill');
  if (fill) {
    const pct = total > 1 ? (state.readerSlide / (total - 1)) * 100 : 100;
    fill.style.width = `${pct}%`;
  }

  const titleBadge = document.getElementById('readerTitleBadge');
  if (titleBadge) titleBadge.textContent = state.activeStory?.title || 'Neon Seed';

  const pageLabel = document.getElementById('readerPageLabel');
  const pagesLen = state.activeStory?.pages?.length || 0;
  if (pageLabel) {
    if (state.readerSlide === 0) pageLabel.textContent = 'Cover';
    else if (state.readerSlide >= total - 1) pageLabel.textContent = 'End';
    else pageLabel.textContent = `Page ${state.readerSlide} / ${pagesLen}`;
  }

  const atStart = state.readerSlide <= 0;
  const atEnd = state.readerSlide >= total - 1;
  ['readerPrevBtn', 'mobilePrevBtn'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.disabled = atStart;
  });
  ['readerNextBtn', 'mobileNextBtn'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.disabled = atEnd;
  });

  syncReaderControlsVisibility();
}

export function readerNext() {
  if (state.readerRTL && state.readerSlide > 0 && state.readerSlide < getTotalSlides() - 1) {
    goToReaderSlide(state.readerSlide - 1);
  } else {
    goToReaderSlide(state.readerSlide + 1);
  }
}

export function readerPrev() {
  if (state.readerRTL && state.readerSlide > 0 && state.readerSlide < getTotalSlides() - 1) {
    goToReaderSlide(state.readerSlide + 1);
  } else {
    goToReaderSlide(state.readerSlide - 1);
  }
}

export function readerLeft() { goToReaderSlide(state.readerSlide - 1); }

export function readerRight() { goToReaderSlide(state.readerSlide + 1); }

export function onScrubberInput(val) {
  const bubble = document.getElementById('scrubberBubble');
  const idx = Number(val) || 0;
  const total = getTotalSlides();
  if (bubble) {
    bubble.textContent = idx === 0 ? 'Cover' : idx >= total - 1 ? 'The End' : `Page ${idx}`;
    const pct = total > 1 ? (idx / (total - 1)) : 0;
    bubble.style.left = `${10 + pct * 80}%`;
    bubble.classList.remove('hidden');
  }
}

export function onScrubberCommit(val) {
  const bubble = document.getElementById('scrubberBubble');
  if (bubble) bubble.classList.add('hidden');
  goToReaderSlide(Number(val) || 0);
}

export function renderReader() {
  const hasStory = Boolean(state.activeStory?.pages?.length);
  document.getElementById('readerEmpty').classList.toggle('hidden', hasStory);
  document.getElementById('readerViewport').classList.toggle('hidden', !hasStory);
  if (!hasStory) return;
  if (state.directionFor !== state.activeStory) {
    state.directionFor = state.activeStory;
    state.readerRTL = Boolean(state.activeStory.isRTL);
    syncRtlUI();
  }
  buildReaderSlides();
  goToReaderSlide(state.readerSlide || 0, false);
}

export function syncFullscreenUI(active) {
  state.readerFullscreen = Boolean(active);
  const vp = document.getElementById('readerViewport');
  const icon = document.getElementById('fullscreenIcon');
  const label = document.getElementById('fullscreenLabel');
  const btn = document.getElementById('readerFullscreenBtn');
  if (vp) vp.classList.toggle('is-fullscreen', state.readerFullscreen);
  if (icon) { icon.innerHTML = `<i data-lucide="${state.readerFullscreen ? 'minimize-2' : 'maximize-2'}" class="w-3.5 h-3.5"></i>`; refreshIcons(); }
  if (label) label.textContent = state.readerFullscreen ? 'Exit' : 'Full';
  if (btn) {
    btn.classList.toggle('bg-[#7C5CFC]/30', state.readerFullscreen);
    btn.classList.toggle('border-[#7C5CFC]/60', state.readerFullscreen);
  }
}

export async function toggleReaderFullscreen() {
  const vp = document.getElementById('readerViewport');
  if (!vp) return;
  const isNativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  if (!state.readerFullscreen && !isNativeFs) {
    syncFullscreenUI(true);
    try {
      if (vp.requestFullscreen) await vp.requestFullscreen();
      else if (vp.webkitRequestFullscreen) vp.webkitRequestFullscreen();
    } catch (_) {
      // Fallback CSS fixed fullscreen remains active
    }
  } else {
    await exitReaderFullscreen();
  }
}

export async function exitReaderFullscreen() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch (_) {}
  syncFullscreenUI(false);
}
