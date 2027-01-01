export const LOG_EVENT = 'komagen:log';
export const CONSENT_EVENT = 'komagen:consent';

/** Shows the upload warning, then runs `proceed` if the user agrees. */
export const requestUploadConsent = (proceed) =>
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: proceed }));

/** Fired after the hero is cleared, so components can drop their own copies of its settings. */
export const RESET_EVENT = 'komagen:reset';

/** The loading screen sets `done` and fires the event when it closes. */
export const SPLASH_EVENT = 'komagen:splash-done';
export const splash = { done: false };

/** Long-running work that an app update must not interrupt. */
export const activity = { importing: false, exporting: false };
