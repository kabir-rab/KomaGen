import { useEffect } from 'react';
import { refreshIcons } from '../../features/gates.js';

/** The open project's name: tapping it, or the pencil beside it, edits it. */
export default function ProjectTitle({ name, size, as: Tag = 'div', onEdit }) {
  useEffect(refreshIcons);
  return (
    <div className="flex items-center gap-1 min-w-0">
      <Tag className={`min-w-0 ${size} font-semibold text-white`}>
        <button type="button" data-project-name onClick={onEdit} aria-label={`${name}, edit project name`} className="block max-w-full min-h-[40px] min-w-[40px] truncate text-left">{name}</button>
      </Tag>
      {/* The app's icon library swaps the <i> for a drawing, so React must not manage it. */}
      <button type="button" onClick={onEdit} aria-label="Rename project" className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10">
        <span aria-hidden="true" className="flex" dangerouslySetInnerHTML={{ __html: '<i data-lucide="pencil" class="w-4 h-4"></i>' }} />
      </button>
    </div>
  );
}
