import HeroTab from '../hero/HeroTab.jsx';
import CreateTab from '../create/CreateTab.jsx';
import LibraryTab from '../library/LibraryTab.jsx';
import ReadTab from '../reader/ReadTab.jsx';
import ProjectsTab from '../projects/ProjectsTab.jsx';
import ProjectBar from '../projects/ProjectBar.jsx';
import CastTab from '../cast/CastTab.jsx';

export default function MainContent() {
  return (
    <main className="flex-1 p-4 pb-24 max-w-2xl w-full mx-auto">
      <ProjectBar />
      <ProjectsTab />
      <HeroTab />
      <CastTab />
      <CreateTab />
      <LibraryTab />
      <ReadTab />
    </main>
  );
}
