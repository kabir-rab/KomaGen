import { updateComicGate, setStoryStep } from '../../features/gates.js';
import { linkStoryRow } from '../../features/castStudio.js';
import { addCharacter, createScenes, draftStoryline, removeCharacter } from '../../features/storyDraft.js';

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
      <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 space-y-2">
        <h3 className="text-xs text-zinc-400">
          Characters
        </h3>
        <div className="rounded-xl border border-[#7C5CFC]/30 bg-[#7C5CFC]/10 px-3 py-2">
          <div className="text-sm font-semibold text-white">
            <span id="draftHeroName" />
            <span className="ml-2 text-[10px] font-normal text-[#c4b5fd]">
              Your hero
            </span>
          </div>
          <div id="draftHeroDesc" className="text-xs text-zinc-400" />
        </div>
        <div
          id="draftCharacterList"
          className="space-y-2"
          onInput={() => { updateComicGate(); }}
          onBlur={(event) => {
            if (event.target.dataset.field === 'name') linkStoryRow(event.target.closest('[data-character]'));
          }}
          onClick={(event) => {
            const button = event.target.closest('[data-remove]');
            if (button) removeCharacter(Number(button.dataset.remove));
          }}
        />
        <button type="button" id="addCharacterBtn" onClick={() => { addCharacter(); }} className="w-full py-2 rounded-xl border border-dashed border-white/15 text-xs text-[#c4b5fd] hover:bg-white/5">
          + Add character
        </button>
      </div>
      <div id="sceneStaleNote" role="status" className="hidden text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
        You have changed the story since these scenes were written. Recreate them before making the comic.
      </div>
      <div className="flex gap-2">
        <button onClick={(event) => { setStoryStep(1); }} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300">
          ← Edit Original Plot
        </button>
        <button onClick={(event) => { draftStoryline(); }} className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-white">
          Re-draft
        </button>
      </div>
      <button onClick={(event) => { createScenes(); }} id="createScenesBtn" className="w-full py-3 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm">
        Confirm &amp; create scenes →
      </button>
    </div>
  );
}
