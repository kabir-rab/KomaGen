import { resetHero, setHeroStep } from '../../features/avatar.js';
import AvatarStage from './AvatarStage.jsx';
import StepName from './StepName.jsx';
import StepMode from './StepMode.jsx';
import StepInput from './StepInput.jsx';
import StepCustomize from './StepCustomize.jsx';
import StepFinalize from './StepFinalize.jsx';
import BackToStory, { useFromStory } from '../shared/BackToStory.jsx';
import { backToStory } from '../../features/editLink.js';

export default function HeroTab() {
  const fromStory = useFromStory();
  return (
    <section id="tab-hero" className="hidden flex flex-col items-center justify-center py-2">
      {fromStory && <div className="w-full mb-3"><BackToStory id="heroStoryBackBtn" onClick={backToStory} /></div>}
      <div className="hero-card w-full max-w-md mx-auto p-6 space-y-5 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span id="heroFlowSubtitle" className="text-[11px] font-medium text-zinc-400">
            Step 1 of 5 · Choose a Name
          </span>
          <button type="button" onClick={(event) => { resetHero(); }} title="Reset Hero" aria-label="Reset Hero" className="w-7 h-7 rounded-full bg-white/5 hover:bg-rose-500/20 border border-white/10 text-zinc-400 hover:text-rose-300 transition flex items-center justify-center">
            <i data-lucide="rotate-ccw" className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex flex-col items-center gap-2.5 pt-1">
          <AvatarStage />
          <div id="persistentHeroNameWrap" className="hidden flex flex-col items-center">
            <div id="persistentHeroName" className="text-lg font-bold text-white tracking-tight">
              Kira
            </div>
            <span id="heroModeBadge" className="hidden mt-0.5 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#7C5CFC]/20 border border-[#7C5CFC]/40 text-[#c4b5fd]" />
          </div>
        </div>
        <div className="hidden">
          <span id="heroSummaryName" />
          <span id="heroSummaryDesc" />
          <img id="origRefThumb" alt="" />
          <div id="origRefBar" />
          <span id="origRefMeta" />
        </div>
        <StepName />
        <StepMode />
        <StepInput />
        <StepCustomize />
        <StepFinalize />
        <div className="flex items-center justify-center gap-2 pt-2">
          <button type="button" className="hero-dot active" id="heroDot1" onClick={(event) => { setHeroStep(1); }} aria-label="Step 1" />
          <button type="button" className="hero-dot" id="heroDot2" onClick={(event) => { setHeroStep(2); }} aria-label="Step 2" />
          <button type="button" className="hero-dot" id="heroDot3" onClick={(event) => { setHeroStep(3); }} aria-label="Step 3" />
          <button type="button" className="hero-dot" id="heroDot4" onClick={(event) => { setHeroStep(4); }} aria-label="Step 4" />
          <button type="button" className="hero-dot" id="heroDot5" onClick={(event) => { setHeroStep(5); }} aria-label="Step 5" />
        </div>
      </div>
    </section>
  );
}
