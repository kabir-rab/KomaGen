import { useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { getInstallMode, showPrompt, subscribe } from '../../pwa/install.js';

const STEPS = {
  ios: [
    'Tap the Share button (a square with an upward arrow). If you can’t see it, tap ⋯ first.',
    'Scroll down and tap “Add to Home Screen”.',
    'Tap “Add”.',
  ],
  android: [
    'Open your browser’s menu.',
    'Tap “Install app” or “Add to Home screen”.',
    'Confirm the install.',
  ],
  'mac-safari': ['Open the File menu in Safari.', 'Choose “Add to Dock”.', 'Click “Add”.'],
};

export default function InstallButton() {
  const mode = useSyncExternalStore(subscribe, getInstallMode);
  const [open, setOpen] = useState(false);
  if (!mode) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => (mode === 'prompt' ? showPrompt() : setOpen(true))}
        aria-label="Get the app"
        title="Get the app"
        className="h-8 px-2.5 rounded-lg bg-[#7C5CFC] hover:bg-[#6d4ee8] text-white flex items-center gap-1.5 text-xs font-semibold"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
          <path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14" />
        </svg>
        <span className="hidden sm:inline">Get app</span>
      </button>

      {open && STEPS[mode] && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="installTitle" className="w-full max-w-sm rounded-2xl bg-[#141418] border border-white/10 p-5 text-sm" onClick={(e) => e.stopPropagation()}>
            <h2 id="installTitle" className="text-base font-semibold">Install KomaGen</h2>
            <ol className="mt-3 space-y-2 list-decimal pl-5 text-zinc-300">
              {STEPS[mode].map((step) => <li key={step}>{step}</li>)}
            </ol>
            <button type="button" autoFocus onClick={() => setOpen(false)} className="mt-4 w-full h-10 rounded-lg bg-white/10 hover:bg-white/15 font-medium">
              Close
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
