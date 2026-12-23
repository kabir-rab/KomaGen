import { GEMINI_BASE } from './config.js';

export const KEY_EVENT = 'komagen:key';
export const announceKey = () => window.dispatchEvent(new Event(KEY_EVENT));

/** Asks Google whether the key works. Returns 'valid', 'invalid' or 'unknown' (offline or server trouble). */
export async function checkKey(key) {
  if (!key) return 'invalid';
  try {
    const res = await fetch(`${GEMINI_BASE}?pageSize=1`, { headers: { 'x-goog-api-key': key } });
    if (res.ok || res.status === 429) return 'valid';
    return [400, 401, 403].includes(res.status) ? 'invalid' : 'unknown';
  } catch {
    return 'unknown';
  }
}
