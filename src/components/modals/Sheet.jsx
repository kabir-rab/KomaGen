import { createPortal } from 'react-dom';

export default function Sheet({ title, onClose, children, actions }) {
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-md max-h-[85vh] flex flex-col rounded-2xl bg-[#141418] border border-white/10 p-5">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <div className="mt-3 overflow-y-auto space-y-3 text-xs leading-relaxed text-zinc-300">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          {actions ?? <button type="button" autoFocus onClick={onClose} className="px-4 py-2 rounded-xl bg-[#7C5CFC] text-xs font-semibold text-white">Close</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
