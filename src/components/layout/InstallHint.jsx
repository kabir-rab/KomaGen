import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getInstallMode, isStandalone, subscribe } from '../../pwa/install.js';
import { splash, SPLASH_EVENT } from '../../features/uiEvents.js';

const STORAGE_KEY = 'komagen_install_hint_done';
const BUTTON = 'button[aria-label="Get the app"]';
const EDGE = 8; // minimum distance from the screen edges
const ARROW_W = 24;
const ARROW_H = 20;

const wasDismissed = () => {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
};
const remember = () => {
  try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* storage blocked: hidden for this visit only */ }
};

const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

/** The "Get the app" button the user can see and press right now, or null. */
function findTarget() {
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const target = [...document.querySelectorAll(BUTTON)].find((button) => {
    if (button.closest('[inert]')) return false;
    const r = button.getBoundingClientRect();
    if (!r.width || r.left < 0 || r.top < 0 || r.right > vw || r.bottom > vh) return false;
    // Fails when an overlay, menu backdrop or banner is on top of the button.
    return button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  if (!target) return null;
  // The key lock screen is itself a dialog, so one that holds the button doesn't count.
  const otherDialog = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')]
    .some((d) => d.getClientRects().length > 0 && !d.contains(target));
  return otherDialog ? null : target;
}

export default function InstallHint() {
  const mode = useSyncExternalStore(subscribe, getInstallMode);
  const [ready, setReady] = useState(splash.done);
  const [done, setDone] = useState(wasDismissed);
  const [position, setPosition] = useState(null);
  const cardRef = useRef(null);
  const active = ready && !done && Boolean(mode);

  useEffect(() => {
    const onSplash = () => setReady(true);
    window.addEventListener(SPLASH_EVENT, onSplash);
    if (splash.done) onSplash(); // closed before this effect ran
    return () => window.removeEventListener(SPLASH_EVENT, onSplash);
  }, []);

  useEffect(() => {
    const finish = () => { remember(); setDone(true); };
    const onClick = (e) => { if (e.target.closest?.(BUTTON)) finish(); };
    if (isStandalone()) finish();
    document.addEventListener('click', onClick, true);
    window.addEventListener('appinstalled', finish);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('appinstalled', finish);
    };
  }, []);

  useLayoutEffect(() => {
    if (!active) return undefined;
    const measure = () => {
      const target = findTarget();
      const card = cardRef.current;
      if (!target || !card) return setPosition(null);
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const r = target.getBoundingClientRect();
      const centre = r.left + r.width / 2;
      const height = ARROW_H + card.offsetHeight;
      const below = r.bottom + height + EDGE <= vh;
      const next = {
        below,
        left: Math.round(clamp(centre - card.offsetWidth / 2, EDGE, vw - card.offsetWidth - EDGE)),
        top: Math.round(below ? r.bottom + 2 : r.top - height - 2),
        arrow: Math.round(clamp(centre, EDGE, vw - EDGE)),
      };
      // Keep the old object when nothing moved, so the timer doesn't cause re-renders.
      return setPosition((prev) => (prev && Object.keys(next).every((k) => prev[k] === next[k]) ? prev : next));
    };
    measure();
    // The timer catches what fires no event: the gate unlocking, banners, dialogs opening.
    const timer = setInterval(measure, 200);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    window.visualViewport?.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('scroll', measure);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.visualViewport?.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('scroll', measure);
    };
  }, [active]);

  if (!active) return null;

  const skip = () => {
    const target = findTarget();
    remember();
    setDone(true);
    target?.focus(); // don't drop keyboard users back to the top of the page
  };

  const arrow = (
    <div className="h-5" style={{ marginLeft: position ? position.arrow - position.left - ARROW_W / 2 : 0 }}>
      <svg width={ARROW_W} height={ARROW_H} viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#c4b5fd] motion-safe:animate-bounce" aria-hidden="true">
        <path d={position?.below === false ? 'M12 3v14m0 0 6-6m-6 6-6-6' : 'M12 17V3m0 0 6 6m-6-6-6 6'} />
      </svg>
    </div>
  );

  // Only the card takes pointer events, so the rest of the app stays usable.
  return (
    <div
      role="region"
      aria-label="Install suggestion"
      onKeyDown={(e) => e.key === 'Escape' && skip()}
      className="fixed z-[96] pointer-events-none"
      style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}
    >
      {position?.below !== false && arrow}
      <div ref={cardRef} className="pointer-events-auto w-max flex items-center gap-2 rounded-xl bg-[#1d1a2b] border border-[#7C5CFC] shadow-xl py-1 pl-3 pr-1 text-sm text-white">
        <span className="font-semibold">Install KomaGen</span>
        <button type="button" onClick={skip} className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c4b5fd]">
          Skip
        </button>
      </div>
      {position?.below === false && arrow}
    </div>
  );
}
