import { setStoryStep } from '../../features/gates.js';
import { switchTab } from '../../features/ui.js';
import { renderComicPages } from '../../features/comic.js';
import PrintToggle from './PrintToggle.jsx';

export default function StepPreview() {
  return (
    <div id="story-step-3" className="hidden space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          {"Scene & Panel Script Preview"}
        </h3>
        <button onClick={(event) => { setStoryStep(2); }} className="text-xs text-[#c4b5fd] hover:text-white">
          Edit Plot
        </button>
      </div>
      <div id="scenePreviewList" className="space-y-3" />
      <div id="comicGateNote" className="hidden text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
        <span id="comicGateText">
          Complete both Character and Story before generating the comic.
        </span>
        <button type="button" id="comicGateHeroBtn" onClick={(event) => { switchTab('hero'); }} className="text-[#c4b5fd] underline shrink-0">
          Go to Hero
        </button>
      </div>
      <PrintToggle />
      <button onClick={(event) => { renderComicPages(); }} id="genComicBtn" className="w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20 disabled:opacity-45 disabled:cursor-not-allowed">
        {" Confirm & Generate Comic Pages "}
      </button>
    </div>
  );
}
