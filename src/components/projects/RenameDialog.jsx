import { useState } from 'react';

export default function RenameDialog({ name, onSave, onCancel }) {
  const [value, setValue] = useState(name);
  // Saving what was already there changes nothing, so an automatic name stays automatic.
  const submit = (e) => {
    e.preventDefault();
    if (value.trim() === name.trim()) onCancel();
    else onSave(value);
  };
  return (
    <div className="fixed inset-0 z-[45] bg-black/75 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <form role="dialog" aria-modal="true" aria-labelledby="renameTitle" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()} className="w-full max-w-sm rounded-2xl bg-[#141418] border border-white/10 p-5 space-y-3">
        <h3 id="renameTitle" className="font-semibold text-base text-white">Rename project</h3>
        <input id="projectNameInput" autoFocus maxLength={60} value={value} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} aria-label="Project name" className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#7C5CFC]" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-xs font-semibold text-white">Save</button>
        </div>
      </form>
    </div>
  );
}
