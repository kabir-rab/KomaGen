import { state } from '../../features/state.js';
import { openLightbox } from '../../features/lightbox.js';

export default function AvatarStage() {
  return (
    <div id="avatarStage" className="avatar-stage">
      <div id="avatarBoxOrig" className="avatar-box avatar-box-orig is-hidden">
        <img id="heroOrigPreviewImg" onClick={(event) => { openLightbox(event.currentTarget.src, 'Original Reference'); }} className="hidden w-full h-full object-cover cursor-zoom-in" alt="Original Uploaded" />
        <span id="origBoxBadge" className="hidden absolute bottom-1 inset-x-1 text-[9px] font-semibold text-center bg-black/70 text-white rounded-full py-0.5 truncate px-1">
          ORIG
        </span>
      </div>
      <div id="avatarBoxMain" className="avatar-box avatar-box-main">
        <img id="heroPreviewImg" onClick={(event) => { openLightbox(event.currentTarget.src, state.hero?.name || 'Hero Avatar'); }} className="hidden w-full h-full object-cover cursor-zoom-in" alt="Hero Preview" />
        <div id="heroSvgPreview" className="hidden w-full h-full" />
        <div id="heroPlaceholder" className="flex flex-col items-center justify-center text-center px-3 gap-1.5 text-zinc-500">
          <i data-lucide="sparkles" className="w-8 h-8 opacity-75 text-[#c4b5fd]" />
          <span className="text-[11px] font-medium">
            Avatar Preview
          </span>
        </div>
        <div id="avatarGenSpinner" className="hidden absolute inset-0 bg-[#0A0A0C]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 z-20">
          <div className="w-9 h-9 rounded-full border-2 border-[#7C5CFC]/30 border-t-[#7C5CFC] animate-spin" />
          <span className="text-[10px] font-medium text-[#d8b4fe]">
            Generating...
          </span>
        </div>
      </div>
    </div>
  );
}
