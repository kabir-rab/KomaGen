
import { addLog, renderLogs } from './console.js';
import { refreshIcons } from './gates.js';
import { closeLightbox } from './lightbox.js';
import { defaultHeroTraits, state, untouchedHeroTraits } from './state.js';
import { applyActiveSlideZoom, clampPan, exitReaderFullscreen, getTotalSlides, goToReaderSlide, resetZoom, syncFullscreenUI, toggleReaderFullscreen, toggleReaderOverlayUI } from './reader.js';
import { idbGet, idbSet, updateStorageMeter } from './storage.js';
import { renderSelectors, syncRtlUI } from './settings.js';
import { renderHero, setHeroStep } from './avatar.js';
import { renderLibrary } from './library.js';
import * as configModule from './config.js';
import * as stateModule from './state.js';
import * as consoleModule from './console.js';
import * as uiModule from './ui.js';
import * as gatesModule from './gates.js';
import * as avatarModule from './avatar.js';
import * as settingsModule from './settings.js';
import * as resetModule from './reset.js';
import * as storageModule from './storage.js';
import * as heroModule from './hero.js';
import * as apiModule from './api.js';
import * as safetyModule from './safety.js';
import * as loaderModule from './loader.js';
import * as generateModule from './generate.js';
import * as storyDraftModule from './storyDraft.js';
import * as lightboxModule from './lightbox.js';
import * as comicModule from './comic.js';
import * as libraryModule from './library.js';
import * as readerModule from './reader.js';
import * as exporterModule from './exporter.js';
import * as heroResetModule from './heroReset.js';

// Markup generated at runtime (library cards, reader slides) calls these by name.
Object.assign(window, configModule, stateModule, consoleModule, uiModule, gatesModule, avatarModule, settingsModule, resetModule, storageModule, heroModule, apiModule, safetyModule, loaderModule, generateModule, storyDraftModule, lightboxModule, comicModule, libraryModule, readerModule, exporterModule, heroResetModule);

let started = false;

/**
 * IndexedDB is the only store for the hero: null means cleared, undefined means never saved.
 * Only in the latter case is a hero that an older version left in localStorage moved across.
 */
async function loadHero() {
  const saved = await idbGet('hero');
  if (saved !== undefined) {
    localStorage.removeItem('komagen_hero');
    return saved;
  }
  let legacy = null;
  try {
    legacy = JSON.parse(localStorage.getItem('komagen_hero'));
  } catch (_) {}
  try {
    if (legacy) await idbSet('hero', legacy);
    localStorage.removeItem('komagen_hero');
  } catch (e) {
    addLog('warn', 'Storage', 'Could not migrate the saved hero: ' + e.message);
  }
  return legacy || undefined;
}

/** Puts the saved hero's text back into the form; a cleared hero leaves it blank. */
function fillHeroFields(hero) {
  if (hero === undefined) return;
  const name = document.getElementById('heroName');
  const desc = document.getElementById('heroDesc');
  if (name && !name.value) name.value = hero?.name || '';
  if (desc) desc.value = hero?.description || '';
}

/** Wires global listeners and restores saved data once the UI is mounted. */
export function boot() {
  if (started) return;
  started = true;
    window.addEventListener('error', (ev) => {
      addLog('error', 'WindowError', ev.message || 'Unhandled runtime error', `${ev.filename || ''}:${ev.lineno || ''}:${ev.colno || ''}`);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      const reason = ev.reason?.message || String(ev.reason || 'Unhandled promise rejection');
      addLog('error', 'PromiseRejection', reason, ev.reason?.stack || '');
    });
    refreshIcons();
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const lb = document.getElementById('lightboxModal');
        if (lb && !lb.classList.contains('hidden')) closeLightbox();
      }
    });
    state.readerSlide = 0;
 // 0 = Cover, 1..N = Pages, N+1 = End Screen
    state.readerUiVisible = true;
    state.readerControlsVisible = localStorage.getItem('komagen_reader_controls') !== 'false';
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    // Pointer/Touch Drag Swipe + Pinch Zoom + Double-Tap + Edge Taps
    (function initReaderV18Interactions() {
      const vp = document.getElementById('readerViewport');
      const track = document.getElementById('readerTrack');
      if (!vp || !track) return;

      let dragging = false;
      let mode = null; // 'swipe' | 'pan' | 'pinch'
      let startX = 0, startY = 0, startPanX = 0, startPanY = 0;
      let pinchDist0 = 0, pinchZoom0 = 1;
      let lastTap = 0, moved = false;

      const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

      function beginDrag(clientX, clientY) {
        dragging = true;
        moved = false;
        startX = clientX;
        startY = clientY;
        startPanX = state.panX;
        startPanY = state.panY;
        const onPage = state.readerSlide > 0 && state.readerSlide < getTotalSlides() - 1;
        mode = (onPage && state.zoom > 1.03) ? 'pan' : 'swipe';
        if (mode === 'swipe') track.classList.add('dragging');
      }

      function moveDrag(clientX, clientY) {
        if (!dragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;
        if (Math.hypot(dx, dy) > 7) moved = true;
        if (mode === 'pan') {
          state.panX = startPanX + dx;
          state.panY = startPanY + dy;
          clampPan();
          applyActiveSlideZoom(false);
        } else if (mode === 'swipe') {
          const width = vp.clientWidth || 1;
          const total = getTotalSlides();
          let offsetPx = dx;
          if ((state.readerSlide === 0 && dx > 0) || (state.readerSlide === total - 1 && dx < 0)) {
            offsetPx = dx * 0.28; // rubber-band resistance at ends
          }
          const basePct = -state.readerSlide * 100;
          const deltaPct = (offsetPx / width) * 100;
          track.style.transform = `translate3d(${basePct + deltaPct}%, 0, 0)`;
        }
      }

      function endDrag(clientX, clientY) {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('dragging');
        const dx = clientX - startX;
        const width = vp.clientWidth || 1;

        if (mode === 'swipe' && Math.abs(dx) > Math.min(72, width * 0.16)) {
          if (dx < 0) goToReaderSlide(state.readerSlide + 1);
          else goToReaderSlide(state.readerSlide - 1);
        } else if (mode === 'swipe') {
          goToReaderSlide(state.readerSlide, true);
        }
        mode = null;
      }

      vp.addEventListener('touchstart', (e) => {
        if (e.target.closest('button, input')) return;
        if (e.touches.length === 2 && state.readerSlide > 0 && state.readerSlide < getTotalSlides() - 1) {
          dragging = false;
          mode = 'pinch';
          moved = true;
          pinchDist0 = Math.max(1, dist(e.touches[0], e.touches[1]));
          pinchZoom0 = state.zoom || 1;
          return;
        }
        if (e.touches.length === 1) {
          beginDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      vp.addEventListener('touchmove', (e) => {
        if (mode === 'pinch' && e.touches.length === 2) {
          e.preventDefault();
          const nextZ = Math.min(4, Math.max(1, pinchZoom0 * (dist(e.touches[0], e.touches[1]) / pinchDist0)));
          state.zoom = Number(nextZ.toFixed(2));
          clampPan();
          applyActiveSlideZoom(false);
          return;
        }
        if (dragging && e.touches.length === 1) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });

      vp.addEventListener('touchend', (e) => {
        if (mode === 'pinch') {
          if (state.zoom <= 1.06) resetZoom();
          else { clampPan(); applyActiveSlideZoom(true); }
          mode = null;
          return;
        }
        const t = e.changedTouches?.[0];
        if (!t) return;
        const wasTap = !moved && e.touches.length === 0;
        endDrag(t.clientX, t.clientY);
        if (wasTap) handleTapNavigation(t.clientX, t.clientY);
      }, { passive: true });

      vp.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.target.closest('button, input')) return;
        beginDrag(e.clientX, e.clientY);
      });
      window.addEventListener('mousemove', (e) => {
        if (dragging) moveDrag(e.clientX, e.clientY);
      });
      window.addEventListener('mouseup', (e) => {
        if (!dragging) return;
        const wasClick = !moved;
        endDrag(e.clientX, e.clientY);
        if (wasClick) handleTapNavigation(e.clientX, e.clientY);
      });

      function handleTapNavigation(clientX, clientY) {
        const rect = vp.getBoundingClientRect();
        const relX = (clientX - rect.left) / Math.max(1, rect.width);
        const onPage = state.readerSlide > 0 && state.readerSlide < getTotalSlides() - 1;
        const now = Date.now();
        if (onPage && now - lastTap < 300) {
          lastTap = 0;
          if (state.zoom > 1.05) {
            resetZoom();
          } else {
            state.zoom = 2.25;
            state.panX = ((rect.left + rect.width / 2) - clientX) * 0.7;
            state.panY = ((rect.top + rect.height / 2) - clientY) * 0.7;
            clampPan();
            applyActiveSlideZoom(true);
          }
          return;
        }
        lastTap = now;
        if (relX <= 0.15) goToReaderSlide(state.readerSlide - 1);
        else if (relX >= 0.85) goToReaderSlide(state.readerSlide + 1);
        else toggleReaderOverlayUI();
      }

      document.addEventListener('keydown', (e) => {
        const readTab = document.getElementById('tab-read');
        if (!readTab || readTab.classList.contains('hidden')) return;
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          goToReaderSlide(state.readerSlide + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goToReaderSlide(state.readerSlide - 1);
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          toggleReaderFullscreen();
        } else if (e.key === 'Escape' && state.readerFullscreen) {
          e.preventDefault();
          exitReaderFullscreen();
        }
      });
    })();
    state.readerFullscreen = false;
    document.addEventListener('fullscreenchange', () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      syncFullscreenUI(active);
    });
    document.addEventListener('webkitfullscreenchange', () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      syncFullscreenUI(active);
    });
    // Init (hydrate maximum storage via IndexedDB)
    (async function initStorage() {
      try {
        const hero = await loadHero();
        state.hero = hero || null;
        fillHeroFields(hero);
      } catch (_) {}
      try {
        const dbStories = await idbGet('stories');
        if (Array.isArray(dbStories)) state.stories = dbStories;
      } catch (_) {}
      renderSelectors();
      syncRtlUI();
      renderHero();
      renderLibrary();
      renderLogs();
      refreshIcons();
      await updateStorageMeter();
    })();
    // ==================== v15 5-STEP HERO ONBOARDING LOGIC ====================
    state.heroTraits = defaultHeroTraits();
    state.heroHasGenerated = false;
    state.heroStep = 1;
    state.heroTraitsTouched = untouchedHeroTraits();
    // Initialize directly into Step 1 of the new flow
    setTimeout(() => setHeroStep(1), 0);
}
