import { IS_BETA, RELEASE_DATE, VERSION } from '../../appInfo.js';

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
      <Section title="Shared devices">Anyone using this browser may see your stories and use your saved key. Remove them when you finish.</Section>
    </>
  );
}

export function DataInfo() {
  return (
    <>
      <Section title="How your picture is processed">It is resized in your browser. When you generate, it is sent over a secure connection to Google’s Gemini service with your instructions, and the results come back to your device. Story pages reuse your hero image in the same way, and your original picture too if “Keep realistic features” was on.</Section>
      <Section title="Stored on your device, encrypted">Your API key.</Section>
      <Section title="Stored on your device, not encrypted">Your hero (including any uploaded picture), your stories and pages, and your model and reader preferences.</Section>
      <Section title="What KomaGen collects">Nothing. The app has no server of its own.</Section>
      <Section title="Removing your data">Delete stories in the Library, use Start Over to clear your hero, or clear this site’s data in your browser to remove everything.</Section>
      <p>
        Google handles what you send under the{' '}
        <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="text-[#c4b5fd] underline">Gemini API terms</a>.
      </p>
    </>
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
      <Section title="What it does">Create a hero, write a story and turn it into manga pages using Google’s Gemini AI.</Section>
      <Section title="Licence">Open source under the MIT Licence. No warranty. Not affiliated with Google.</Section>
    </>
  );
}
