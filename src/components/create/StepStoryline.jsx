import { useEffect } from 'react';
import { updateComicGate, setStoryStep } from '../../features/gates.js';
import { subscribeProjects } from '../../features/projects.js';
import { createScenes, draftStoryline, onStoryCharactersClick } from '../../features/storyDraft.js';

const add = 'min-h-[44px] flex-1 rounded-xl border border-dashed border-white/15 text-xs text-[#c4b5fd] hover:bg-white/5';

export default function StepStoryline() {
  // The cast can change elsewhere: a character added, edited or deleted, or another project opened.
  useEffect(() => subscribeProjects(() => updateComicGate()), []);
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
      <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 space-y-2" onClick={onStoryCharactersClick}>
        <div>
          <h3 className="text-xs text-zinc-400">
            Characters in this story
          </h3>
          <p className="text-[11px] text-zinc-500">Tap a character to edit them. You come back here after.</p>
        </div>
        <div className="rounded-xl border border-[#7C5CFC]/30 bg-[#7C5CFC]/10 overflow-hidden">
          <button type="button" data-edit-hero className="w-full min-h-[64px] flex items-center gap-3 p-2 text-left hover:bg-white/5">
            <span id="draftHeroFace" aria-hidden="true" className="w-14 h-14 shrink-0 rounded-xl border border-white/10 overflow-hidden bg-black/40 flex items-center justify-center text-lg font-semibold text-zinc-500" />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span id="draftHeroName" className="min-w-0 break-words text-sm font-semibold text-white" />
                <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded border border-[#7C5CFC]/30 bg-[#7C5CFC]/15 text-[#d8b4fe]">
                  Your hero
                </span>
              </span>
              <span id="draftHeroDesc" className="mt-0.5 line-clamp-3 break-words text-[11px] text-zinc-400" />
            </span>
            <span aria-hidden="true" className="pr-1 text-zinc-500">›</span>
          </button>
        </div>
        <div id="draftCharacterList" className="space-y-2" />
        <div className="flex gap-2">
          <button type="button" id="addFromCastBtn" aria-expanded="false" className={add}>+ Add from Cast</button>
          <button type="button" id="newStoryCharacterBtn" className={add}>+ New character</button>
        </div>
        <div id="castPicker" />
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
