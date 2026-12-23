import { chooseHeroMode, setHeroStep } from '../../features/avatar.js';

export default function StepMode() {
  return (
    <div id="hero-step-2" className="hidden hero-step-panel space-y-3">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-bold text-white">
          Choose Creation Mode
        </h2>
        <p className="text-xs text-zinc-400">
          How would you like to bring your hero to life?
        </p>
      </div>
      <div className="space-y-2.5 pt-1">
        <button type="button" onClick={(event) => { chooseHeroMode('text'); }} id="modeOptB" className="pill-btn w-full py-3.5 px-5 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#7C5CFC]/20">
          <i data-lucide="pen-tool" className="w-4 h-4" />
          <span>
            Text to Character
          </span>
        </button>
        <button type="button" onClick={(event) => { chooseHeroMode('photo'); }} id="modeOptA" className="pill-btn w-full py-3.5 px-5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold flex items-center justify-center gap-2">
          <i data-lucide="image-plus" className="w-4 h-4" />
          <span>
            Upload Image
          </span>
        </button>
      </div>
      <button type="button" onClick={(event) => { setHeroStep(1); }} className="pill-btn w-full py-2 text-xs text-zinc-400 hover:text-white">
        {" ← Back "}
      </button>
    </div>
  );
}
