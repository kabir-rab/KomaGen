import { useEffect, useState } from 'react';
import { HERO_RENDER_EVENT, chooseHeroMode, goToHeroStep } from '../../features/avatar.js';
import { state } from '../../features/state.js';
import { BackStep } from '../shared/StepBar.jsx';

const modeButton = (on) => `pill-btn w-full py-3.5 px-5 text-white text-sm font-semibold flex items-center justify-center gap-2 ${on ? 'bg-[#7C5CFC] hover:bg-[#6B48F5] shadow-lg shadow-[#7C5CFC]/20' : 'bg-white/10 hover:bg-white/15 border border-white/15'}`;

export default function StepMode() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const sync = () => setTick((n) => n + 1);
    window.addEventListener(HERO_RENDER_EVENT, sync);
    sync();
    return () => window.removeEventListener(HERO_RENDER_EVENT, sync);
  }, []);
  const photo = state.heroCreationMode === 'photo';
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
        <button type="button" onClick={(event) => { chooseHeroMode('text'); }} id="modeOptB" aria-pressed={!photo} className={modeButton(!photo)}>
          <i data-lucide="pen-tool" className="w-4 h-4" />
          <span>
            Text to Character
          </span>
        </button>
        <button type="button" onClick={(event) => { chooseHeroMode('photo'); }} id="modeOptA" aria-pressed={photo} className={modeButton(photo)}>
          <i data-lucide="image-plus" className="w-4 h-4" />
          <span>
            Upload Image
          </span>
        </button>
      </div>
      <BackStep step={2} onClick={() => goToHeroStep(1)} />
    </div>
  );
}
