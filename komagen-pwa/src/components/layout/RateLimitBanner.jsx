import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, X } from 'lucide-react';

export default function RateLimitBanner({ rateLimitInfo, onDismiss }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!rateLimitInfo?.resetAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.ceil((rateLimitInfo.resetAt - Date.now()) / 1000));
      setRemaining(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [rateLimitInfo]);

  if (!rateLimitInfo) return null;

  const isReset = remaining <= 0;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins > 0 ? `${mins}m ` : ''}${secs}s`;

  return (
    <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2.5 flex items-center justify-between gap-3 text-sm z-50">
      <div className="flex items-center gap-2.5 text-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          <strong className="font-semibold">API Rate Limit Reached:</strong>{' '}
          {isReset
            ? 'Quota cooldown complete — you can retry generating now.'
            : `Gemini temporarily paused requests. Estimated reset at ${new Date(rateLimitInfo.resetAt).toLocaleTimeString()} (`}
          {!isReset && (
            <span className="inline-flex items-center gap-1 font-mono text-amber-300 font-semibold">
              <Clock className="w-3.5 h-3.5" /> {formatted}
            </span>
          )}
          {!isReset && ')'}
        </span>
      </div>
      <button onClick={onDismiss} className="text-amber-300 hover:text-white p-1 rounded">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
