import PencilRing from '../layout/PencilRing.jsx';

// showLoaderOverlay changes the emoji by its id.
const EMOJI = '<span id="loaderEmoji" class="text-3xl">⚡</span>';

export default function LoaderOverlay() {
  return (
    <div id="loaderOverlay" className="hidden fixed inset-0 bg-[#0A0A0C]/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-5">
        <PencilRing size={112} center={EMOJI} />
      </div>
      <div id="loaderTitle" className="sr-only">
        Summoning Your Hero
      </div>
      <p id="loaderMessage" className="text-xs text-[#d8b4fe] mt-1.5 max-w-xs min-h-[2.25rem]">
        Warming up the ink pens and speed lines...
      </p>
      <p id="loaderCount" className="text-xs font-semibold text-white mt-2 min-h-[1rem]" />
    </div>
  );
}
