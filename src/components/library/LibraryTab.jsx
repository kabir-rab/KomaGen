import ImportPdf from './ImportPdf.jsx';

export default function LibraryTab() {
  return (
    <section id="tab-library" className="hidden space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">
          Saved Stories
        </h2>
        <span id="storageUsageLabel" className="text-[11px] font-mono text-zinc-400">
          Storage: 0 MB
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
        <div id="storageMeterBar" className="h-full bg-[#7C5CFC] transition-all duration-300" style={{ "width": "0%" }} />
      </div>
      <ImportPdf />
      <div id="libraryList" className="space-y-2" />
    </section>
  );
}
