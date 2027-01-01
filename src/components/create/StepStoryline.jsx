import { updateComicGate, setStoryStep } from '../../features/gates.js';
import { draftStoryline } from '../../features/storyDraft.js';

export default function StepStoryline() {
  return (
    <div id="story-step-2" className="hidden space-y-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 space-y-3">
        <div>
          <label className="text-xs text-zinc-400">
            Comic Title
          </label>
          <input id="draftTitleInput" type="text" onInput={(event) => { updateComicGate(); }} className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm font-semibold text-white focus:outline-none focus:border-[#7C5CFC]" />
        </div>
        <div>
          <label className="text-xs text-zinc-400">
            Plot / Storyline Summary (edit freely)
          </label>
          <textarea id="draftSynopsisInput" rows={4} onInput={(event) => { updateComicGate(); }} className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-zinc-200 leading-relaxed focus:outline-none focus:border-[#7C5CFC] resize-none" />
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={(event) => { setStoryStep(1); }} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300">
          ← Edit Original Plot
        </button>
        <button onClick={(event) => { draftStoryline(); }} className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-white">
          Re-draft
        </button>
      </div>
      <button onClick={(event) => { setStoryStep(3); }} className="w-full py-3 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm">
        {" Review Scenes in Text → "}
      </button>
    </div>
  );
}
