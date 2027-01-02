import { useState } from 'react';
import { renderScenePreview } from '../../features/comic.js';
import { isPrintQuality, setPrintQuality } from '../../features/pageFormat.js';

export default function PrintToggle() {
  const [on, setOn] = useState(isPrintQuality);
  const toggle = () => {
    setPrintQuality(!on);
    setOn(!on);
    // Pages of an earlier comic were drawn at the other quality.
    renderScenePreview();
  };

  return (
    <button type="button" id="printQualityToggle" role="switch" aria-checked={on} onClick={toggle} className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-left">
      <span>
        <span className="block text-xs font-semibold text-white">Print quality</span>
        <span className="block text-[11px] text-zinc-400">Sharper pages for printing a book. Uses more storage and may cost more; some models can't do it.</span>
      </span>
      <span aria-hidden="true" className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${on ? 'bg-[#7C5CFC]' : 'bg-zinc-700'}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
