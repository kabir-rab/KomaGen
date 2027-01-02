import { useEffect } from 'react';
import { refreshIcons } from '../../features/gates.js';
import LookControls from '../shared/LookControls.jsx';
import BackToStory from '../shared/BackToStory.jsx';
import { ROLES } from './CharacterList.jsx';
import StepBar, { BackStep } from '../shared/StepBar.jsx';

// One supporting character, in the same steps as the hero: name, creation mode, picture or text, changes.

const field = 'w-full mt-1 min-h-[44px] bg-black/40 border border-white/15 rounded-2xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#7C5CFC]';
const primary = 'pill-btn w-full py-3.5 bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-[#7C5CFC]/25 flex items-center justify-center gap-2';
const secondary = 'pill-btn w-full py-2.5 min-h-[44px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold';
const choice = (on) => `min-h-[44px] rounded-lg font-medium transition ${on ? 'bg-[#7C5CFC] text-white' : 'text-zinc-400 hover:text-white'}`;
const modeButton = (on) => `pill-btn w-full py-3.5 px-5 text-white text-sm font-semibold flex items-center justify-center gap-2 ${on ? 'bg-[#7C5CFC] hover:bg-[#6B48F5] shadow-lg shadow-[#7C5CFC]/20' : 'bg-white/10 hover:bg-white/15 border border-white/15'}`;

// The app's icon library swaps the <i> for a drawing, so React must not manage it.
const Icon = ({ name, size = 'w-4 h-4' }) => (
  <span aria-hidden="true" className="flex" dangerouslySetInnerHTML={{ __html: `<i data-lucide="${name}" class="${size}"></i>` }} />
);

const Heading = ({ title, children }) => (
  <div className="text-center space-y-1">
    <h2 className="text-lg font-bold text-white">{title}</h2>
    <p className="text-xs text-zinc-400">{children}</p>
  </div>
);

export default function CharacterEditor({ editing, character, styleName, heroName, others, onType, onStep, onKind, onMode, onChoosePicture, onDropPicture, onRemovePhoto, onLikeness, onDraw, onPick, onChangeText, onApply, onUndo, onView, onDelete, onBack, fromStory }) {
  const { form, kind, picks, note, created, change = '' } = editing;
  const { photo = null, portrait = null, keepLikeness = true, outdated = false, locked = false, changes = [], history = [] } = character || {};
  const name = form.name.trim();
  const same = (other) => name && other.trim().toLowerCase() === name.toLowerCase();
  const clash = same(heroName) ? 'That is your hero’s name. Choose another.'
    : others.some((c) => same(c.name) && (c.inCast || !created)) ? 'Another character has this name.' : '';
  const keep = keepLikeness !== false;
  const pet = kind === 'pet';
  const mode = photo ? 'upload' : editing.mode || 'text';
  const upload = mode === 'upload';
  const reachable = (n) => n === 1 || (Boolean(name) && (n < 4 || Boolean(portrait)));
  const step = reachable(editing.step) ? editing.step : name ? 3 : 1;
  const labels = ['Choose a Name', 'Creation Mode', upload ? 'Upload Image' : 'Describe Character', 'Customize & Iterate'];
  const picked = Object.values(picks).some(Boolean) || Boolean(change.trim());
  const showPhoto = upload && photo && step >= 3;
  const stageMode = showPhoto ? (portrait ? 'mode-focused' : 'mode-dual') : '';

  const steps = [
    { open: true, done: Boolean(name) },
    { open: reachable(2), done: Boolean(name && (portrait || photo || editing.mode || form.description.trim())) },
    { open: reachable(3), done: reachable(4) },
    { open: reachable(4), done: reachable(4) },
  ];

  useEffect(refreshIcons);

  const drawButton = (label) => (
    <button type="button" id="castDrawBtn" disabled={!name || (upload && !photo)} onClick={onDraw} className={primary}>
      <Icon name="sparkles" />
      <span>{label}</span>
    </button>
  );
  const alert = note && <p role="alert" className="text-[11px] text-rose-300 text-center">{note}</p>;
  const generateLabel = portrait ? 'Generate again (1 image)' : 'Generate (1 image)';
  const kept = portrait && (
    <div id="castKeptWrap" className="space-y-2">
      <p className="text-xs font-semibold text-emerald-300 text-center">Portrait kept</p>
      <button type="button" id="castKeepBtn" disabled={!name} onClick={() => onStep(4)} className={secondary}>Keep this one → Customise</button>
      <p className="text-[11px] text-zinc-500 text-center">Nothing changes until you tap Generate. Undo brings the old portrait back.</p>
    </div>
  );
  const styleNote = <p className="text-[11px] text-zinc-500 text-center">Drawn in your project’s art style: {styleName}.</p>;

  return (
    <div id="castEditor" className="space-y-3">
      {fromStory
        ? <BackToStory id="castStoryBackBtn" onClick={onBack} />
        : <button type="button" id="castBackBtn" onClick={onBack} className="min-h-[44px] pr-4 text-xs text-zinc-300">← All characters</button>}

      <div className="hero-card w-full max-w-md mx-auto p-6 space-y-5">
        <StepBar idPrefix="castDot" current={step} steps={steps} onStep={onStep} />
        <span id="castFlowSubtitle" className="sr-only">Step {step} of 4 · {labels[step - 1]}</span>

        <div className="flex flex-col items-center gap-2.5 pt-1">
          <div className={`avatar-stage ${stageMode}`}>
            {showPhoto && (
              <button type="button" id="castPhoto" onClick={() => onView(photo, `${name || 'Character'}: uploaded picture`)} aria-label="View the uploaded picture" className="avatar-box avatar-box-orig">
                <img src={photo} alt="Uploaded picture" className="w-full h-full object-cover" />
              </button>
            )}
            <div className="avatar-box avatar-box-main">
              {portrait ? (
                <button type="button" id="castPortrait" onClick={() => onView(portrait, `${name || 'Character'}: portrait`)} aria-label="View the portrait" className="w-full h-full">
                  <img src={portrait} alt="Portrait" className="w-full h-full object-contain" />
                </button>
              ) : (
                <div className="flex flex-col items-center text-center px-3 gap-1.5 text-zinc-500">
                  <Icon name="sparkles" size="w-8 h-8 opacity-75 text-[#c4b5fd]" />
                  <span className="text-[11px] font-medium">Avatar Preview</span>
                </div>
              )}
            </div>
          </div>
          {step > 1 && <div className="text-lg font-bold text-white tracking-tight break-all text-center">{name}</div>}
          {outdated && step >= 3 && <p id="castOutdated" role="status" className="text-[11px] text-amber-200 text-center">Their look has changed since this was drawn. Redraw to update it.</p>}
        </div>

        {step === 1 && (
          <div id="cast-step-1" className="hero-step-panel space-y-4">
            <Heading title="Name Your Character">A villain, a friend or a pet.</Heading>
            <label className="block text-xs text-zinc-400">
              Name
              <input id="castName" type="text" maxLength={40} value={form.name} onChange={(e) => onType('name', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name) onStep(2); }} placeholder="Enter character name..." className={field} />
            </label>
            {clash && <p role="status" className="text-[11px] text-amber-200">{clash}</p>}
            <label className="block text-xs text-zinc-400">
              Role
              <select id="castRole" value={form.role} onChange={(e) => onType('role', e.target.value)} className={field}>
                {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/40 text-xs">
              <button type="button" id="castKindPerson" aria-pressed={!pet} onClick={() => onKind('person')} className={choice(!pet)}>Person</button>
              <button type="button" id="castKindPet" aria-pressed={pet} onClick={() => onKind('pet')} className={choice(pet)}>Pet</button>
            </div>
            <button type="button" id="castNextBtn" disabled={!name} onClick={() => onStep(2)} className={primary}>Next</button>
            {!name && <p className="text-[11px] text-zinc-500 text-center">Give them a name first.</p>}
          </div>
        )}

        {step === 2 && (
          <div id="cast-step-2" className="hero-step-panel space-y-3">
            <Heading title="Choose Creation Mode">How would you like to bring them to life?</Heading>
            <div className="space-y-2.5 pt-1">
              <button type="button" id="castModeText" aria-pressed={!upload} onClick={() => onMode('text')} className={modeButton(!upload)}>
                <Icon name="pen-tool" />
                <span>Text to Character</span>
              </button>
              <button type="button" id="castModePicture" aria-pressed={upload} onClick={() => onMode('upload')} className={modeButton(upload)}>
                <Icon name="image-plus" />
                <span>Upload Image</span>
              </button>
            </div>
            <BackStep step={2} onClick={() => onStep(1)} />
          </div>
        )}

        {step === 3 && (
          <div id="cast-step-3" className="hero-step-panel space-y-3">
            {upload ? (
              <>
                <Heading title="Upload Reference Photo">People who have agreed, or pets. Never upload pictures of children.</Heading>
                <button type="button" id="castChooseBtn" onClick={onChoosePicture}
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-[#7C5CFC]'); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('border-[#7C5CFC]')}
                  onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('border-[#7C5CFC]'); const file = e.dataTransfer?.files?.[0]; if (file) onDropPicture(file); }}
                  className="w-full py-6 px-4 rounded-2xl border-2 border-dashed border-white/20 bg-black/30 hover:bg-black/40 text-center transition flex flex-col items-center gap-1">
                  <Icon name="upload-cloud" size="w-7 h-7 text-[#c4b5fd]" />
                  <span className="text-xs font-semibold text-white">{photo ? 'Choose another picture' : 'Tap or Drop Image Here'}</span>
                  <span className="text-[10px] text-zinc-500">PNG, JPG, or WebP</span>
                </button>
                <button type="button" role="switch" id="castLikeness" aria-checked={keep} onClick={() => onLikeness(!keep)} className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-left">
                  <span>
                    <span className="block text-xs font-semibold text-white">Keep realistic features</span>
                    <span className="block text-[11px] text-zinc-400">{pet ? 'Preserves face, body shape, coat and markings from your picture.' : 'Preserves face, body shape, beard and hairstyle from your picture.'}</span>
                  </span>
                  <span aria-hidden="true" className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${keep ? 'bg-[#7C5CFC]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${keep ? 'translate-x-5' : ''}`} />
                  </span>
                </button>
                <div className="flex gap-2">
                  {photo && (
                    <button type="button" id="castRemovePhoto" onClick={onRemovePhoto} title="Remove photo" aria-label="Remove photo" className="pill-btn px-4 py-3 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 flex items-center justify-center">
                      <Icon name="trash-2" />
                    </button>
                  )}
                  {drawButton(generateLabel)}
                </div>
              </>
            ) : (
              <>
                <Heading title="Describe Your Character">{pet ? 'Paint the breed, coat, colours and markings.' : 'Paint the vibe, hair, outfit, and gear.'}</Heading>
                <textarea id="castDesc" rows={3} aria-label="How they look" value={form.description} onChange={(e) => onType('description', e.target.value)} placeholder={pet ? 'e.g. Small scruffy brown terrier, one floppy ear, red collar' : 'e.g. Silver bob-cut hair, glowing blue visor, dark techwear jacket'} className={`${field} resize-none`} />
                {drawButton(generateLabel)}
              </>
            )}
            {kept}
            {styleNote}
            {alert}
            <BackStep id="castChangeModeBtn" step={3} onClick={() => onStep(2)} />
          </div>
        )}

        {step === 4 && (
          <div id="cast-step-4" className="hero-step-panel space-y-3.5">
            <LookControls ids={{ hairStyle: 'castHairStyle', outfit: 'castOutfit', hairSwatches: 'castHairSwatches', skinSwatches: 'castSkinSwatches' }} onPick={onPick} selected={picks} pet={pet} />
            <input id="castChange" type="text" maxLength={300} aria-label="Describe changes" value={change} onChange={(e) => onChangeText(e.target.value)} placeholder="Pick presets above and/or type custom tweaks (all sent together)" className={field} />
            <div className="space-y-2 pt-1">
              <button type="button" id="castChangeBtn" disabled={!name || outdated || !picked} onClick={onApply} className={primary}>
                Apply Changes / Regenerate
              </button>
              <p className="text-[11px] text-zinc-500 text-center">
                {outdated ? 'Redraw the portrait first, then make your changes.'
                  : locked ? '1 image. Only what you ask for changes. The rest of their likeness is kept.' : '1 image. Only what you ask for changes.'}
              </p>
              {alert}
              {history.length > 0 && <button type="button" id="castUndoBtn" onClick={onUndo} className={secondary}>Undo last change (free)</button>}
              {changes.length > 0 && (
                <div className="text-[11px] text-zinc-400">
                  <p>Changes made (kept when you redraw):</p>
                  <ul id="castChanges" className="list-disc pl-4">
                    {changes.map((text, i) => <li key={i} className="break-words">{text}</li>)}
                  </ul>
                </div>
              )}
              <button type="button" id="castDrawBtn" disabled={!name} onClick={onDraw} className={secondary}>
                {upload && photo ? 'Redraw from picture (1 image)' : 'Redraw from description (1 image)'}
              </button>
              {styleNote}
              <button type="button" id="castDoneBtn" onClick={onBack} className={secondary}>Done</button>
              <BackStep step={4} onClick={() => onStep(3)} />
            </div>
          </div>
        )}

        {character && (
          <button type="button" id="castDeleteBtn" onClick={onDelete} className="pill-btn w-full py-2 min-h-[44px] text-xs text-rose-300 hover:text-rose-200">Delete character</button>
        )}
      </div>
    </div>
  );
}
