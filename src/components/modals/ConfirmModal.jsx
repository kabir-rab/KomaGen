import { resolveConfirm } from '../../features/settings.js';

export default function ConfirmModal() {
  return (
    <div id="confirmModal" className="hidden fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/10 rounded-2xl max-w-sm w-full p-5 space-y-4">
        <div className="space-y-1">
          <h3 id="confirmTitle" className="font-semibold text-base text-white">
            Confirm Action
          </h3>
          <p id="confirmMessage" className="text-xs text-zinc-300 leading-relaxed">
            Are you sure?
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" id="confirmCancelBtn" onClick={(event) => { resolveConfirm(false); }} className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300">
            Cancel
          </button>
          <button type="button" id="confirmOkBtn" onClick={(event) => { resolveConfirm(true); }} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white">
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
