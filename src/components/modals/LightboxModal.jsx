import { handleLightboxBackdrop, toggleLightboxZoom, closeLightbox } from '../../features/lightbox.js';

export default function LightboxModal() {
  return (
    <div id="lightboxModal" onClick={(event) => { handleLightboxBackdrop(event); }} className="hidden fixed inset-0 bg-black/92 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl flex items-center justify-between gap-3 mb-3 text-xs">
        <span id="lightboxCaption" className="text-zinc-200 font-medium truncate">
          Preview
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={(event) => { toggleLightboxZoom(); }} id="lightboxZoomBtn" className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white">
            Fit
          </button>
          <button type="button" onClick={(event) => { closeLightbox(); }} className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-semibold">
            Close ✕
          </button>
        </div>
      </div>
      <div id="lightboxViewport" className="flex-1 w-full max-w-4xl overflow-auto flex items-center justify-center rounded-2xl border border-white/10 bg-[#0D0D11]">
        <img id="lightboxImg" className="max-w-full max-h-[82vh] object-contain transition-all duration-150 select-none" alt="Full Screen Preview" />
      </div>
    </div>
  );
}
