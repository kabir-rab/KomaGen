import React, { useState, useEffect } from 'react';
import { Settings, Terminal, User, PlusCircle, Library, BookOpen, Sparkles } from 'lucide-react';
import { db } from './services/db';
import { addLog } from './services/logger';
import { ART_STYLES } from './constants/styles';
import { GENRES } from './constants/genres';
import { generateComicScript, generateComicPage } from './services/geminiClient';

import RateLimitBanner from './components/layout/RateLimitBanner';
import ErrorConsole from './components/modals/ErrorConsole';
import SettingsModal from './components/modals/SettingsModal';
import CharacterStudio from './components/studio/CharacterStudio';
import StoryComposer from './components/studio/StoryComposer';
import StoryLibrary from './components/library/StoryLibrary';
import ComicReader from './components/reader/ComicReader';

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('komagen_api_key') || '');
  const [googleClientId, setGoogleClientId] = useState(() => localStorage.getItem('komagen_google_client_id') || '');

  const [hero, setHero] = useState(null);
  const [stories, setStories] = useState([]);
  const [activeStory, setActiveStory] = useState(null);
  const [activePages, setActivePages] = useState([]);

  // Composer State
  const [storyPrompt, setStoryPrompt] = useState('');
  const [styleId, setStyleId] = useState('shonen');
  const [genreId, setGenreId] = useState('action');
  const [pageCount, setPageCount] = useState(2);
  const [isRTL, setIsRTL] = useState(true);

  // UI & Modals
  const [view, setView] = useState('reader'); // 'reader' | 'hero'
  const [mobileTab, setMobileTab] = useState('create'); // 'hero' | 'create' | 'library' | 'read'
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [rateLimitInfo, setRateLimitInfo] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      const savedHero = await db.hero.get('main-hero');
      if (savedHero) setHero(savedHero);
      const savedStories = await db.stories.orderBy('createdAt').reverse().toArray();
      setStories(savedStories);
      if (savedStories.length > 0) {
        selectStory(savedStories[0]);
      }
    };
    loadData();
  }, []);

  const handleSaveHero = async (heroObj) => {
    await db.hero.put(heroObj);
    setHero(heroObj);
    addLog('info', 'HeroStudio', `Saved hero "${heroObj.name}" locally.`);
  };

  const selectStory = async (story) => {
    setActiveStory(story);
    setIsRTL(Boolean(story.isRTL));
    const pgs = await db.pages.where('storyId').equals(story.id).sortBy('pageNumber');
    setActivePages(pgs);
    setView('reader');
    setMobileTab('read');
  };

  const handleDeleteStory = async (storyId) => {
    await db.pages.where('storyId').equals(storyId).delete();
    await db.stories.delete(storyId);
    const updated = stories.filter((s) => s.id !== storyId);
    setStories(updated);
    if (activeStory?.id === storyId) {
      setActiveStory(null);
      setActivePages([]);
    }
    addLog('info', 'Library', `Deleted story #${storyId}`);
  };

  const handleGenerateComic = async () => {
    if (!apiKey) {
      setSettingsOpen(true);
      addLog('warn', 'App', 'API key required before generating a comic.');
      return;
    }

    const style = ART_STYLES.find((s) => s.id === styleId) || ART_STYLES[0];
    const genre = GENRES.find((g) => g.id === genreId) || GENRES[0];

    setGenerating(true);
    setRateLimitInfo(null);
    try {
      setProgressText('Writing script...');
      const script = await generateComicScript({
        apiKey,
        storyPrompt,
        heroName: hero?.name || 'Hero',
        heroDescription: hero?.description || 'Anime protagonist',
        stylePrompt: style.prompt,
        genreDirective: genre.directive,
        pageCount,
        isRTL
      });

      const storyRecord = {
        title: script.title || 'Untitled Manga',
        prompt: storyPrompt,
        genreId,
        styleId,
        pageCount,
        isRTL,
        script,
        createdAt: Date.now()
      };
      const storyId = await db.stories.add(storyRecord);
      const savedStory = { ...storyRecord, id: storyId };

      const renderedPages = [];
      let prevImg = null;
      for (const pageData of script.pages || []) {
        setProgressText(`Drawing page ${pageData.page_number}/${script.pages.length}...`);
        const imgData = await generateComicPage({
          apiKey,
          script,
          pageData,
          heroImageBase64: hero?.image || null,
          previousPageBase64: prevImg,
          stylePrompt: style.prompt,
          genreDirective: genre.directive,
          isRTL
        });
        prevImg = imgData;
        const pageRec = { storyId, pageNumber: pageData.page_number, imageData: imgData };
        const pId = await db.pages.add(pageRec);
        renderedPages.push({ ...pageRec, id: pId });
      }

      setStories((prev) => [savedStory, ...prev]);
      setActiveStory(savedStory);
      setActivePages(renderedPages);
      setView('reader');
      setMobileTab('read');
      setStoryPrompt('');
    } catch (err) {
      if (err.name === 'RateLimitError') {
        setRateLimitInfo(err);
      } else {
        setConsoleOpen(true);
      }
    } finally {
      setGenerating(false);
      setProgressText('');
    }
  };

  const handleRegeneratePage = async (pageRecord) => {
    if (!activeStory?.script) return;
    const pageData = activeStory.script.pages.find((p) => p.page_number === pageRecord.pageNumber);
    if (!pageData) return;

    const style = ART_STYLES.find((s) => s.id === activeStory.styleId) || ART_STYLES[0];
    const genre = GENRES.find((g) => g.id === activeStory.genreId) || GENRES[0];

    setGenerating(true);
    setProgressText(`Regenerating page ${pageData.page_number}...`);
    try {
      const imgData = await generateComicPage({
        apiKey,
        script: activeStory.script,
        pageData,
        heroImageBase64: hero?.image || null,
        previousPageBase64: null,
        stylePrompt: style.prompt,
        genreDirective: genre.directive,
        isRTL
      });
      await db.pages.update(pageRecord.id, { imageData: imgData });
      setActivePages((prev) => prev.map((p) => (p.id === pageRecord.id ? { ...p, imageData: imgData } : p)));
    } catch (err) {
      if (err.name === 'RateLimitError') setRateLimitInfo(err);
      else setConsoleOpen(true);
    } finally {
      setGenerating(false);
      setProgressText('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0C] text-[#F4F4F6]">
      <RateLimitBanner rateLimitInfo={rateLimitInfo} onDismiss={() => setRateLimitInfo(null)} />

      {/* Top Header */}
      <header className="h-14 border-b border-white/10 bg-[#0A0A0C]/80 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#7C5CFC]/20 border border-[#7C5CFC]/40 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#7C5CFC]" />
          </div>
          <span className="font-bold tracking-tight text-sm sm:text-base">
            KomaGen <span className="text-[10px] font-mono text-zinc-500 ml-1">v1.2</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setConsoleOpen((o) => !o)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition ${
              consoleOpen ? 'bg-[#7C5CFC]/20 border-[#7C5CFC] text-white' : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Console</span>
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 transition"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{apiKey ? 'API Ready' : 'Set API Key'}</span>
          </button>
        </div>
      </header>

      {/* DESKTOP 3-COLUMN STUDIO */}
      <div className="hidden lg:flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-64 border-r border-white/10 p-4 flex flex-col gap-5 overflow-y-auto">
          <button
            onClick={() => setView('hero')}
            className={`p-3 rounded-2xl border flex items-center gap-3 text-left transition ${
              view === 'hero' ? 'bg-[#7C5CFC]/15 border-[#7C5CFC]' : 'bg-[#141418] border-white/10 hover:border-white/20'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-black/50 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
              {hero?.image ? (
                <img src={hero.image} alt="Hero" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-zinc-500" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{hero?.name || 'Create Hero'}</div>
              <div className="text-[10px] text-zinc-400">Main Character Studio</div>
            </div>
          </button>

          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-medium px-1">
              <span>Saved Stories</span>
              <span>{stories.length}</span>
            </div>
            <StoryLibrary
              stories={stories}
              activeStoryId={activeStory?.id}
              onSelectStory={selectStory}
              onDeleteStory={handleDeleteStory}
            />
          </div>
        </aside>

        {/* Center Canvas */}
        <main className="flex-1 p-6 overflow-y-auto">
          {view === 'hero' ? (
            <CharacterStudio
              hero={hero}
              onSaveHero={handleSaveHero}
              apiKey={apiKey}
              styleId={styleId}
              setStyleId={setStyleId}
              onRateLimit={(err) => setRateLimitInfo(err)}
            />
          ) : (
            <ComicReader
              story={activeStory}
              pages={activePages}
              isRTL={isRTL}
              onToggleRTL={() => setIsRTL((v) => !v)}
              onRegeneratePage={handleRegeneratePage}
            />
          )}
        </main>

        {/* Right Composer Inspector */}
        <aside className="w-80 border-l border-white/10 p-4 overflow-y-auto bg-[#0D0D11]">
          <StoryComposer
            storyPrompt={storyPrompt}
            setStoryPrompt={setStoryPrompt}
            genreId={genreId}
            setGenreId={setGenreId}
            styleId={styleId}
            setStyleId={setStyleId}
            pageCount={pageCount}
            setPageCount={setPageCount}
            isRTL={isRTL}
            setIsRTL={setIsRTL}
            generating={generating}
            progressText={progressText}
            onGenerate={handleGenerateComic}
          />
        </aside>
      </div>

      {/* MOBILE INTERFACE */}
      <div className="lg:hidden flex-1 p-4 pb-24 overflow-y-auto">
        {mobileTab === 'hero' && (
          <CharacterStudio
            hero={hero}
            onSaveHero={handleSaveHero}
            apiKey={apiKey}
            styleId={styleId}
            setStyleId={setStyleId}
            onRateLimit={(err) => setRateLimitInfo(err)}
          />
        )}
        {mobileTab === 'create' && (
          <StoryComposer
            storyPrompt={storyPrompt}
            setStoryPrompt={setStoryPrompt}
            genreId={genreId}
            setGenreId={setGenreId}
            styleId={styleId}
            setStyleId={setStyleId}
            pageCount={pageCount}
            setPageCount={setPageCount}
            isRTL={isRTL}
            setIsRTL={setIsRTL}
            generating={generating}
            progressText={progressText}
            onGenerate={handleGenerateComic}
          />
        )}
        {mobileTab === 'library' && (
          <StoryLibrary
            stories={stories}
            activeStoryId={activeStory?.id}
            onSelectStory={selectStory}
            onDeleteStory={handleDeleteStory}
          />
        )}
        {mobileTab === 'read' && (
          <ComicReader
            story={activeStory}
            pages={activePages}
            isRTL={isRTL}
            onToggleRTL={() => setIsRTL((v) => !v)}
            onRegeneratePage={handleRegeneratePage}
          />
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-[#0D0D11]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4 z-40">
        {[
          { id: 'hero', label: 'Hero', icon: User },
          { id: 'create', label: 'Create', icon: PlusCircle },
          { id: 'library', label: 'Library', icon: Library },
          { id: 'read', label: 'Read', icon: BookOpen }
        ].map((item) => {
          const Icon = item.icon;
          const active = mobileTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setMobileTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] ${
                active ? 'text-[#7C5CFC]' : 'text-zinc-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Modals & Error Console */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        setApiKey={setApiKey}
        googleClientId={googleClientId}
        setGoogleClientId={setGoogleClientId}
      />
      <ErrorConsole isOpen={consoleOpen} onClose={() => setConsoleOpen(false)} />
    </div>
  );
}
