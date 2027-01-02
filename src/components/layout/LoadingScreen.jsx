import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { checkForUpdate, isApplying, isDownloading, subscribe } from '../../pwa/update.js';
import { SPLASH_EVENT, splash } from '../../features/uiEvents.js';
import { VERSION } from '../../appInfo.js';
import PencilRing from './PencilRing.jsx';
import '../../styles/splash.css';

const MAX_CHECK_MS = 3000;
const MAX_RESTART_MS = 5000;
const FADE_MS = 350;
const LOGO = '<img src="./icons/icon-192x192.png" alt="" decoding="sync" class="kg-splash-logo">';

// index.html draws the same ring before React loads. Note when it started, so the pencil doesn't jump back.
const bootStart = document.querySelector('#boot-splash .kg-draw')?.getAnimations?.()[0]?.startTime;

export default function LoadingScreen() {
  const downloading = useSyncExternalStore(subscribe, isDownloading);
  const applying = useSyncExternalStore(subscribe, isApplying);
  const [open, setOpen] = useState(!splash.done);
  const [leaving, setLeaving] = useState(false);
  const [checked, setChecked] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const ref = useRef(null);

  const close = useCallback(() => {
    if (splash.done) return;
    splash.done = true;
    setLeaving(true);
    window.dispatchEvent(new Event(SPLASH_EVENT));
    setTimeout(() => setOpen(false), FADE_MS);
  }, []);

  useLayoutEffect(() => {
    if (bootStart == null) return;
    ref.current?.getAnimations?.({ subtree: true }).forEach((a) => { if (a.animationName) a.startTime = bootStart; });
  }, []);

  useEffect(() => {
    const timer = setTimeout(setTimedOut, MAX_CHECK_MS, true);
    window.addEventListener('offline', close);
    if (navigator.onLine) checkForUpdate().then(() => setChecked(true));
    else close();
    return () => {
      clearTimeout(timer);
      window.removeEventListener('offline', close);
    };
  }, [close]);

  // A download or restart holds the screen; checking alone is time limited.
  useEffect(() => {
    if (!downloading && !applying && (checked || timedOut)) close();
  }, [downloading, applying, checked, timedOut, close]);

  // In case the new build never takes over.
  useEffect(() => {
    if (!applying) return undefined;
    const timer = setTimeout(close, MAX_RESTART_MS);
    return () => clearTimeout(timer);
  }, [applying, close]);

  if (!open) return null;
  const status = (applying && 'Restarting…') || (downloading && 'Downloading new version…') || 'Checking for updates…';
  return (
    <div ref={ref} className={`kg-splash${leaving ? ' kg-leaving' : ''}`}>
      <PencilRing size={180} center={LOGO} />
      <p role="status" className="kg-splash-status">{status}</p>
      <p className="kg-splash-version">v{VERSION}</p>
      <div className="kg-splash-actions">
        {downloading && !applying && (
          <button type="button" onClick={close} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white">Continue without waiting</button>
        )}
      </div>
    </div>
  );
}
