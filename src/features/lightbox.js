export let _lightboxZoomed = false;

export function openLightbox(src, caption = 'Preview') {
  if (!src) return;
  _lightboxZoomed = false;
  const img = document.getElementById('lightboxImg');
  const btn = document.getElementById('lightboxZoomBtn');
  document.getElementById('lightboxCaption').textContent = caption;
  img.src = src;
  img.className = 'max-w-full max-h-[82vh] object-contain transition-all duration-150 select-none cursor-zoom-in';
  if (btn) btn.textContent = '100%';
  document.getElementById('lightboxModal').classList.remove('hidden');
}

export function toggleLightboxZoom() {
  _lightboxZoomed = !_lightboxZoomed;
  const img = document.getElementById('lightboxImg');
  const btn = document.getElementById('lightboxZoomBtn');
  if (_lightboxZoomed) {
    img.className = 'max-w-none max-h-none w-auto h-auto cursor-zoom-out select-none';
    if (btn) btn.textContent = 'Fit';
  } else {
    img.className = 'max-w-full max-h-[82vh] object-contain transition-all duration-150 select-none cursor-zoom-in';
    if (btn) btn.textContent = '100%';
  }
}

export function handleLightboxBackdrop(e) {
  if (e.target && e.target.id === 'lightboxModal') closeLightbox();
}

export function closeLightbox() {
  document.getElementById('lightboxModal').classList.add('hidden');
  _lightboxZoomed = false;
}
