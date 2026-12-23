import { closeExtractModal, exportComicPDF, downloadCurrentPage, downloadAllPagesPNG } from '../../features/exporter.js';

export default function ExtractModal() {
  return (
    <div id="extractModal" className="hidden fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-white">
            Extract Comic
          </h3>
          <button onClick={(event) => { closeExtractModal(); }} className="text-zinc-400 hover:text-white">
            ✕
          </button>
        </div>
        <div className="space-y-2.5">
          <button onClick={(event) => { exportComicPDF(); }} id="exportPdfBtn" className="w-full p-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-left space-y-0.5">
            <div className="text-xs font-semibold text-white">
              Full Comic (Multi-Page PDF)
            </div>
            <div className="text-[11px] text-purple-100/80">
              Bundles all pages into a single printable PDF file.
            </div>
          </button>
          <button onClick={(event) => { downloadCurrentPage(); }} className="w-full p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left space-y-0.5">
            <div className="text-xs font-semibold text-white">
              Current Page Only (PNG)
            </div>
            <div className="text-[11px] text-zinc-400">
              Saves the page you are currently viewing.
            </div>
          </button>
          <button onClick={(event) => { downloadAllPagesPNG(); }} className="w-full p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left space-y-0.5">
            <div className="text-xs font-semibold text-white">
              All Pages Separately (PNGs)
            </div>
            <div className="text-[11px] text-zinc-400">
              Downloads each page as its own image file.
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
