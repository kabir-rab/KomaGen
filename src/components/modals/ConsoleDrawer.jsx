import { renderLogs, copyLogs, clearLogs, toggleConsole } from '../../features/console.js';

export default function ConsoleDrawer() {
  return (
    <div id="consoleDrawer" className="hidden fixed inset-x-0 bottom-0 h-72 bg-[#0D0D11]/95 backdrop-blur-xl border-t border-white/10 z-50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white">
            {"System & Error Console"}
          </span>
          <span id="logCountBadge" className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
            0
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <select id="logFilterSelect" onChange={(event) => { renderLogs(); }} className="bg-black/50 border border-white/10 rounded px-2 py-0.5 text-[11px] text-zinc-200">
            <option value="all">
              All
            </option>
            <option value="error">
              Errors
            </option>
            <option value="warn">
              Warnings
            </option>
            <option value="info">
              Info
            </option>
          </select>
          <button onClick={(event) => { copyLogs(); }} className="text-zinc-300 hover:text-white">
            Copy
          </button>
          <button onClick={(event) => { clearLogs(); }} className="text-zinc-400 hover:text-white">
            Clear
          </button>
          <button onClick={(event) => { toggleConsole(); }} className="text-zinc-400 hover:text-white">
            Close
          </button>
        </div>
      </div>
      <div id="consoleLogs" className="flex-1 overflow-y-auto p-3 space-y-2 font-mono text-[11px]" />
    </div>
  );
}
