// Imported by main.jsx so the install event is captured before React mounts.
let promptEvent = null;
let installed = false;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  promptEvent = e;
  installed = false;
  notify();
});
window.addEventListener('appinstalled', () => {
  promptEvent = null;
  installed = true;
  notify();
});

export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const isStandalone = () =>
  window.navigator.standalone === true ||
  ['standalone', 'fullscreen', 'minimal-ui'].some((m) => window.matchMedia(`(display-mode: ${m})`).matches);

export function getPlatform() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so check for touch as well.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh/.test(ua) && /Version\/[\d.]+.*Safari/.test(ua)) return 'mac-safari';
  return 'other';
}

/** 'prompt' = native dialog, 'ios' | 'android' | 'mac-safari' = written steps, null = hide. */
export function getInstallMode() {
  if (installed || isStandalone()) return null;
  if (promptEvent) return 'prompt';
  const platform = getPlatform();
  return platform === 'other' ? null : platform;
}

export async function showPrompt() {
  const e = promptEvent;
  if (!e) return;
  promptEvent = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === 'accepted') installed = true;
  notify();
}
