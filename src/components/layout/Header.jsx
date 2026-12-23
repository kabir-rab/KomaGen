import InstallButton from './InstallButton.jsx';
import { openInfoModal } from '../../features/settings.js';
import SettingsMenu from './SettingsMenu.jsx';

export default function Header() {
  return (
    <header className="h-14 border-b border-white/10 bg-[#0A0A0C]/90 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-2">
        <img src="./icons/icon-192x192.png" alt="KomaGen" className="w-8 h-8 rounded-lg border border-[#7C5CFC]/40 object-cover shadow-sm" />
        <span className="font-bold tracking-tight text-sm sm:text-base">
          {"KomaGen "}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <InstallButton />
        <button type="button" onClick={(event) => { openInfoModal(); }} title="How KomaGen works" aria-label="How KomaGen works" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 flex items-center justify-center">
          <i data-lucide="info" className="w-4 h-4" />
        </button>
        <SettingsMenu />
      </div>
    </header>
  );
}
