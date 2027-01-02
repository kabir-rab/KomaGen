import { useEffect, useState } from 'react';
import InstallButton from './InstallButton.jsx';
import PencilRing from './PencilRing.jsx';
import { state } from '../../features/state.js';
import { loadApiKey, saveApiKey } from '../../features/security.js';
import { checkKey, KEY_EVENT } from '../../features/keyCheck.js';

const REJECTED = 'Google didn’t accept that key. Check it and try again.';

export default function KeyGate({ children }) {
  const [status, setStatus] = useState('checking'); // checking | locked | open
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const apply = (next, message = '') => {
    setStatus(next);
    setError(message);
    const label = document.getElementById('apiBtnLabel');
    if (label) label.textContent = next === 'open' ? 'Ready' : 'API';
  };

  useEffect(() => {
    // A key that was saved earlier still opens the app offline.
    const verify = async () => {
      if (!state.apiKey) return apply('locked');
      const result = await checkKey(state.apiKey);
      return result === 'invalid' ? apply('locked', REJECTED) : apply('open');
    };
    loadApiKey()
      .then((key) => { state.apiKey = key; return verify(); })
      .catch(() => apply('locked'));
    window.addEventListener(KEY_EVENT, verify);
    return () => window.removeEventListener(KEY_EVENT, verify);
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    const key = draft.trim();
    apply('checking');
    const result = await checkKey(key);
    if (result === 'invalid') return apply('locked', REJECTED);
    if (result === 'unknown') return apply('locked', 'Couldn’t reach Google. Check your connection and try again.');
    state.apiKey = key;
    await saveApiKey(key).catch(() => {});
    setDraft('');
    return apply('open');
  };

  const locked = status !== 'open';
  return (
    <>
      <div className="contents" ref={(el) => { if (el) el.inert = locked; }}>{children}</div>
      {locked && (
        <div role="dialog" aria-modal="true" aria-labelledby="gateTitle" className="fixed inset-0 z-[95] bg-[#0A0A0C] overflow-y-auto flex p-5">
          <form onSubmit={submit} className="w-full max-w-sm m-auto text-sm">
            <img src="./icons/icon-192x192.png" alt="" className="w-20 h-20 rounded-2xl" />
            <h1 id="gateTitle" className="mt-4 text-xl font-bold">Add your Gemini API key</h1>
            <p className="mt-2 text-zinc-400">
              KomaGen needs a working key before you can start. Get one from{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-[#c4b5fd] underline">Google AI Studio</a>.
            </p>
            <label htmlFor="gateKey" className="block mt-4 font-medium">API key</label>
            <input id="gateKey" type="password" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full mt-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 font-mono focus:outline-none focus:border-[#7C5CFC]" />
            {error && <p role="alert" className="mt-2 text-rose-300">{error}</p>}
            <button type="submit" disabled={status === 'checking' || !draft.trim()} className="mt-4 w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-[#7C5CFC] font-semibold disabled:opacity-50">
              {status === 'checking' && <PencilRing size={18} />}
              {status === 'checking' ? 'Checking…' : 'Save and continue'}
            </button>
            {/* The bottom padding leaves room for the install hint under the button. */}
            <div className="mt-3 pb-16 flex justify-center"><InstallButton /></div>
          </form>
        </div>
      )}
    </>
  );
}
