import { announceKey } from './keyCheck.js';
import { state } from './state.js';
import { openSettings } from './settings.js';
import { addLog } from './console.js';
import { GEMINI_BASE } from './config.js';
import { showRateLimit } from './ui.js';

export async function callGemini(model, payload, label) {
  if (!state.apiKey) { openSettings(); throw new Error('API key required.'); }
  addLog('info', 'Gemini', `Starting ${label} (${model})`);
  const res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': state.apiKey },
    body: JSON.stringify(payload)
  });
  const text = await res.text();
  if (res.status === 429 || text.includes('RESOURCE_EXHAUSTED')) {
    showRateLimit(60);
    addLog('warn', 'RateLimit', 'Quota limit reached', text);
    throw new Error('Rate limit reached.');
  }
  if (res.status === 401 || res.status === 403 || text.includes('API_KEY_INVALID')) announceKey();
  if (!res.ok) {
    addLog('error', 'Gemini', `${label} HTTP ${res.status}`, text);
    throw new Error(`HTTP ${res.status}`);
  }
  addLog('info', 'Gemini', `Completed ${label}`);
  return JSON.parse(text);
}
