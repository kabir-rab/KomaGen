/** The portrait, else the uploaded picture, else an initial. A picture opens full size when tapped. */
export default function Thumb({ character, onView }) {
  const src = character.portrait || character.photo;
  const box = 'w-14 h-14 shrink-0 rounded-xl border border-white/10 overflow-hidden bg-black/40';
  if (!src) {
    return <div aria-hidden="true" className={`${box} flex items-center justify-center text-lg font-semibold text-zinc-500`}>{(character.name || '?').slice(0, 1).toUpperCase()}</div>;
  }
  const label = `${character.name || 'Character'}: ${character.portrait ? 'portrait' : 'uploaded picture'}`;
  return (
    <button type="button" data-view onClick={() => onView(src, label)} aria-label={`View ${label}`} className={box}>
      <img src={src} alt="" className="w-full h-full object-cover" />
    </button>
  );
}
