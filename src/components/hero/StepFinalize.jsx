import { downloadHeroCard, setHeroStep, resetHero } from '../../features/avatar.js';
import { switchTab } from '../../features/ui.js';

export default function StepFinalize() {
  return (
    <div id="hero-step-5" className="hidden hero-step-panel text-center space-y-4">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
          <i data-lucide="check-circle-2" className="w-3.5 h-3.5" />
          <span>
            Character Ready
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          Your hero is locked and ready for Story Studio.
        </p>
      </div>
      <div className="space-y-2.5">
        <button type="button" onClick={(event) => { downloadHeroCard(); }} className="pill-btn w-full py-3 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-sm font-semibold shadow-lg shadow-[#7C5CFC]/25 flex items-center justify-center gap-2">
          <i data-lucide="download" className="w-4 h-4" />
          <span>
            Download / Save
          </span>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={(event) => { setHeroStep(4); }} className="pill-btn py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold">
            {" Tweak More "}
          </button>
          <button type="button" onClick={(event) => { switchTab('create'); }} className="pill-btn py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold">
            {" Start Story → "}
          </button>
        </div>
        <button type="button" onClick={(event) => { resetHero(); }} className="pill-btn w-full py-2 text-xs text-zinc-400 hover:text-rose-300">
          {" Start Over "}
        </button>
      </div>
    </div>
  );
}
