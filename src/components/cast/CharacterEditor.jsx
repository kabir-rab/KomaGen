import { ROLES } from './CharacterList.jsx';

const field = 'w-full mt-1 min-h-[44px] bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#7C5CFC]';
const choice = (on) => `min-h-[44px] rounded-lg font-medium transition ${on ? 'bg-[#7C5CFC] text-white' : 'text-zinc-400 hover:text-white'}`;
const plain = 'w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-white';
const card = 'bg-[#141418] border border-white/10 rounded-2xl p-4 space-y-3';
const danger = 'w-full min-h-[44px] rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300';

export default function CharacterEditor({ editing, character, styleName, heroName, others, onType, onMode, onChoosePicture, onRemovePhoto, onLikeness, onDraw, onChangeText, onApply, onUndo, onView, onDelete, onBack }) {
  const { form, wantsPicture, note, created, change = '' } = editing;
  const { photo = null, portrait = null, keepLikeness = true, outdated = false, locked = false, changes = [], history = [] } = character || {};
  const name = form.name.trim();
  const same = (other) => name && other.trim().toLowerCase() === name.toLowerCase();
  const clash = same(heroName) ? 'That is your hero’s name. Choose another.'
    : others.some((c) => same(c.name) && (c.inCast || !created)) ? 'Another character has this name.' : '';
  const keep = keepLikeness !== false;

  return (
    <div id="castEditor" className="space-y-3">
      <button type="button" id="castBackBtn" onClick={onBack} className="min-h-[44px] pr-4 text-xs text-zinc-300">← All characters</button>

      <div className={card}>
        <label className="block text-xs text-zinc-400">
          Name
          <input id="castName" type="text" maxLength={40} value={form.name} onChange={(e) => onType('name', e.target.value)} className={field} />
        </label>
        {clash && <p role="status" className="text-[11px] text-amber-200">{clash}</p>}
        <label className="block text-xs text-zinc-400">
          Role
          <select id="castRole" value={form.role} onChange={(e) => onType('role', e.target.value)} className={field}>
            {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="block text-xs text-zinc-400">
          How they look
          <textarea id="castDesc" rows={3} aria-describedby={locked ? 'castDescLocked' : undefined} value={form.description} onChange={(e) => onType('description', e.target.value)} placeholder="Hair, face, build, clothes, colours" className={`${field} resize-none`} />
        </label>
        {locked && <p id="castDescLocked" className="text-[11px] text-amber-200">Their picture decides how they look, so this text is not sent when they are drawn. To change something, use “Describe changes” under their portrait.</p>}
      </div>

      <div className={card}>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/40 text-xs">
          <button type="button" id="castModeText" aria-pressed={!wantsPicture && !photo} onClick={() => (photo ? onRemovePhoto() : onMode(false))} className={choice(!wantsPicture && !photo)}>Describe only</button>
          <button type="button" id="castModePicture" aria-pressed={wantsPicture || Boolean(photo)} onClick={() => onMode(true)} className={choice(wantsPicture || Boolean(photo))}>Upload a picture</button>
        </div>
        {(wantsPicture || photo) && (
          <>
            {photo && (
              <button type="button" id="castPhoto" onClick={() => onView(photo, `${name || 'Character'}: uploaded picture`)} aria-label="View the uploaded picture" className="block mx-auto">
                <img src={photo} alt="Uploaded picture" className="max-h-44 rounded-xl border border-white/10" />
              </button>
            )}
            <button type="button" id="castChooseBtn" onClick={onChoosePicture} className={plain}>{photo ? 'Choose another picture' : 'Choose picture'}</button>
            <p className="text-[11px] text-zinc-500">People who have agreed, or pets. Never upload pictures of children.</p>
            {photo && (
              <>
                <button type="button" role="switch" id="castLikeness" aria-checked={keep} onClick={() => onLikeness(!keep)} className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-left">
                  <span>
                    <span className="block text-xs font-semibold text-white">Keep real likeness</span>
                    <span className="block text-[11px] text-zinc-400">Same face, body shape, hair and markings as in the picture.</span>
                  </span>
                  <span aria-hidden="true" className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${keep ? 'bg-[#7C5CFC]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${keep ? 'translate-x-5' : ''}`} />
                  </span>
                </button>
                <button type="button" id="castRemovePhoto" onClick={onRemovePhoto} className={danger}>Remove photo</button>
              </>
            )}
          </>
        )}
      </div>

      <div className={card}>
        {portrait && (
          <div className="flex flex-col items-center gap-2">
            <button type="button" id="castPortrait" onClick={() => onView(portrait, `${name || 'Character'}: portrait`)} aria-label="View the portrait">
              <img src={portrait} alt="Portrait" className="max-h-72 rounded-xl border border-white/10" />
            </button>
            {outdated && <p id="castOutdated" role="status" className="text-[11px] text-amber-200">Their look has changed since this was drawn. Redraw to update it.</p>}
          </div>
        )}
        <button type="button" id="castDrawBtn" disabled={!name} onClick={onDraw} className="w-full min-h-[44px] rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold">
          {portrait ? 'Redraw (1 image)' : 'Draw portrait (1 image)'}
        </button>
        <p className="text-[11px] text-zinc-500">{name ? `Drawn in your project’s art style: ${styleName}.` : 'Give them a name first.'}</p>
        {note && <p role="alert" className="text-[11px] text-rose-300">{note}</p>}
        {portrait && (
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="block text-xs text-zinc-400">
              Describe changes
              <textarea id="castChange" rows={2} maxLength={300} value={change} onChange={(e) => onChangeText(e.target.value)} placeholder="e.g. remove the pet, make the pet a bit chubbier, change the hair colour to red" className={`${field} resize-none`} />
            </label>
            <button type="button" id="castChangeBtn" disabled={!name || outdated || !change.trim()} onClick={onApply} className="w-full min-h-[44px] rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold">
              Apply changes (1 image)
            </button>
            <p className="text-[11px] text-zinc-500">
              {outdated ? 'Redraw the portrait first, then describe your changes.'
                : locked ? 'Only what you ask for changes. The rest of their likeness is kept.' : 'Only what you ask for changes.'}
            </p>
            {changes.length > 0 && (
              <div className="text-[11px] text-zinc-400">
                <p>Changes made (kept when you redraw):</p>
                <ul id="castChanges" className="list-disc pl-4">
                  {changes.map((text, i) => <li key={i} className="break-words">{text}</li>)}
                </ul>
              </div>
            )}
            {history.length > 0 && <button type="button" id="castUndoBtn" onClick={onUndo} className={plain}>Undo last change (free)</button>}
          </div>
        )}
      </div>

      <button type="button" id="castDoneBtn" onClick={onBack} className={plain}>Done</button>
      {character && <button type="button" id="castDeleteBtn" onClick={onDelete} className={danger}>Delete character</button>}
    </div>
  );
}
