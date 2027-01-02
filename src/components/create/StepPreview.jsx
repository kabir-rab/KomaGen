import { useEffect } from 'react';
import { setStoryStep } from '../../features/gates.js';
import { switchTab } from '../../features/ui.js';
import { cancelSceneEdit, editScene, renderChangedPages, renderComicPages, renderScenePreview, saveSceneEdit, toggleWho } from '../../features/comic.js';
import PrintToggle from './PrintToggle.jsx';

export default function StepPreview() {
  // The Library or the hero can change on another tab, so compare with the last comic again on return.
  useEffect(() => {
    const tab = document.getElementById('tab-create');
    const observer = new MutationObserver(() => {
      if (!tab.classList.contains('hidden') && !document.getElementById('story-step-3').classList.contains('hidden')) renderScenePreview();
    });
    observer.observe(tab, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const onSceneClick = (event) => {
    const edit = event.target.closest('[data-edit-scene]');
    const who = event.target.closest('[data-who]');
    if (who) toggleWho(Number(who.dataset.whoPage), who.dataset.who);
    else if (edit) editScene(Number(edit.dataset.editScene));
    else if (event.target.closest('[data-save-scene]')) saveSceneEdit();
    else if (event.target.closest('[data-cancel-scene]')) cancelSceneEdit();
  };
  return (
    <div id="story-step-3" className="hidden space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          {"Scene & Panel Script Preview"}
        </h3>
        <button onClick={(event) => { setStoryStep(2); }} className="text-xs text-[#c4b5fd] hover:text-white">
          Edit Plot
        </button>
      </div>
      <div id="scenePreviewList" className="space-y-3" onClick={onSceneClick} />
      <div id="comicGateNote" className="hidden text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
        <span id="comicGateText">
          Complete both Character and Story before generating the comic.
        </span>
        <button type="button" id="comicGateHeroBtn" onClick={(event) => { switchTab('hero'); }} className="text-[#c4b5fd] underline shrink-0">
          Go to Hero
        </button>
      </div>
      <PrintToggle />
      <div id="comicActions" className="space-y-2">
        <p id="redrawNote" role="status" className="hidden text-[11px] text-zinc-400" />
        <button type="button" onClick={() => { renderChangedPages(); }} id="redrawBtn" className="hidden w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20 disabled:opacity-45 disabled:cursor-not-allowed" />
        <button onClick={(event) => { renderComicPages(); }} id="genComicBtn" className="w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20 disabled:opacity-45 disabled:cursor-not-allowed">
          {" Confirm & Generate Comic Pages "}
        </button>
      </div>
    </div>
  );
}
