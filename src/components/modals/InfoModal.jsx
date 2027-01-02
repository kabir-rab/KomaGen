import { useState } from 'react';
import { closeInfoModal } from '../../features/settings.js';

const STEPS = [
  ['1-key', 'Add your key', 'Paste your Gemini API key and tap “Save and continue”.'],
  ['2-name', 'Name your hero', 'Tap “New project”, type your hero’s name, then tap “Next”.'],
  ['3-mode', 'Create your hero', 'Describe them in words, or upload a picture you have permission to use.'],
  ['4-story', 'Write a story', 'In your project, open Story, type your idea, pick a style and page count, then follow the three tabs.'],
  ['5-library', 'Find your stories', 'Saved stories are in Library. Tap one to open it, or export a PDF.'],
  ['6-reader', 'Read and share', 'Swipe or use the arrows to turn pages. The download button exports your story.'],
];

export default function InfoModal() {
  const [i, setI] = useState(0);
  const [image, title, text] = STEPS[i];
  const last = i === STEPS.length - 1;
  const close = () => { closeInfoModal(); setI(0); };

  return (
    <div id="infoModal" onClick={(e) => e.target === e.currentTarget && close()} className="hidden fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label="How KomaGen works" className="bg-[#141418] border border-white/10 rounded-2xl max-w-sm w-full max-h-[92vh] flex flex-col p-4 gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-white">How it works</h3>
          <button type="button" onClick={close} aria-label="Close" className="w-8 h-8 text-zinc-400 hover:text-white">✕</button>
        </div>
        <img src={`./guide/${image}.jpg`} alt={`Screenshot: ${title}`} className="min-h-0 flex-1 w-full object-contain rounded-xl" />
        <div aria-live="polite" className="min-h-[4.5rem]">
          <p className="text-[11px] text-[#c4b5fd]">Step {i + 1} of {STEPS.length}</p>
          <h4 className="text-sm font-semibold text-white">{title}</h4>
          <p className="text-xs text-zinc-300">{text}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className="flex-1 h-10 rounded-xl bg-white/10 text-xs font-semibold disabled:opacity-40">Back</button>
          <button type="button" onClick={() => (last ? close() : setI(i + 1))} className="flex-1 h-10 rounded-xl bg-[#7C5CFC] text-xs font-semibold text-white">{last ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </div>
  );
}
