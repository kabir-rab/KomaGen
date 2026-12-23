import { resetStory } from '../../features/reset.js';
import { setStoryStep } from '../../features/gates.js';
import StepPlot from './StepPlot.jsx';
import StepStoryline from './StepStoryline.jsx';
import StepPreview from './StepPreview.jsx';

export default function CreateTab() {
  return (
    <section id="tab-create" className="hidden space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Story Studio
          </h2>
          <p className="text-xs text-zinc-400">
            {"Draft your plot, review the storyline & scenes, then render."}
          </p>
        </div>
        <button type="button" onClick={(event) => { resetStory(); }} title="Reset Story" aria-label="Reset Story" className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 shrink-0 flex items-center justify-center">
          <i data-lucide="rotate-ccw" className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1.5 bg-[#141418] p-1 rounded-xl border border-white/10 text-xs">
        <button onClick={(event) => { setStoryStep(1); }} id="storyStepBtn1" className="py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white">
          1. Plot
        </button>
        <button onClick={(event) => { setStoryStep(2); }} id="storyStepBtn2" className="py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white">
          2. Storyline
        </button>
        <button onClick={(event) => { setStoryStep(3); }} id="storyStepBtn3" className="py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white">
          3. Scenes
        </button>
      </div>
      <StepPlot />
      <StepStoryline />
      <StepPreview />
    </section>
  );
}
