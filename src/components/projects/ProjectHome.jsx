import { useState } from 'react';
import { openRecord, projectName } from '../../features/projects.js';
import { state } from '../../features/state.js';
import { switchTab } from '../../features/ui.js';
import { openLightbox } from '../../features/lightbox.js';
import { openStory } from '../../features/library.js';
import PhotoViewer from './PhotoViewer.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function heroStatus(hero, name) {
  if (hero?.image) return `${name} is drawn`;
  if (hero?.originalImage) return `${name}: photo added, not drawn yet`;
  return name ? `${name}: not drawn yet` : 'Not started';
}

function storyStatus(draft) {
  if (draft?.pages?.length) return `${draft.title || 'Untitled'} · ${plural(draft.pages.length, 'page')} of scenes`;
  if (draft) return `${draft.title || 'Untitled'} · storyline drafted`;
  return document.getElementById('storyPrompt')?.value.trim() ? 'Plot written, not drafted yet' : 'Not started';
}

const Section = ({ id, step, title, status, action, onAction, children }) => (
  <section data-section={id} className="rounded-2xl bg-[#141418] border border-white/10 p-3 space-y-2">
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="w-6 h-6 shrink-0 rounded-full bg-[#7C5CFC]/20 text-[#c4b5fd] text-[11px] font-bold flex items-center justify-center">{step}</span>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-[11px] text-zinc-400 break-words">{status}</p>
      </div>
      {action && (
        <button type="button" onClick={onAction} aria-label={`${action} ${title.toLowerCase()}`} className="shrink-0 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white">{action}</button>
      )}
    </div>
    {children}
  </section>
);

const Picture = ({ src, label, onClick }) => (
  <button type="button" onClick={onClick} aria-label={`Open ${label}`} className="w-16 text-center">
    <img src={src} alt="" className="w-16 h-16 rounded-xl object-cover bg-black/40 border border-white/10 cursor-zoom-in" />
    <span className="block truncate text-[10px] text-zinc-400">{label}</span>
  </button>
);

export default function ProjectHome({ onBack, onRename }) {
  const [viewing, setViewing] = useState(false);
  const record = openRecord();
  const { hero, cast, draftScript: draft } = state;
  const heroName = hero?.name || document.getElementById('heroName')?.value.trim() || '';
  const versions = state.comics
    .map((c) => ({ version: c.version, index: state.stories.findIndex((s) => s.id === c.storyId) }))
    .filter((c) => c.index >= 0)
    .reverse();
  const pictures = cast.filter((c) => c.portrait || c.photo);

  return (
    <>
      <button type="button" id="closeProjectBtn" onClick={onBack} className="text-xs text-[#c4b5fd] hover:text-white py-1">‹ Projects</button>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 truncate text-lg font-semibold text-white">{projectName(record)}</h2>
        <button type="button" onClick={onRename} aria-label="Rename project" className="shrink-0 text-xs text-zinc-400 hover:text-white underline">Rename</button>
      </div>

      <Section id="hero" step={1} title="Hero" status={heroStatus(hero, heroName)} action="Edit" onAction={() => switchTab('hero')}>
        {(hero?.image || hero?.originalImage) && (
          <div className="flex gap-2 pl-9">
            {hero.image && <Picture src={hero.image} label="Hero" onClick={() => openLightbox(hero.image, heroName || 'Hero')} />}
            {hero.originalImage && <Picture src={hero.originalImage} label="Your photo" onClick={() => setViewing(true)} />}
          </div>
        )}
      </Section>

      <Section id="cast" step={2} title="Supporting cast" status={cast.length ? cast.map((c) => c.name || 'Unnamed').join(', ') : 'No one yet'} action="Edit" onAction={() => switchTab('cast')}>
        {pictures.length > 0 && (
          <div className="flex flex-wrap gap-2 pl-9">
            {pictures.map((c) => (
              <Picture key={c.id} src={c.portrait || c.photo} label={c.name || 'Unnamed'} onClick={() => openLightbox(c.portrait || c.photo, c.name || 'Character')} />
            ))}
          </div>
        )}
      </Section>

      <Section id="story" step={3} title="Story" status={storyStatus(draft)} action="Edit" onAction={() => switchTab('create')} />

      <Section id="comic" step={4} title="Comic" status={versions.length ? plural(versions.length, 'version') : 'Not made yet'} action={versions.length ? null : 'Edit'} onAction={() => switchTab('create')}>
        {versions.length > 0 && (
          <ul className="space-y-1.5 pl-9">
            {versions.map(({ version, index }) => (
              <li key={state.stories[index].id} className="flex items-center gap-2">
                <span className="flex-1 min-w-0 truncate text-xs text-zinc-200">Version {version} · {state.stories[index].title}</span>
                <button type="button" onClick={() => openStory(index)} aria-label={`Read version ${version}`} className="shrink-0 px-4 py-2 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-xs font-semibold text-white">Read</button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {viewing && hero?.originalImage && <PhotoViewer src={hero.originalImage} name={heroName} onClose={() => setViewing(false)} />}
    </>
  );
}
