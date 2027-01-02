import { useSyncExternalStore } from 'react';
import { openedFromStory, subscribeEditLink } from '../../features/editLink.js';

export const useFromStory = () => useSyncExternalStore(subscribeEditLink, openedFromStory);

export default function BackToStory({ id, onClick }) {
  return (
    <button type="button" id={id} onClick={onClick} className="pill-btn w-full max-w-md mx-auto block py-2.5 min-h-[44px] bg-[#7C5CFC]/20 hover:bg-[#7C5CFC]/30 border border-[#7C5CFC]/50 text-sm font-semibold text-white">
      ← Back to story
    </button>
  );
}
