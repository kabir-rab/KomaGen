import React from 'react';
import { Sparkles, BookOpen } from 'lucide-react';
import { GENRES } from '../../constants/genres';
import { ART_STYLES } from '../../constants/styles';

export default function StoryComposer({
  storyPrompt,
  setStoryPrompt,
  genreId,
  setGenreId,
  styleId,
  setStyleId,
  pageCount,
  setPageCount,
  isRTL,
  setIsRTL,
  generating,
  progressText,
  onGenerate
}) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-white">Story Composer</h3>
        <p className="text-[11px] text-zinc-400">Describe the plot and supporting characters.</p>
      </div>

      {/* Story Input */}
      <textarea
        rows={5}
        placeholder="e.g. Kira races across rain-slicked neon rooftops chasing a rogue spherical drone. She corners it in an alley and discovers it is protecting a glowing seed..."
        value={storyPrompt}
        onChange={(e) => setStoryPrompt(e.target.value)}
        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#7C5CFC] resize-none"
      />

      {/* Genre Chips */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400">Genre & Pacing</label>
        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((g) => (
            <button
              key={g.id}
              onClick={() => setGenreId(g.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                genreId === g.id ? g.color : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Style Dropdown */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-zinc-400">Anime / Manga Style</label>
        <select
          value={styleId}
          onChange={(e) => setStyleId(e.target.value)}
          className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7C5CFC]"
        >
          {ART_STYLES.map((s) => (
            <option key={s.id} value={s.id} className="bg-[#141418]">
              {s.label} — {s.badge}
            </option>
          ))}
        </select>
      </div>

      {/* Page Count (1-4) */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-zinc-400">Page Count</span>
          <span className="font-mono text-[#7C5CFC] font-semibold">{pageCount} {pageCount === 1 ? 'Page' : 'Pages'}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((num) => (
            <button
              key={num}
              onClick={() => setPageCount(num)}
              className={`py-2 rounded-xl text-xs font-semibold border transition ${
                pageCount === num
                  ? 'bg-[#7C5CFC] border-[#7C5CFC] text-white'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {num}P
            </button>
          ))}
        </div>
      </div>

      {/* Japanese Right-to-Left Flip Toggle */}
      <button
        onClick={() => setIsRTL(!isRTL)}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs transition ${
          isRTL
            ? 'bg-[#7C5CFC]/15 border-[#7C5CFC]/50 text-[#e9d5ff]'
            : 'bg-white/5 border-white/10 text-zinc-400'
        }`}
      >
        <span className="flex items-center gap-2">
          <BookOpen className="w-4 h-4" />
          Japanese Right-to-Left (漫画)
        </span>
        <span className="font-mono font-bold">{isRTL ? 'RTL ON' : 'LTR'}</span>
      </button>

      {/* Generate Button */}
      <button
        disabled={generating || !storyPrompt.trim()}
        onClick={onGenerate}
        className="w-full py-3 rounded-xl bg-[#7C5CFC] hover:bg-[#6B48F5] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#7C5CFC]/20 transition"
      >
        <Sparkles className="w-4 h-4" />
        {generating ? progressText || 'Generating...' : `Generate ${pageCount}-Page Comic`}
      </button>
    </div>
  );
}
