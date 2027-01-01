import { switchTab } from '../../features/ui.js';
import { toggleReaderRTL } from '../../features/settings.js';
import { toggleReaderControls, toggleReaderFullscreen, readerPrev, readerNext, onScrubberInput, onScrubberCommit, resetZoom } from '../../features/reader.js';
import { openExtractModal } from '../../features/exporter.js';

export default function ReadTab() {
  return (
    <section id="tab-read" className="hidden w-full">
      <div id="readerEmpty" className="hidden text-center py-16 px-6 border border-dashed border-white/10 rounded-2xl">
        <h2 className="text-lg font-semibold">No story selected</h2>
        <p className="mt-2 text-sm text-zinc-400">Choose a story from your library to start reading.</p>
        <button type="button" onClick={() => switchTab('library')} className="mt-5 h-11 px-5 rounded-xl bg-[#7C5CFC] hover:bg-[#6d4ee8] text-sm font-semibold">
          Load from library
        </button>
      </div>
      <div id="readerViewport" className="reader-shell">
        <div id="readerProgressTrack" className="absolute top-0 inset-x-0 h-1 bg-white/10 z-30 transition-opacity duration-200">
          <div id="readerProgressFill" className="h-full bg-[#7C5CFC] transition-all duration-300" style={{ "width": "0%" }} />
        </div>
        <div id="readerTopBar" className="absolute top-3 inset-x-3 z-30 flex items-center justify-between gap-2 transition-all duration-250">
          <div className="reader-glass rounded-full px-3.5 py-1.5 flex items-center gap-2 min-w-0">
            <span id="readerTitleBadge" className="text-xs font-semibold text-white truncate max-w-[140px] sm:max-w-[220px]">
              Neon Seed
            </span>
            <span id="readerPageLabel" className="text-[11px] font-mono text-[#c4b5fd] shrink-0">
              Cover
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={(event) => { toggleReaderRTL(); }} id="readerRtlBtn" className="reader-glass rounded-full px-2.5 py-1.5 text-[11px] font-mono text-zinc-300 hover:bg-white/10" title="Toggle Japanese Right-to-Left">
              LTR
            </button>
            <button type="button" onClick={(event) => { toggleReaderControls(); }} id="readerControlsToggle" className="reader-glass rounded-full w-8 h-8 flex items-center justify-center text-white hover:bg-white/10" title="Toggle on-screen buttons" aria-label="Toggle on-screen buttons">
              <span id="controlsToggleDot" className="w-2 h-2 rounded-full bg-[#7C5CFC]" />
            </button>
            <button type="button" onClick={(event) => { toggleReaderFullscreen(); }} id="readerFullscreenBtn" className="reader-glass rounded-full px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10 flex items-center gap-1" title="Toggle Fullscreen (F)">
              <span id="fullscreenIcon" className="flex items-center">
                <i data-lucide="maximize-2" className="w-3.5 h-3.5" />
              </span>
              <span id="fullscreenLabel" className="hidden sm:inline">
                Full
              </span>
            </button>
            <button type="button" onClick={(event) => { openExtractModal(); }} title="Download Comic" aria-label="Download Comic" className="reader-glass rounded-full w-8 h-8 flex items-center justify-center text-zinc-200 hover:bg-white/10">
              <i data-lucide="download" className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div id="readerTrack" className="reader-track" />
        <button type="button" id="readerPrevBtn" onClick={(event) => { readerPrev(); }} aria-label="Previous Page" className="reader-nav-pill reader-glass hidden sm:flex fixed_or_abs absolute left-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full items-center justify-center text-white text-xl hover:bg-[#7C5CFC]/40 disabled:opacity-25 disabled:cursor-not-allowed">
          <i data-lucide="chevron-left" className="w-5 h-5" />
        </button>
        <button type="button" id="readerNextBtn" onClick={(event) => { readerNext(); }} aria-label="Next Page" className="reader-nav-pill reader-glass hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full items-center justify-center text-white text-xl hover:bg-[#7C5CFC]/40 disabled:opacity-25 disabled:cursor-not-allowed">
          <i data-lucide="chevron-right" className="w-5 h-5" />
        </button>
        <div id="readerBottomBar" className="absolute bottom-3 inset-x-3 z-30 flex flex-col gap-2 transition-all duration-250">
          <div className="reader-glass rounded-2xl px-3.5 py-2.5 flex flex-col gap-1.5 relative">
            <div id="scrubberBubble" className="hidden absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#7C5CFC] text-white text-[11px] font-mono font-semibold shadow-lg">
              Page 1
            </div>
            <div className="flex items-center gap-3">
              <button type="button" id="mobilePrevBtn" onClick={(event) => { readerPrev(); }} className="reader-nav-pill sm:hidden w-8 h-8 rounded-full bg-white/10 text-white text-base flex items-center justify-center disabled:opacity-25">
                ‹
              </button>
              <input id="readerScrubber" type="range" min="0" max="1" defaultValue="0" onInput={(event) => { onScrubberInput(event.currentTarget.value); }} onChange={(event) => { onScrubberCommit(event.currentTarget.value); }} className="reader-scrubber flex-1" aria-label="Page Scrubber" />
              <button type="button" id="mobileNextBtn" onClick={(event) => { readerNext(); }} className="reader-nav-pill sm:hidden w-8 h-8 rounded-full bg-white/10 text-white text-base flex items-center justify-center disabled:opacity-25">
                ›
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-zinc-400 px-0.5">
              <span id="readerHintText">
                Tap center to hide UI · Swipe or Arrow keys
              </span>
              <button type="button" onClick={(event) => { resetZoom(); }} id="zoomLabel" className="font-mono text-[#c4b5fd] hover:text-white">
                100%
              </button>
            </div>
          </div>
        </div>
      </div>
      <img id="readerImg" className="hidden" alt="" />
    </section>
  );
}
