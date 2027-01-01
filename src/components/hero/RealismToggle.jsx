import { useEffect, useState } from 'react';
import { state } from '../../features/state.js';
import { RESET_EVENT } from '../../features/uiEvents.js';

export default function RealismToggle() {
  const [on, setOn] = useState(state.keepRealistic);
  useEffect(() => {
    const sync = () => setOn(state.keepRealistic);
    window.addEventListener(RESET_EVENT, sync);
    return () => window.removeEventListener(RESET_EVENT, sync);
  }, []);
  const toggle = () => {
    state.keepRealistic = !on;
    try { localStorage.setItem('komagen_keep_realistic_v2', String(!on)); } catch { /* optional preference */ }
    setOn(!on);
  };

  return (
    <button type="button" role="switch" aria-checked={on} onClick={toggle} className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-left">
      <span>
        <span className="block text-xs font-semibold text-white">Keep realistic features</span>
        <span className="block text-[11px] text-zinc-400">Preserves face, body shape, beard and hairstyle from your picture.</span>
      </span>
      <span aria-hidden="true" className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${on ? 'bg-[#7C5CFC]' : 'bg-zinc-700'}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
