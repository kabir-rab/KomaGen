import { checkStoryPromptLive } from '../../features/safety.js';
import { toggleRTL } from '../../features/settings.js';
import { draftStoryline } from '../../features/storyDraft.js';

export default function StepPlot() {
  return (
    <div id="story-step-1" className="space-y-4">
      <textarea id="storyPrompt" rows={5} onInput={(event) => { checkStoryPromptLive(); }} placeholder="e.g. Kira races across rain-slicked neon rooftops chasing a rogue spherical drone. She corners it in an alley and discovers it is protecting a glowing seed..." className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#7C5CFC] resize-none" />
      <div id="storySafetyNote" className="hidden text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2" />
      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400">
          {"Genre & Pacing"}
        </label>
        <div id="genreChips" className="flex flex-wrap gap-1.5" />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-zinc-400">
          Anime / Manga Style
        </label>
        <select id="styleSelect" className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#7C5CFC]" />
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-zinc-400">
            Page Count
          </span>
          <span id="pageCountLabel" className="font-mono text-[#7C5CFC] font-semibold">
            2 Pages
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2" id="pageCountBtns" />
      </div>
      <button type="button" role="switch" aria-checked="false" onClick={(event) => { toggleRTL(); }} id="rtlToggleBtn" className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs bg-white/5 border-white/10 text-zinc-300 transition">
        <span className="flex items-center gap-2">
          <span className="font-jp">
            Japanese Right-to-Left (漫画)
          </span>
          <span id="rtlBadge" className="font-mono text-[10px] text-zinc-400">
            LTR
          </span>
        </span>
        <span id="rtlSwitchTrack" className="w-10 h-5 rounded-full bg-white/15 p-0.5 flex items-center transition">
          <span id="rtlSwitchThumb" className="w-4 h-4 rounded-full bg-zinc-300 transition-transform translate-x-0" />
        </span>
      </button>
      <button onClick={(event) => { draftStoryline(); }} id="draftStoryBtn" className="w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20">
        {" Draft Storyline & Scenes → "}
      </button>
    </div>
  );
}
