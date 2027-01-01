export default function LoaderOverlay() {
  return (
    <div id="loaderOverlay" className="hidden fixed inset-0 bg-[#0A0A0C]/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="relative w-24 h-24 flex items-center justify-center mb-5">
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#7C5CFC]/60 loader-ring" />
        <div className="w-16 h-16 rounded-2xl bg-[#7C5CFC]/20 border border-[#7C5CFC]/50 flex items-center justify-center text-3xl loader-float" id="loaderEmoji">
          ⚡
        </div>
      </div>
      <div id="loaderTitle" className="text-base font-semibold text-white tracking-tight">
        Summoning Your Hero
      </div>
      <p id="loaderMessage" className="text-xs text-[#d8b4fe] mt-1.5 max-w-xs min-h-[2.25rem]">
        Warming up the ink pens and speed lines...
      </p>
      <p id="loaderCount" className="text-xs text-zinc-300 mt-1 min-h-[1rem]" />
      <div className="mt-4 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#7C5CFC] animate-bounce" style={{ "animationDelay": "0ms" }} />
        <span className="w-2 h-2 rounded-full bg-[#a78bfa] animate-bounce" style={{ "animationDelay": "150ms" }} />
        <span className="w-2 h-2 rounded-full bg-[#e9d5ff] animate-bounce" style={{ "animationDelay": "300ms" }} />
      </div>
    </div>
  );
}
