import React from 'react';
import { Trash2, BookOpen } from 'lucide-react';
import { GENRES } from '../../constants/genres';

export default function StoryLibrary({ stories, activeStoryId, onSelectStory, onDeleteStory }) {
  if (!stories.length) {
    return (
      <div className="text-center py-8 px-3 text-xs text-zinc-500 border border-dashed border-white/10 rounded-xl">
        Saved stories will appear here automatically.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {stories.map((story) => {
        const genre = GENRES.find((g) => g.id === story.genreId);
        const isActive = story.id === activeStoryId;
        return (
          <div
            key={story.id}
            onClick={() => onSelectStory(story)}
            className={`group p-2.5 rounded-xl border cursor-pointer transition flex items-start justify-between gap-2 ${
              isActive
                ? 'bg-[#7C5CFC]/15 border-[#7C5CFC]/50'
                : 'bg-[#141418] border-white/5 hover:border-white/15'
            }`}
          >
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#7C5CFC] shrink-0" />
                <span className="truncate">{story.title}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {genre && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded border ${genre.color}`}>{genre.label}</span>
                )}
                <span className="text-[10px] text-zinc-400">{story.pageCount}P</span>
                {story.isRTL && <span className="text-[9px] px-1 py-0.5 rounded bg-white/10 text-zinc-300 font-jp">RTL</span>}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteStory(story.id);
              }}
              className="opacity-60 hover:opacity-100 text-zinc-400 hover:text-rose-400 p-1 rounded"
              title="Delete story"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
