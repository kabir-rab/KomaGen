import { useEffect } from 'react';
import { setStoryStep } from '../../features/gates.js';
import { switchTab } from '../../features/ui.js';
import { cancelSceneEdit, editScene, refreshSceneCharacters, renderChangedPages, renderComicPages, renderScenePreview, saveSceneEdit, startNewCharacter, toggleCoverWho, toggleWho } from '../../features/comic.js';
import { redrawCover } from '../../features/coverRedraw.js';
import { subscribeProjects } from '../../features/projects.js';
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
  // A project opened, or a character added, renamed, removed or re-pictured on the Cast screen.
  useEffect(() => subscribeProjects(refreshSceneCharacters), []);
  // The editor is the Cast screen's own, opened as its “Add character” button does.
  const newCharacter = () => {
    startNewCharacter();
    switchTab('cast');
    // Once the Cast screen has shut any editor it had open.
    setTimeout(() => document.getElementById('castAddBtn')?.click(), 0);
  };
  const redrawTitle = async (button) => {
    button.disabled = true;
    try {
      await redrawCover();
    } finally {
      renderScenePreview();
    }
  };
  const onSceneClick = (event) => {
    const edit = event.target.closest('[data-edit-scene]');
    const who = event.target.closest('[data-who]');
    const coverWho = event.target.closest('[data-cover-who]');
    const redraw = event.target.closest('[data-redraw-cover]');
    if (who) toggleWho(Number(who.dataset.whoPage), who.dataset.who);
    else if (coverWho) toggleCoverWho(coverWho.dataset.coverWho);
    else if (redraw) redrawTitle(redraw);
    else if (event.target.closest('[data-new-character]')) newCharacter();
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
