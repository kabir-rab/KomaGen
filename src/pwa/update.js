// App updates. A new build downloads by itself, but only replaces the running one when nothing is in progress.
import { registerSW } from 'virtual:pwa-register';
import { state } from '../features/state.js';
import { activity } from '../features/uiEvents.js';

const HOUR = 60 * 60 * 1000;
const RELOADED = 'komagen_update_reload';
const listeners = new Set();
let ready = false;
let applying = false;
let chosen = false; // the user pressed Reload
let picking = false; // a file picker is open, so coming back to the app is not an idle moment
let installing = null; // the newer build being downloaded
let pending = null;

export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const isUpdateReady = () => ready;
export const isApplying = () => applying;
export const isDownloading = () => installing !== null;
const notify = () => listeners.forEach((fn) => fn());

const byId = (id) => document.getElementById(id);
const shown = (el) => Boolean(el) && !el.closest('.hidden');
const PANELS = ['loaderOverlay', 'tab-read', 'confirmModal', 'infoModal', 'settingsModal', 'extractModal', 'lightboxModal', 'consoleDrawer'];

function isBusy() {
  // Typed but not yet saved with the hero, so a reload would lose it.
  const unsaved = (id, saved) => { const v = byId(id)?.value.trim(); return Boolean(v) && v !== (saved || ''); };
  return Boolean(
    state.draftScript || state.heroStep > 1 || activity.importing || activity.exporting || picking
    || PANELS.some((id) => shown(byId(id)))
    // The key screen is a dialog too, but it only counts once something is typed in it.
    || [...document.querySelectorAll('[role="dialog"]:not([aria-labelledby="gateTitle"])')].some(shown)
    || ['storyPrompt', 'heroEditPrompt', 'gateKey'].some((id) => byId(id)?.value.trim())
    || unsaved('heroName', state.hero?.name) || unsaved('heroDesc', state.hero?.description),
  );
}

async function apply() {
  applying = true;
  notify();
  const worker = (await navigator.serviceWorker.getRegistration())?.waiting;
  if (!worker) return window.location.reload(); // another tab already switched over
  worker.addEventListener('statechange', () => worker.state === 'activated' && window.location.reload());
  worker.postMessage({ type: 'SKIP_WAITING' });
}

function applyIfIdle() {
  // The time limit stops a reload loop if the new build fails to take over.
  if (!ready || applying || isBusy() || Date.now() - sessionStorage.getItem(RELOADED) < 30000) return;
  sessionStorage.setItem(RELOADED, Date.now());
  apply();
}

/** The user asked for it, so reload even if something is in progress. */
export function reloadNow() {
  chosen = true;
  setTimeout(() => window.location.reload(), 4000); // in case activation never reports back
  apply();
}

function markReady() {
  ready = true;
  installing = null;
  applyIfIdle(); // first, so listeners never see a finished download that is about to restart as idle
  notify();
}

/** Follows a newer build while it downloads. The first install is not an update, so it is ignored. */
function track(registration) {
  const worker = registration?.installing;
  if (!worker || !registration.active || worker === installing) return;
  installing = worker;
  const settle = () => {
    if (worker.state === 'installing' || installing !== worker) return;
    if (worker.state === 'installed') return markReady();
    installing = null; // the download failed
    notify();
  };
  worker.addEventListener('statechange', settle);
  notify();
  settle();
}

const supported = 'serviceWorker' in navigator && !import.meta.env.DEV;
const registered = new Promise((resolve) => {
  if (!supported) return resolve();
  const onRegisteredSW = (url, registration) => {
    registration?.addEventListener('updatefound', () => track(registration));
    track(registration); // the download may have started already
    resolve();
  };
  registerSW({ immediate: true, onNeedRefresh: markReady, onRegisteredSW, onRegisterError: () => resolve() });
});

async function runCheck() {
  await registered;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return 'error';
  if (!registration.active) return 'current'; // first visit: this is already the newest build
  let failed = false;
  await registration.update().catch(() => { failed = true; });
  track(registration);
  const worker = registration.installing;
  if (worker) {
    await new Promise((resolve) => {
      const settle = () => worker.state !== 'installing' && resolve();
      worker.addEventListener('statechange', settle);
      settle();
    });
    if (worker.state === 'redundant') failed = true;
  }
  if (registration.waiting) {
    markReady();
    return 'ready';
  }
  return failed ? 'error' : 'current';
}

/** Resolves to 'ready', 'current', 'offline', 'error' or 'unavailable'. */
export function checkForUpdate() {
  if (ready) return Promise.resolve('ready');
  if (!supported) return Promise.resolve('unavailable');
  if (!navigator.onLine) return Promise.resolve('offline');
  pending ??= Promise.race([runCheck(), new Promise((resolve) => setTimeout(resolve, 30000, 'error'))])
    .catch(() => 'error')
    .finally(() => { pending = null; });
  return pending;
}

const recheck = () => {
  applyIfIdle();
  checkForUpdate();
};
window.addEventListener('online', recheck);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && recheck());
setInterval(checkForUpdate, HOUR);

const isFileInput = (e) => e.target.matches?.('input[type="file"]');
document.addEventListener('click', (e) => { picking = isFileInput(e); }, true);
['change', 'cancel'].forEach((type) => document.addEventListener(type, (e) => { if (isFileInput(e)) picking = false; }, true));

// Another tab can switch builds, which would reload this one: ask first if there is unfinished work.
window.addEventListener('beforeunload', (e) => {
  if (ready && !chosen && isBusy()) e.preventDefault();
});
