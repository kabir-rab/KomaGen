import { onHeroNameInput } from '../../features/safety.js';
import { confirmHeroNameAndNext, notifyHeroRender } from '../../features/avatar.js';

// An empty field is neither safe nor unsafe, so it shows no status.
const onNameInput = (value) => {
  onHeroNameInput();
  if (!value.trim()) document.getElementById('heroNameStatus').textContent = '';
  notifyHeroRender();
};

export default function StepName() {
  return (
    <div id="hero-step-1" className="hero-step-panel space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold text-white">
          Name Your Hero
        </h2>
        <p className="text-xs text-zinc-400">
          This name stays locked beneath your avatar.
        </p>
      </div>
      <div className="space-y-2">
        <input id="heroName" type="text" onInput={(event) => { onNameInput(event.currentTarget.value); }} onKeyDown={(event) => { if(event.key==='Enter') confirmHeroNameAndNext(); }} placeholder="Enter character name..." aria-label="Character name" className="w-full bg-black/40 border border-white/15 rounded-2xl px-4 py-3 text-sm text-center font-medium text-white focus:outline-none focus:border-[#7C5CFC]" />
        <div className="flex items-center justify-center gap-2">
          <span id="heroNameStatus" className="text-[10px] text-emerald-400" />
        </div>
        <p id="heroNameHint" className="hidden text-[11px] text-rose-300 text-center" />
      </div>
      <button type="button" onClick={(event) => { confirmHeroNameAndNext(); }} id="step1NextBtn" className="pill-btn w-full py-3.5 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-sm font-semibold shadow-lg shadow-[#7C5CFC]/25">
        {" Next "}
      </button>
    </div>
  );
}
