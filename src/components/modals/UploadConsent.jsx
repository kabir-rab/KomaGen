import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import { CONSENT_EVENT } from '../../features/uiEvents.js';

export default function UploadConsent() {
  const [pending, setPending] = useState(null);

  useEffect(() => {
    const ask = (e) => setPending(() => e.detail);
    window.addEventListener(CONSENT_EVENT, ask);
    return () => window.removeEventListener(CONSENT_EVENT, ask);
  }, []);

  if (!pending) return null;
  const close = () => setPending(null);

  return (
    <Sheet
      title="Before you upload"
      onClose={close}
      actions={
        <>
          <button type="button" onClick={close} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold">Cancel</button>
          <button type="button" onClick={() => { pending(); close(); }} className="px-4 py-2 rounded-xl bg-[#7C5CFC] text-xs font-semibold text-white">I agree, continue</button>
        </>
      }
    >
      <ul className="list-disc pl-5 space-y-2">
        <li>Only use a picture if everyone in it has given their consent.</li>
        <li><strong className="text-white">Do not upload images of children.</strong></li>
        <li>Use safe, appropriate images only: nothing explicit, violent, hateful or private, and no ID documents.</li>
        <li>Your picture is sent to Google’s Gemini service when you generate from it.</li>
      </ul>
    </Sheet>
  );
}
