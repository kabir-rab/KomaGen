import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowLeftRight, Download, RefreshCw, BookOpen } from 'lucide-react';

export default function ComicReader({ story, pages, isRTL, onToggleRTL, onRegeneratePage }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [story?.id]);

  if (!story || !pages?.length) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 text-zinc-500 space-y-3">
        <BookOpen className="w-12 h-12 opacity-20" />
        <p className="text-sm font-medium text-zinc-300">No comic open</p>
        <p className="text-xs max-w-xs">
          Create your hero character, write a short story in the composer, and generate 1–4 consistent anime pages.
        </p>
      </div>
    );
  }

  const currentPage = pages[index] || pages[0];
  const goNext = () => setIndex((i) => Math.min(pages.length - 1, i + 1));
  const goPrev = () => setIndex((i) => Math.max(0, i - 1));

  // In Japanese RTL mode, left arrow / left tap advances forward
  const handleLeftAction = () => (isRTL ? goNext() : goPrev());
  const handleRightAction = () => (isRTL ? goPrev() : goNext());

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = currentPage.imageData;
    a.download = `${story.title.replace(/\s+/g, '_')}_page_${currentPage.pageNumber}.png`;
    a.click();
  };

  return (
    <div className="h-full flex flex-col items-center justify-between gap-4 relative">
      {/* Page Display */}
      <div className="flex-1 w-full flex items-center justify-center min-h-[420px] relative select-none">
        <button
          onClick={handleLeftAction}
          className="absolute left-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/90 border border-white/10 text-white backdrop-blur-md transition"
          title={isRTL ? 'Next Page (RTL)' : 'Previous Page'}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <img
          src={currentPage.imageData}
          alt={`Page ${currentPage.pageNumber}`}
          className="max-h-[72vh] w-auto rounded-2xl border border-white/10 shadow-2xl object-contain bg-[#141418]"
        />

        <button
          onClick={handleRightAction}
          className="absolute right-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/90 border border-white/10 text-white backdrop-blur-md transition"
          title={isRTL ? 'Previous Page (RTL)' : 'Next Page'}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Floating Pill Toolbar */}
      <div className="flex items-center gap-2 bg-[#141418]/90 backdrop-blur-xl border border-white/10 rounded-full px-4 py-2 shadow-xl text-xs">
        <span className="font-mono text-zinc-300 px-2">
          Page {index + 1} / {pages.length}
        </span>

        <span className="h-4 w-px bg-white/10" />

        <button
          onClick={onToggleRTL}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium transition ${
            isRTL ? 'bg-[#7C5CFC]/25 text-[#d8b4fe]' : 'text-zinc-400 hover:text-white'
          }`}
          title="Flip reading direction"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          {isRTL ? 'RTL (漫画)' : 'LTR'}
        </button>

        <button
          onClick={() => onRegeneratePage(currentPage)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 transition"
          title="Regenerate this page"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Regen
        </button>

        <button
          onClick={handleDownload}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 transition"
          title="Download PNG"
        >
          <Download className="w-3.5 h-3.5" /> PNG
        </button>
      </div>
    </div>
  );
}
