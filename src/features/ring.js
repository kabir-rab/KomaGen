// The "Sketch Pencil" loader: a pencil draws a ring. Used everywhere the app makes you wait.
// progress null = keeps drawing; 0..1 = the ring is filled that far.
let uid = 0;

const clamp = (p) => Math.max(0, Math.min(1, Number(p) || 0));

/** HTML for a ring. `center` is trusted HTML placed in the middle (logo or emoji). Rings of 32px or less have no pencil. */
export function ringMarkup({ size = 112, progress = null, center = '' } = {}) {
  const id = `kg-grad-${++uid}`;
  const mini = size <= 32;
  const known = progress !== null && progress !== undefined;
  const pen = mini ? '' : '<g class="kg-pen"><g transform="translate(100 32) rotate(38)"><path d="M0 0L7 -14H-7z" fill="#f4d7b5"/><path d="M0 0L2.4 -5H-2.4z" fill="#111"/><rect x="-7" y="-46" width="14" height="32" fill="#ffb020"/><rect x="-7" y="-55" width="14" height="9" rx="3" fill="#ff5c8a"/></g></g>';
  const width = mini ? 22 : 8;
  return `<span class="kg-ring${mini ? ' kg-mini' : ''}${known ? ' kg-known' : ''}" style="width:${size}px;height:${size}px;--p:${known ? clamp(progress) : 0}" aria-hidden="true">`
    + `<svg viewBox="0 0 200 200"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff8a3d"/><stop offset="1" stop-color="#b06cff"/></linearGradient></defs>`
    + `<circle cx="100" cy="100" r="68" fill="none" stroke="#2a2444" stroke-width="${width}"${mini ? '' : ' stroke-dasharray="2 9"'}/>`
    + `<circle class="kg-draw" cx="100" cy="100" r="68" fill="none" stroke="url(#${id})" stroke-width="${width}" stroke-linecap="round" pathLength="100" transform="rotate(-90 100 100)"/>`
    + `${pen}</svg>${center ? `<span class="kg-ring-center">${center}</span>` : ''}</span>`;
}

/** Updates a ring already on the page (the .kg-ring element). */
export function setRing(ring, progress) {
  if (!ring) return;
  const known = progress !== null && progress !== undefined;
  ring.classList.toggle('kg-known', known);
  ring.style.setProperty('--p', known ? clamp(progress) : 0);
}
