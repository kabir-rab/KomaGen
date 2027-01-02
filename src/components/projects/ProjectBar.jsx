import { useEffect, useState, useSyncExternalStore } from 'react';
import { openRecord, projectName, projectsRevision, saveActive, subscribeProjects } from '../../features/projects.js';
import { switchTab, TAB_EVENT } from '../../features/ui.js';

const SCREENS = [['hero', 'Hero'], ['cast', 'Cast'], ['create', 'Story']];

/** Above the hero, cast and story screens: which project this is, and the way back to it. */
export default function ProjectBar() {
  const [tab, setTab] = useState('projects');
  useSyncExternalStore(subscribeProjects, projectsRevision);
  useEffect(() => {
    const follow = (event) => setTab(event.detail);
    window.addEventListener(TAB_EVENT, follow);
    return () => window.removeEventListener(TAB_EVENT, follow);
  }, []);
  if (!SCREENS.some(([id]) => id === tab)) return null;

  const record = openRecord();
  // Saved first, so that a project only just started is there to go back to.
  const back = async () => { await saveActive(); switchTab('projects'); };

  return (
    <div id="projectBar" className="mb-3 space-y-2">
      <div className="flex items-center gap-2">
        <button type="button" onClick={back} aria-label="Back to project" className="w-9 h-9 shrink-0 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-lg leading-none text-zinc-200">‹</button>
        <span className="min-w-0 truncate text-sm font-semibold text-white">{record ? projectName(record) : 'New project'}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 bg-[#141418] p-1 rounded-xl border border-white/10 text-xs">
        {SCREENS.map(([id, label]) => (
          <button key={id} type="button" data-screen={id} aria-current={tab === id ? 'page' : undefined} onClick={() => switchTab(id)} className={`py-2 rounded-lg font-medium ${tab === id ? 'bg-[#7C5CFC] text-white' : 'text-zinc-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
