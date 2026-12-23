import InstallButton from './InstallButton.jsx';
import { openInfoModal, openSettings } from '../../features/settings.js';
import { toggleConsole } from '../../features/console.js';

export default function Header() {
  return (
    <header className="h-14 border-b border-white/10 bg-[#0A0A0C]/90 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-2">
        <img src="./icons/icon-192x192.png" alt="KomaGen" className="w-8 h-8 rounded-lg border border-[#7C5CFC]/40 object-cover shadow-sm" />
        <span className="font-bold tracking-tight text-sm sm:text-base">
          {"KomaGen "}
          <span className="text-[10px] font-mono text-zinc-500 ml-1">
            v24
          </span>
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <InstallButton />
        <button type="button" onClick={(event) => { openInfoModal(); }} title="How KomaGen works" aria-label="How KomaGen works" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 flex items-center justify-center">
          <i data-lucide="info" className="w-4 h-4" />
        </button>
        <button type="button" onClick={(event) => { toggleConsole(); }} title="Console logs" aria-label="Console logs" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 flex items-center justify-center">
          <i data-lucide="terminal" className="w-4 h-4" />
        </button>
        <button type="button" onClick={(event) => { openSettings(); }} id="apiBtn" title="Gemini API Settings" aria-label="Gemini API Settings" className="h-8 px-2.5 rounded-lg bg-[#7C5CFC]/20 hover:bg-[#7C5CFC]/30 border border-[#7C5CFC]/40 text-[#d8b4fe] flex items-center gap-1.5 text-xs font-medium">
          <i data-lucide="key-round" className="w-3.5 h-3.5" />
          <span id="apiBtnLabel" className="hidden sm:inline">
            API
          </span>
        </button>
      </div>
    </header>
  );
}
