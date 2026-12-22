import React, { useEffect, useState } from 'react';
import { Terminal, Trash2, X, Copy, Check } from 'lucide-react';
import { subscribeLogs, clearLogs } from '../../services/logger';

export default function ErrorConsole({ isOpen, onClose }) {
  const [logs, setLogs] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    return subscribeLogs(setLogs);
  }, []);

  if (!isOpen) return null;

  const copyEntry = (entry) => {
    const text = `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.source}] ${entry.message}${entry.details ? `
${entry.details}` : ''}`;
    navigator.clipboard.writeText(text);
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const badgeStyle = (level) => {
    if (level === 'error') return 'text-rose-400 bg-rose-500/15 border-rose-500/30';
    if (level === 'warn') return 'text-amber-400 bg-amber-500/15 border-amber-500/30';
    return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
  };

  return (
    <div className="fixed inset-x-0 bottom-0 h-72 bg-[#0D0D11]/95 backdrop-blur-xl border-t border-white/10 z-50 flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Terminal className="w-4 h-4 text-[#7C5CFC]" />
          <span>Debug & Error Console</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">{logs.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearLogs}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-white/5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button onClick={onClose} className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 font-mono text-xs">
        {logs.length === 0 ? (
          <div className="text-zinc-500 text-center py-10">No logs recorded yet. API calls and errors will appear here.</div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="bg-[#141418] border border-white/5 rounded-lg p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-zinc-500">{entry.timestamp}</span>
                  <span className={`px-1.5 py-0.5 rounded border text-[10px] uppercase ${badgeStyle(entry.level)}`}>
                    {entry.level}
                  </span>
                  <span className="text-[#7C5CFC] font-semibold">[{entry.source}]</span>
                  <span className="text-zinc-200">{entry.message}</span>
                </div>
                <button
                  onClick={() => copyEntry(entry)}
                  className="text-zinc-500 hover:text-white p-1 shrink-0"
                  title="Copy log entry"
                >
                  {copiedId === entry.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              {entry.details && (
                <pre className="mt-2 p-2 rounded bg-black/40 text-zinc-400 overflow-x-auto max-h-32 whitespace-pre-wrap break-all">
                  {entry.details}
                </pre>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
