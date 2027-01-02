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
      </div>
    </div>
  );
}
