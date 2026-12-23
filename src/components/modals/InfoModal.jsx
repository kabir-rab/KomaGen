import { closeInfoModal } from '../../features/settings.js';

export default function InfoModal() {
  return (
    <div id="infoModal" onClick={(event) => { if(event.target===event.currentTarget) closeInfoModal(); }} className="hidden fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#7C5CFC]/20 border border-[#7C5CFC]/40 flex items-center justify-center text-[#d8b4fe]">
              <i data-lucide="info" className="w-4 h-4" />
            </span>
            <h3 className="font-semibold text-base text-white">
              How KomaGen Works
            </h3>
          </div>
          <button type="button" onClick={(event) => { closeInfoModal(); }} className="text-zinc-400 hover:text-white">
            ✕
          </button>
        </div>
        <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
          <div className="p-3 rounded-xl bg-black/35 border border-white/5 flex gap-2.5">
            <i data-lucide="user-round" className="w-4 h-4 text-[#c4b5fd] shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">
                1. Hero Studio:
              </strong>
              {" Name your character, pick text or photo upload, customize traits, and lock your hero."}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-white/5 flex gap-2.5">
            <i data-lucide="pen-line" className="w-4 h-4 text-[#c4b5fd] shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">
                2. Story Studio:
              </strong>
              {" Draft a plot, edit the storyline & dynamic panel layouts, then render manga pages."}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-white/5 flex gap-2.5">
            <i data-lucide="book-open" className="w-4 h-4 text-[#c4b5fd] shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">
                {"3. Reader & Download:"}
              </strong>
              {" Swipe or use arrow keys, pinch/double-tap to zoom, toggle fullscreen ("}
              <kbd className="px-1 py-0.5 rounded bg-white/10 text-[10px]">
                F
              </kbd>
              {"), and tap "}
              <i data-lucide="download" className="w-3.5 h-3.5 inline-block align-text-bottom" />
              {" to export PDF or PNGs."}
            </div>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={(event) => { closeInfoModal(); }} className="px-4 py-2 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-xs font-semibold text-white">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
