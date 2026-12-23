import HeroTab from '../hero/HeroTab.jsx';
import CreateTab from '../create/CreateTab.jsx';
import LibraryTab from '../library/LibraryTab.jsx';
import ReadTab from '../reader/ReadTab.jsx';

export default function MainContent() {
  return (
    <main className="flex-1 p-4 pb-24 max-w-2xl w-full mx-auto">
      <HeroTab />
      <CreateTab />
      <LibraryTab />
      <ReadTab />
    </main>
  );
}
