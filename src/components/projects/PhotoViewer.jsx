import { setHeroStep } from '../../features/avatar.js';
import { clearOriginalRef } from '../../features/hero.js';
import { notifyProjects } from '../../features/projects.js';
import { confirmAction } from '../../features/settings.js';
import { state } from '../../features/state.js';
import { switchTab } from '../../features/ui.js';

/** The hero's own photo at full size, with what can be done with it. */
export default function PhotoViewer({ src, name, onClose }) {
  const replace = () => {
    onClose();
    state.heroCreationMode = 'photo';
    switchTab('hero');
    setHeroStep(3);
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = src;
    const type = src.slice(src.indexOf('/') + 1, src.indexOf(';'));
    a.download = `${(name || 'hero').replace(/\s+/g, '_').toLowerCase()}_photo.${type === 'jpeg' ? 'jpg' : type}`;
    a.click();
  };
  const remove = async () => {
    const ok = await confirmAction('Delete photo', 'Delete this photo from the project? The drawn hero stays.', 'Delete photo');
    if (!ok) return;
    clearOriginalRef(); // also saves, which removes the copy kept for earlier versions
    for (const id of ['origRefThumb', 'lightboxImg']) document.getElementById(id)?.removeAttribute('src');
    onClose();
    notifyProjects();
  };
  const button = 'flex-1 py-3 rounded-xl border text-xs font-semibold';

  return (
    <div id="photoViewer" role="dialog" aria-modal="true" aria-label="Your photo" className="fixed inset-0 z-[45] !mt-0 bg-black/95 flex flex-col p-4 gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-200">Your photo</span>
        <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white">Close ✕</button>
      </div>
      <div className="flex-1 min-h-0">
        <img src={src} alt="Your uploaded photo" className="w-full h-full object-contain" />
      </div>
      <p className="text-center text-[11px] text-zinc-400">After replacing the photo, draw the hero again.</p>
      <div className="flex gap-2 w-full max-w-md mx-auto">
        <button type="button" onClick={replace} className={`${button} bg-[#7C5CFC] border-[#7C5CFC] text-white`}>Replace</button>
        <button type="button" onClick={download} className={`${button} bg-white/10 border-white/10 text-white`}>Download</button>
        <button type="button" onClick={remove} className={`${button} bg-rose-500/15 border-rose-500/30 text-rose-200`}>Delete photo</button>
      </div>
    </div>
  );
}
