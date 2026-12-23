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
        <ol className="list-decimal pl-5 space-y-2.5 text-xs text-zinc-300 leading-relaxed max-h-[55vh] overflow-y-auto">
          <li><strong className="text-white">Add your API key.</strong> Paste a Gemini API key. The app checks it with Google before you can start.</li>
          <li><strong className="text-white">Name your hero.</strong> Type a character name and tap Next.</li>
          <li><strong className="text-white">Choose how to create.</strong> Describe your hero in words, or upload a picture you have permission to use.</li>
          <li><strong className="text-white">Customise and lock.</strong> Adjust hair, colours and outfit, then finalise your hero.</li>
          <li><strong className="text-white">Write the story.</strong> In Story Studio, enter a plot, then edit the storyline and panel layouts.</li>
          <li><strong className="text-white">Render the pages.</strong> Generate the manga pages. This needs an internet connection.</li>
          <li><strong className="text-white">Read and export.</strong> Open a story from your library, swipe or use the arrow keys, then export it as PDF or PNG.</li>
        </ol>
        <div className="flex justify-end">
          <button type="button" onClick={(event) => { closeInfoModal(); }} className="px-4 py-2 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-xs font-semibold text-white">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
