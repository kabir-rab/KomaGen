import { dismissRateLimit } from '../../features/ui.js';

export default function RateLimitBanner() {
  return (
    <div id="rateLimitBanner" className="hidden bg-amber-500/15 border-b border-amber-500/30 px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm z-50">
      <div className="text-amber-200">
        <strong className="font-semibold">
          API Rate Limit Reached:
        </strong>
        <span id="rateLimitText" />
      </div>
      <button onClick={(event) => { dismissRateLimit(); }} className="text-amber-300 hover:text-white px-2 py-1">
        ✕
      </button>
    </div>
  );
}
