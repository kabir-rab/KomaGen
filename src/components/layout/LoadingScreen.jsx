import { useEffect, useState } from 'react';
import { checkForUpdate, isApplying } from '../../pwa/update.js';
import { SPLASH_EVENT, splash } from '../../features/uiEvents.js';

const MAX_WAIT_MS = 3000;

export default function LoadingScreen() {
  const [open, setOpen] = useState(!splash.done);

  useEffect(() => {
    const close = () => {
      if (splash.done) return;
      splash.done = true;
      setOpen(false);
      window.dispatchEvent(new Event(SPLASH_EVENT));
    };
    // Always closes on time, even if the check hangs or the update never takes over.
    const timer = setTimeout(close, navigator.onLine ? MAX_WAIT_MS : 0);
    // Stay up while an update is reloading the page.
    if (navigator.onLine) checkForUpdate().then(() => isApplying() || close());
    return () => clearTimeout(timer);
  }, []);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] bg-[#0A0A0C] flex flex-col items-center justify-center gap-4">
      <img src="./icons/icon-192x192.png" alt="" className="w-24 h-24 rounded-2xl" />
      <p role="status" className="text-sm text-zinc-400">Checking for updates…</p>
    </div>
  );
}
