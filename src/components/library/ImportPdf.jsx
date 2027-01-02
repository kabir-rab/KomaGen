import { useRef, useState } from 'react';
import { importPdf, MAX_FILE_MB, MAX_PAGES } from '../../features/pdfImport.js';
import { hideLoaderOverlay, setLoaderProgress, showLoaderOverlay } from '../../features/loader.js';

export default function ImportPdf() {
  const input = useRef(null);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState({ text: '', error: false });

  const onChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage({ text: '', error: false });
    setBusy('Opening…');
    showLoaderOverlay('Importing PDF', { emoji: '📥', line: 'Importing PDF' });
    try {
      const title = await importPdf(file, (n, total, done) => {
        setBusy(`Importing page ${n} of ${total}…`);
        setLoaderProgress(done, total, `Importing page ${n} of ${total}`);
      });
      setMessage({ text: `Added “${title}” to your library.`, error: false });
    } catch (e) {
      setMessage({ text: e.message, error: true });
    } finally {
      hideLoaderOverlay();
      setBusy('');
    }
  };

  return (
    <div className="space-y-1">
      <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={onChange} />
      <button type="button" disabled={Boolean(busy)} onClick={() => input.current.click()} className="w-full h-11 rounded-xl bg-[#7C5CFC]/20 hover:bg-[#7C5CFC]/30 border border-[#7C5CFC]/40 text-sm font-semibold text-[#d8b4fe] disabled:opacity-60">
        {busy || 'Import a PDF comic'}
      </button>
      <p className="text-[11px] text-zinc-500">
        Only import files from people you trust. Up to {MAX_PAGES} pages and {MAX_FILE_MB} MB. The file stays on your device.
      </p>
      <p role="status" className={`text-xs ${message.error ? 'text-rose-300' : 'text-emerald-300'}`}>{message.text}</p>
    </div>
  );
}
