const DB = 'komagen_secure';
const STORE = 'secrets';
const LEGACY = 'komagen_api_key';

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function run(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

/** Stores the key AES-GCM encrypted. The encryption key is non-extractable and stays on this device. */
export async function saveApiKey(value) {
  localStorage.removeItem(LEGACY);
  if (!value) return run('readwrite', (s) => s.delete('apiKey'));
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(value));
  return run('readwrite', (s) => s.put({ key, iv, data }, 'apiKey'));
}

/** Returns the saved key, encrypting any plain-text key left by an earlier version. */
export async function loadApiKey() {
  const legacy = localStorage.getItem(LEGACY);
  if (legacy) {
    await saveApiKey(legacy);
    return legacy;
  }
  const rec = await run('readonly', (s) => s.get('apiKey'));
  if (!rec) return '';
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, rec.key, rec.data);
  return new TextDecoder().decode(plain);
}
