import Thumb from './Thumb.jsx';

export const ROLES = { villain: 'Villain', ally: 'Ally', other: 'Other' };

const source = (c) => (c.photo ? 'From an uploaded picture' : c.inCast ? 'From a description' : 'From the storyline');

export default function CharacterList({ characters, onOpen, onView, onContinue }) {
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-bold text-white">Supporting cast</h2>
        <p className="text-[11px] text-zinc-400">Optional. Add villains, friends or pets to keep in your story.</p>
      </div>
      {characters.length === 0 && (
        <p className="rounded-2xl border border-white/10 bg-[#141418] p-4 text-xs text-zinc-400">No characters yet.</p>
      )}
      <ul id="castList" className="space-y-2">
        {characters.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#141418] p-2">
            <Thumb character={c} onView={onView} />
            <button type="button" data-edit onClick={() => onOpen(c.id)} className="flex-1 min-w-0 min-h-[56px] flex items-center justify-between gap-2 text-left">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{c.name || 'Unnamed character'}</span>
                <span className="block text-[11px] text-[#c4b5fd]">{ROLES[c.role] || ROLES.other}</span>
                <span className="block text-[11px] text-zinc-500">{source(c)}{c.outdated ? ' · portrait out of date' : ''}</span>
              </span>
              <span aria-hidden="true" className="pr-2 text-zinc-500">›</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" id="castAddBtn" onClick={() => onOpen(null)} className="w-full min-h-[44px] rounded-xl border border-dashed border-white/15 text-xs text-[#c4b5fd] hover:bg-white/5">
        + Add character
      </button>
      <button type="button" id="castContinueBtn" onClick={onContinue} className="w-full py-3 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm">
        Continue to story →
      </button>
    </div>
  );
}
