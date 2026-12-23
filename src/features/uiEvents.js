export const LOG_EVENT = 'komagen:log';
export const CONSENT_EVENT = 'komagen:consent';

/** Shows the upload warning, then runs `proceed` if the user agrees. */
export const requestUploadConsent = (proceed) =>
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: proceed }));
