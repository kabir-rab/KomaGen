import { addLog } from './console.js';
import { state } from './state.js';

export // ==================== IMAGE COMPRESSION & MAX STORAGE (INDEXEDDB + QUOTA) ====================
const IDB_DB_NAME = 'komagen_db_v6';

export const IDB_STORE = 'store';

export const STORAGE_WARN_RATIO = 0.82;

export  // Warn when >= 82% of estimated quota

function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet(key) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSet(key, val) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const req = tx.objectStore(IDB_STORE).put(val, key);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export function dismissStorageBanner() {
  document.getElementById('storageBanner').classList.add('hidden');
}

export function showStorageWarning(msg) {
  const el = document.getElementById('storageBanner');
  document.getElementById('storageText').textContent = msg;
  el.classList.remove('hidden');
  addLog('warn', 'Storage', msg);
}

export async function updateStorageMeter() {
  let usedBytes = 0;
  let quotaBytes = 0;

  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usedBytes = est.usage || 0;
      quotaBytes = est.quota || 0;
    } catch (_) {}
  }

  if (!usedBytes) {
    const heroStr = JSON.stringify(state.hero || '');
    const storiesStr = JSON.stringify(state.stories || '');
    usedBytes = (heroStr.length + storiesStr.length) * 2;
  }

  const usedMB = (usedBytes / (1024 * 1024)).toFixed(2);
  const quotaMB = quotaBytes ? (quotaBytes / (1024 * 1024)).toFixed(0) : null;
  const ratio = quotaBytes ? Math.min(1, usedBytes / quotaBytes) : Math.min(1, usedBytes / (200 * 1024 * 1024));
  const pct = Math.round(ratio * 100);

  const label = document.getElementById('storageUsageLabel');
  const bar = document.getElementById('storageMeterBar');
  if (label) label.textContent = quotaMB ? `Storage: ${usedMB} / ${quotaMB} MB (${pct}%)` : `Storage: ~${usedMB} MB`;
  if (bar) {
    bar.style.width = `${Math.max(2, pct)}%`;
    bar.className = ratio >= STORAGE_WARN_RATIO
      ? 'h-full bg-rose-500 transition-all duration-300'
      : ratio >= 0.65
      ? 'h-full bg-amber-400 transition-all duration-300'
      : 'h-full bg-[#7C5CFC] transition-all duration-300';
  }

  if (quotaBytes && ratio >= STORAGE_WARN_RATIO) {
    showStorageWarning(`Browser storage is ${pct}% full (${usedMB} / ${quotaMB} MB). Export comics as PDF and delete old stories to free space.`);
  }
}

export async function persistHero() {
  let saved = true;
  try {
    // Older versions also kept a copy here, which could bring a cleared hero back.
    localStorage.removeItem('komagen_hero');
    await idbSet('hero', state.hero);
  } catch (e) {
    saved = false;
    addLog('warn', 'Storage', 'IndexedDB hero save failed: ' + e.message);
  }
  await updateStorageMeter();
  return saved;
}

export async function persistStories() {
  let saved = true;
  try {
    await idbSet('stories', state.stories);
  } catch (e) {
    saved = false;
    if (e && (e.name === 'QuotaExceededError' || String(e).includes('Quota'))) {
      showStorageWarning('Storage quota exceeded! Export a comic as PDF and delete older stories to save new ones.');
    } else {
      addLog('warn', 'Storage', 'IndexedDB stories save failed: ' + e.message);
    }
  }
  await updateStorageMeter();
  return saved;
}

export function compressDataUrl(dataUrl, maxDim = 1280, quality = 0.78) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const webp = canvas.toDataURL('image/webp', quality);
      if (webp.startsWith('data:image/webp')) {
        resolve(webp);
      } else {
        resolve(canvas.toDataURL('image/jpeg', quality));
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
