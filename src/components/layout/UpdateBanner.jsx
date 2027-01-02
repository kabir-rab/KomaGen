import { useSyncExternalStore } from 'react';
import { isDownloading, isUpdateReady, reloadNow, subscribe } from '../../pwa/update.js';
import PencilRing from './PencilRing.jsx';

export default function UpdateBanner() {
  const ready = useSyncExternalStore(subscribe, isUpdateReady);
  const downloading = useSyncExternalStore(subscribe, isDownloading);
  if (!ready && !downloading) return null;

  return (
    <div role="status" className="fixed bottom-20 inset-x-4 z-[96] max-w-sm mx-auto rounded-xl bg-[#141418] border border-[#7C5CFC]/50 shadow-xl p-3 flex items-center justify-between gap-3 text-sm">
      {ready ? (
        <>
          <span>Update ready</span>
          <button type="button" onClick={reloadNow} className="px-4 py-2 rounded-xl bg-[#7C5CFC] text-xs font-semibold text-white">Reload</button>
        </>
      ) : (
        <span className="flex items-center gap-3">
          <PencilRing size={28} />
          Downloading new version
        </span>
      )}
    </div>
  );
}
