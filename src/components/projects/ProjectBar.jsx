import { useEffect, useState, useSyncExternalStore } from 'react';
import { openRecord, projectName, projectsRevision, renameProject, saveActive, subscribeProjects } from '../../features/projects.js';
import { switchTab, TAB_EVENT } from '../../features/ui.js';
import { state } from '../../features/state.js';
import ProjectTitle from './ProjectTitle.jsx';
import RenameDialog from './RenameDialog.jsx';

const SCREENS = [['hero', 'Hero'], ['cast', 'Cast'], ['create', 'Story']];

/** Above the hero, cast and story screens: which project this is, and the way back to it. */
export default function ProjectBar() {
  const [tab, setTab] = useState('projects');
  const [renaming, setRenaming] = useState(null);
  useSyncExternalStore(subscribeProjects, projectsRevision);
  useEffect(() => {
    const follow = (event) => { setTab(event.detail); setRenaming(null); };
    window.addEventListener(TAB_EVENT, follow);
    return () => window.removeEventListener(TAB_EVENT, follow);
  }, []);
  if (!SCREENS.some(([id]) => id === tab)) return null;

  const record = openRecord();
  // Saved first, so that a project only just started is there to go back to.
  const back = async () => { await saveActive(); switchTab('projects'); };
  const name = record ? projectName(record) : 'New project';
  const rename = async (next) => {
    const { id } = renaming;
    setRenaming(null);
    await renameProject(id, next);
  };

  // The dialog sits outside the bar, whose spacing would push it down.
  return (
    <>
    <div id="projectBar" className="mb-3 space-y-2">
      <div className="flex items-center gap-2">
        <button type="button" onClick={back} aria-label="Back to project" className="w-9 h-9 shrink-0 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-lg leading-none text-zinc-200">‹</button>
        <ProjectTitle name={name} size="text-sm" onEdit={() => setRenaming({ id: state.projectId, name })} />
      </div>
      <div className="grid grid-cols-3 gap-1.5 bg-[#141418] p-1 rounded-xl border border-white/10 text-xs">
        {SCREENS.map(([id, label]) => (
          <button key={id} type="button" data-screen={id} aria-current={tab === id ? 'page' : undefined} onClick={() => switchTab(id)} className={`py-2 rounded-lg font-medium ${tab === id ? 'bg-[#7C5CFC] text-white' : 'text-zinc-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
    {renaming && <RenameDialog name={renaming.name} onSave={rename} onCancel={() => setRenaming(null)} />}
    </>
  );
}
