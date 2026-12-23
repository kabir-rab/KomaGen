import { LOG_EVENT } from './uiEvents.js';
import { escapeHtml } from './security.js';
import { state } from './state.js';

export function addLog(level, source, msg, details = '') {
  const time = new Date().toLocaleTimeString();
  if (state.apiKey) {
    msg = String(msg).replaceAll(state.apiKey, '[key]');
    details = String(details).replaceAll(state.apiKey, '[key]');
  }
  state.logs.unshift({ time, level, source, msg, details });
  state.logs = state.logs.slice(0, 100);
  renderLogs();
}

export function clearLogs() { state.logs = []; renderLogs(); }

export function copyLogs() {
  const text = state.logs.map(l => `[${l.time}] [${l.level.toUpperCase()}] [${l.source}] ${l.msg}${l.details ? '\n' + l.details : ''}`).join('\n');
  navigator.clipboard?.writeText(text).then(() => addLog('info', 'Console', 'Copied all logs to clipboard.')).catch(() => {});
}

export function renderLogs() {
  window.dispatchEvent(new Event(LOG_EVENT));
  const el = document.getElementById('consoleLogs');
  const filter = document.getElementById('logFilterSelect')?.value || 'all';
  const badge = document.getElementById('logCountBadge');
  if (badge) badge.textContent = String(state.logs.length);
  const list = filter === 'all' ? state.logs : state.logs.filter(l => l.level === filter);
  if (!list.length) { el.innerHTML = '<div class="text-zinc-500 text-center py-8">No logs matching filter.</div>'; return; }
  el.innerHTML = list.map(l => {
    const cls = l.level === 'error' ? 'text-rose-400' : l.level === 'warn' ? 'text-amber-400' : 'text-emerald-400';
    return `<div class="bg-[#141418] border border-white/5 rounded-lg p-2">
      <div><span class="text-zinc-500">${l.time}</span> <span class="${cls} uppercase font-bold">${l.level}</span> <span class="text-[#7C5CFC]">[${escapeHtml(l.source)}]</span> ${escapeHtml(l.msg)}</div>
      ${l.details ? `<pre class="mt-1 text-zinc-400 whitespace-pre-wrap break-all max-h-24 overflow-y-auto">${escapeHtml(l.details)}</pre>` : ''}
    </div>`;
  }).join('');
}

export function toggleConsole() { document.getElementById('consoleDrawer').classList.toggle('hidden'); }
