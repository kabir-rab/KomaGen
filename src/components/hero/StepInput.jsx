import RealismToggle from './RealismToggle.jsx';
import { runHeroGeneration, handleHeroDrop, handleHeroUpload, goToHeroStep } from '../../features/avatar.js';
import { triggerHeroUpload, clearOriginalRef } from '../../features/hero.js';
import { BackStep } from '../shared/StepBar.jsx';

export default function StepInput() {
  return (
    <div id="hero-step-3" className="hidden hero-step-panel space-y-4">
      <div id="heroOptionBPanel" className="space-y-3">
        <div className="text-center">
          <h2 className="text-base font-bold text-white">
            Describe Your Character
          </h2>
          <p className="text-[11px] text-zinc-400">
            Paint the vibe, hair, outfit, and gear.
          </p>
        </div>
        <textarea id="heroDesc" rows={3} className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#7C5CFC] resize-none" placeholder="e.g. Silver bob-cut hair, glowing blue visor, dark techwear jacket" />
        <button type="button" onClick={(event) => { runHeroGeneration('text'); }} id="genHeroBtn" className="pill-btn w-full py-3.5 bg-[#7C5CFC] hover:bg-[#6B48F5] text-white text-sm font-semibold shadow-lg shadow-[#7C5CFC]/25 flex items-center justify-center gap-2">
          <i data-lucide="sparkles" className="w-4 h-4" />
          <span>
            Generate
          </span>
        </button>
      </div>
      <div id="heroOptionAPanel" className="hidden space-y-3">
        <div className="text-center">
          <h2 className="text-base font-bold text-white">
            Upload Reference Photo
          </h2>
          <p id="uploadStatusText" className="text-[11px] text-zinc-400">
            Drop a photo or tap below to enter dual-frame preview.
          </p>
        </div>
        <div id="heroDropzone" onClick={(event) => { triggerHeroUpload(); }} onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('border-[#7C5CFC]'); }} onDragLeave={(event) => { event.currentTarget.classList.remove('border-[#7C5CFC]'); }} onDrop={(event) => { handleHeroDrop(event); }} className="w-full py-6 px-4 rounded-2xl border-2 border-dashed border-white/20 bg-black/30 hover:bg-black/40 text-center cursor-pointer transition space-y-1">
          <div className="flex justify-center">
            <i data-lucide="upload-cloud" className="w-7 h-7 text-[#c4b5fd]" />
          </div>
          <div className="text-xs font-semibold text-white">
            Tap or Drop Image Here
          </div>
          <div className="text-[10px] text-zinc-500">
            PNG, JPG, or WebP
          </div>
        </div>
        <input id="heroUploadInput" type="file" accept="image/*" className="hidden" onChange={(event) => { handleHeroUpload(event); }} />
        <RealismToggle />
        <div className="flex gap-2">
          <button type="button" id="removeOrigBtn" onClick={(event) => { clearOriginalRef(); }} title="Clear Photo" aria-label="Clear Photo" className="hidden pill-btn px-4 py-3 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 flex items-center justify-center">
            <i data-lucide="trash-2" className="w-4 h-4" />
          </button>
          <button type="button" onClick={(event) => { runHeroGeneration('photo'); }} id="convertPhotoBtn" className="pill-btn flex-1 py-3.5 bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-[#7C5CFC]/25 flex items-center justify-center gap-2">
            <i data-lucide="sparkles" className="w-4 h-4" />
            <span>
              Generate
            </span>
          </button>
        </div>
      </div>
      <div id="heroKeptWrap" className="hidden space-y-2">
        <p className="text-xs font-semibold text-emerald-300 text-center">Portrait kept</p>
        <button type="button" id="heroKeepBtn" onClick={() => goToHeroStep(4)} className="pill-btn w-full py-2.5 min-h-[44px] bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold">
          Keep this one → Customise
        </button>
        <p className="text-[11px] text-zinc-500 text-center">Nothing changes until you tap Generate. Undo brings the old portrait back.</p>
      </div>
      <BackStep step={3} onClick={() => goToHeroStep(2)} />
    </div>
  );
}
