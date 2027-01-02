import { updateHeroTrait, onHeroEditPromptInput, resetHeroPicks, runHeroGeneration, setHeroStep, goToHeroStep } from '../../features/avatar.js';
import { undoHeroEdit } from '../../features/hero.js';
import { BackStep } from '../shared/StepBar.jsx';
import LookControls from '../shared/LookControls.jsx';

export default function StepCustomize() {
  return (
    <div id="hero-step-4" className="hidden hero-step-panel space-y-3.5">
      <LookControls ids={{ hairStyle: 'custHairStyle', outfit: 'custOutfit', hairSwatches: 'hairColorSwatches', skinSwatches: 'skinColorSwatches' }} onPick={updateHeroTrait} />
      <div>
        <input id="heroEditPrompt" type="text" onInput={(event) => { onHeroEditPromptInput(); }} placeholder="Pick presets above and/or type custom tweaks (all sent together)" className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#7C5CFC]" />
      </div>
      <div className="space-y-2 pt-1">
        <button type="button" onClick={(event) => { runHeroGeneration('edit'); }} id="applyEditBtn" className="pill-btn w-full py-3 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-xs font-semibold shadow-lg shadow-[#7C5CFC]/20">
          {" Apply Changes / Regenerate "}
        </button>
        <button type="button" id="undoEditBtn" onClick={(event) => { undoHeroEdit(); resetHeroPicks(); }} className="hidden pill-btn w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold">
          {" Undo last change "}
        </button>
        <button type="button" onClick={(event) => { setHeroStep(5); }} className="pill-btn w-full py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold">
          {" Finalize Character "}
        </button>
        <BackStep step={4} onClick={() => goToHeroStep(3)} />
      </div>
    </div>
  );
}
