import { dismissSafetyBanner } from '../../features/safety.js';

export default function SafetyBanner() {
  return (
    <div id="safetyBanner" className="hidden bg-rose-500/15 border-b border-rose-500/40 px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm z-50">
      <div className="text-rose-200">
        <strong className="font-semibold">
          Safety Check:
        </strong>
        <span id="safetyText" />
      </div>
      <button onClick={(event) => { dismissSafetyBanner(); }} className="text-rose-300 hover:text-white px-2 py-1">
        ✕
      </button>
    </div>
  );
}
