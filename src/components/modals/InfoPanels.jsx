import { useState, useSyncExternalStore } from 'react';
import { checkForUpdate, isUpdateReady, reloadNow, subscribe } from '../../pwa/update.js';
import { IS_BETA, RELEASE_DATE, VERSION } from '../../appInfo.js';
import PencilRing from '../layout/PencilRing.jsx';

const Section = ({ title, children }) => (
  <section>
    <h3 className="font-semibold text-white">{title}</h3>
    <p className="mt-1">{children}</p>
  </section>
);

export function SafetyInfo() {
  return (
    <>
      <Section title="Always get consent">Only use a person’s picture if they have agreed, including to it being turned into a character.</Section>
      <Section title="No images of children">Do not upload pictures of anyone under 18.</Section>
      <Section title="Protect privacy">Avoid photos showing addresses, ID documents, number plates, school uniforms or other identifying details.</Section>
      <Section title="Create responsibly">Don’t use the app to impersonate, mock or harm anyone, or to make explicit, violent or hateful content.</Section>
      <Section title="Shared devices">Anyone using this browser may see your projects, photos and comics, and use your saved key. Remove them when you finish.</Section>
    </>
  );
}

export function DataInfo() {
  return (
    <>
      <Section title="How your picture is processed">Pictures are resized in your browser. When you generate, they are sent over a secure connection to Google’s Gemini service with your instructions (such as names, descriptions, your story and changes you type), and the results come back to your device.</Section>
      <Section title="Which pictures are sent">A story page is sent with your hero’s drawing (and your hero photo if “Keep realistic features” was on), drawings of the other characters on it and usually the page before. A character’s uploaded picture is sent when they are drawn from it, and with each page they appear on while their “Keep realistic features” is on. The title page is sent with page 1, your hero’s pictures and the pictures of the characters ticked for the cover.</Section>
      <Section title="Stored on your device, encrypted">Your API key.</Section>
      <Section title="Stored on your device, not encrypted">Your projects (each with its hero, cast, story, any uploaded photos and up to five earlier drawings of the hero and of each character), your comics in the Library, and your model and reader preferences. Nothing is synced: it stays in this browser.</Section>
      <Section title="What KomaGen collects">Nothing. The app has no server of its own.</Section>
      <Section title="Removing your data">A project keeps its hero, photos and story until you remove them, also after you make a comic. To delete your hero’s photo, tap it on the project page, then “Delete photo”. For a character, open them on the Cast tab and use “Remove photo” or “Delete character”. Drawings already made from a photo are kept. You can delete a project from its ⋯ menu (its comics stay in the Library; a duplicated project is a separate copy), delete comics in the Library, or clear this site’s data in your browser to remove everything. Comics made before projects stay in the Library, unchanged.</Section>
      <p>
        Google handles what you send under the{' '}
        <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="text-[#c4b5fd] underline">Gemini API terms</a>.
      </p>
    </>
  );
}

const UPDATE_STATUS = {
  checking: 'Checking…',
  current: 'KomaGen is up to date.',
  ready: 'Update ready.',
  offline: 'You’re offline. Connect to check for updates.',
  error: 'Couldn’t check. Try again later.',
  unavailable: 'Update checks aren’t available here.',
};

function UpdateCheck() {
  const ready = useSyncExternalStore(subscribe, isUpdateReady);
  const [result, setResult] = useState('');
  const status = ready ? 'ready' : result;
  const check = async () => {
    setResult('checking');
    setResult(await checkForUpdate());
  };

  return (
    <div className="space-y-2">
      <button type="button" disabled={status === 'checking'} onClick={ready ? reloadNow : check} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold disabled:opacity-50">
        {ready ? 'Reload' : 'Check for updates'}
      </button>
      <p role="status" className="flex items-center gap-2">
        {status === 'checking' && <PencilRing size={18} />}
        {UPDATE_STATUS[status]}
      </p>
    </div>
  );
}

export function AboutInfo() {
  return (
    <>
      <Section title="Version">
        {VERSION}
        {IS_BETA && <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">Beta</span>}
      </Section>
      <Section title="Release date">{RELEASE_DATE}</Section>
      <UpdateCheck />
      <Section title="What it does">Create a hero, write a story and turn it into manga pages using Google’s Gemini AI.</Section>
      <Section title="Licence">Open source under the MIT Licence. No warranty. Not affiliated with Google.</Section>
    </>
  );
}
