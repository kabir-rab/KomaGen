// In-memory pub/sub logger for the built-in Error & Debug Console
const listeners = new Set();
let logs = [];

export function addLog(level, source, message, details = null) {
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    timestamp: new Date().toLocaleTimeString(),
    level, // 'info' | 'warn' | 'error'
    source,
    message,
    details: details ? (typeof details === 'string' ? details : JSON.stringify(details, null, 2)) : null
  };
  logs = [entry, ...logs].slice(0, 150);
  listeners.forEach((fn) => fn(logs));
  return entry;
}

export function getLogs() {
  return logs;
}

export function clearLogs() {
  logs = [];
  listeners.forEach((fn) => fn(logs));
}

export function subscribeLogs(fn) {
  listeners.add(fn);
  fn(logs);
  return () => listeners.delete(fn);
}
