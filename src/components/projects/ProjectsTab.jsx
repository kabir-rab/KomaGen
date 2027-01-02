import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  closeProject, deleteProject, duplicateProject, listProjects, newProject, openProject, openRecord,
  projectName, projectsRevision, renameProject, saveActive, subscribeProjects,
} from '../../features/projects.js';
import { state } from '../../features/state.js';
import { switchTab, TAB_EVENT } from '../../features/ui.js';
import ProjectHome from './ProjectHome.jsx';
import RenameDialog from './RenameDialog.jsx';
import { confirmAction } from '../../features/settings.js';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const size = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const status = (p) => {
  if (p.comics) return count(p.comics, 'comic version');
  if (p.pages) return 'Scenes ready, no comic yet';
  return p.hasHero ? 'Hero ready' : 'Just started';
};

async function remove(project) {
  const ok = await confirmAction(
    'Delete project',
    `Delete "${project.name}"? Its hero, photos, cast and story are removed from this device. Comics you made stay in the Library.`,
    'Delete',
  );
  if (ok) await deleteProject(project.id);
}

function Card({ project, menuOpen, setMenu, onRename }) {
  const choose = (action) => () => { setMenu(null); action(); };
  const item = 'block w-full px-4 py-2.5 text-left text-xs hover:bg-white/10';
  return (
    <li data-project={project.id} className="relative flex items-center rounded-2xl bg-[#141418] border border-white/10">
      <button type="button" onClick={() => openProject(project.id)} className="flex-1 min-w-0 flex items-center gap-3 p-3 text-left">
        {project.thumb
          ? <img src={project.thumb} alt="" className="w-14 h-14 shrink-0 rounded-xl object-cover bg-black/40" />
          : <span aria-hidden="true" className="w-14 h-14 shrink-0 rounded-xl bg-[#7C5CFC]/15 text-[#c4b5fd] flex items-center justify-center text-lg font-bold">{(project.heroName || project.name)[0].toUpperCase()}</span>}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-white">{project.name}</span>
          <span className="block truncate text-[11px] text-zinc-400">
            Hero: {project.heroName || 'not named yet'}{project.pages > 0 && ` · ${count(project.pages, 'page')}`}
          </span>
          <span className="block truncate text-[11px] text-[#c4b5fd]">{status(project)}</span>
        </span>
      </button>
      <button type="button" aria-label={`Options for ${project.name}`} aria-expanded={menuOpen} onClick={() => setMenu(menuOpen ? null : project.id)} className="w-11 self-stretch shrink-0 text-lg text-zinc-400 hover:text-white">⋯</button>
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div className="absolute right-2 top-12 z-50 w-36 overflow-hidden rounded-xl bg-[#1d1d24] border border-white/15 shadow-xl">
            <button type="button" className={item} onClick={choose(() => onRename(project))}>Rename</button>
            <button type="button" className={item} onClick={choose(() => duplicateProject(project.id))}>Duplicate</button>
            <button type="button" className={`${item} text-rose-300`} onClick={choose(() => remove(project))}>Delete</button>
          </div>
        </>
      )}
    </li>
  );
}

export default function ProjectsTab() {
  const revision = useSyncExternalStore(subscribeProjects, projectsRevision);
  const [visits, setVisits] = useState(0);
  const [projects, setProjects] = useState(null);
  const [menu, setMenu] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const open = state.projectId;

  useEffect(() => {
    const onTab = (event) => {
      setMenu(null);
      setRenaming(null);
      if (event.detail !== 'projects') return;
      setVisits((n) => n + 1);
      saveActive(); // so that what was just typed shows
    };
    window.addEventListener(TAB_EVENT, onTab);
    return () => window.removeEventListener(TAB_EVENT, onTab);
  }, []);

  useEffect(() => {
    if (!state.ready || open) return undefined;
    let stale = false;
    listProjects().then((list) => { if (!stale) setProjects(list); }).catch(() => { if (!stale) setProjects([]); });
    return () => { stale = true; };
  }, [revision, visits, open]);

  const rename = async (name) => {
    const { id } = renaming;
    setRenaming(null);
    await renameProject(id, name);
  };

  // switchTab adds and removes "hidden" on this element, so its class must never change here.
  return (
    <section id="tab-projects">
      <div className="space-y-4">
        {open ? (
          <ProjectHome
            onBack={closeProject}
            onRename={() => setRenaming({ id: open, name: projectName(openRecord()) })}
          />
        ) : (
          <>
            <h2 className="text-lg font-semibold text-white">Your projects</h2>
            <button type="button" id="newProjectBtn" disabled={!state.ready} onClick={() => newProject()} className="w-full py-3.5 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] text-white font-semibold text-sm shadow-lg shadow-[#7C5CFC]/20 disabled:opacity-50">
              + New project
            </button>
            {projects?.length === 0 && (
              <p className="text-center py-8 px-4 text-xs text-zinc-500 border border-dashed border-white/10 rounded-xl">
                No projects yet. A project keeps a hero, a cast, a story and its comics together.
              </p>
            )}
            {projects?.length > 0 && (
              <>
                <ul className="space-y-2">
                  {projects.map((p) => (
                    <Card key={p.id} project={p} menuOpen={menu === p.id} setMenu={setMenu} onRename={setRenaming} />
                  ))}
                </ul>
                <p className="text-center text-[11px] text-zinc-500">
                  {size(projects.reduce((n, p) => n + p.bytes, 0))} · Saved on this device only
                </p>
              </>
            )}
          </>
        )}
      </div>
      {renaming && <RenameDialog name={renaming.name} onSave={rename} onCancel={() => setRenaming(null)} />}
    </section>
  );
}
