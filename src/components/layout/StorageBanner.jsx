import { dismissStorageBanner } from '../../features/storage.js';

export default function StorageBanner() {
  return (
    <div id="storageBanner" className="hidden bg-amber-500/15 border-b border-amber-500/40 px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm z-50">
      <div className="text-amber-200">
        <strong className="font-semibold">
          Storage Warning:
        </strong>
        <span id="storageText" />
      </div>
      <button onClick={(event) => { dismissStorageBanner(); }} className="text-amber-300 hover:text-white px-2 py-1">
        ✕
      </button>
    </div>
  );
}
