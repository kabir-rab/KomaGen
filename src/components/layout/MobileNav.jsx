import { switchTab } from '../../features/ui.js';

export default function MobileNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 h-16 bg-[#0D0D11]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4 z-40">
      <button onClick={(event) => { switchTab('hero'); }} data-tab="hero" className="nav-btn flex flex-col items-center justify-center gap-1 text-[10px] text-[#7C5CFC] font-semibold">
        <i data-lucide="user-round" className="w-5 h-5" />
        <span>
          Hero
        </span>
      </button>
      <button onClick={(event) => { switchTab('create'); }} data-tab="create" className="nav-btn flex flex-col items-center justify-center gap-1 text-[10px] text-zinc-500">
        <i data-lucide="pen-line" className="w-5 h-5" />
        <span>
          Create
        </span>
      </button>
      <button onClick={(event) => { switchTab('library'); }} data-tab="library" className="nav-btn flex flex-col items-center justify-center gap-1 text-[10px] text-zinc-500">
        <i data-lucide="library" className="w-5 h-5" />
        <span>
          Library
        </span>
      </button>
      <button onClick={(event) => { switchTab('read'); }} data-tab="read" className="nav-btn flex flex-col items-center justify-center gap-1 text-[10px] text-zinc-500">
        <i data-lucide="book-open" className="w-5 h-5" />
        <span>
          Read
        </span>
      </button>
    </nav>
  );
}
