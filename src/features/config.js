export const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const DEFAULT_TEXT_MODEL = 'gemini-3.8-flash';

export const DEFAULT_IMAGE_MODEL = 'gemini-nano-banana-3';

export const ART_STYLES = [
  { id: 'shonen', label: 'Modern Shonen — Vibrant', prompt: 'Modern shonen anime manga style, crisp bold ink linework, vibrant cel-shading, dynamic speed lines, high contrast lighting.' },
  { id: 'mono_manga', label: 'B&W Manga — Classic Ink', prompt: 'Pure black and white Japanese manga illustration, traditional dip-pen ink linework, halftone screentones, crisp hatching, zero color.' },
  { id: 'retro_90s', label: '90s Retro Anime — Nostalgic', prompt: '1990s retro cel anime aesthetic, subtle film grain, muted warm pastel color palette, classic hand-painted background look.' },
  { id: 'seinen', label: 'Seinen / Dark — Gritty', prompt: 'Seinen dark fantasy manga art style, detailed cross-hatching, heavy dramatic shadows, realistic anime proportions.' },
  { id: 'chibi', label: 'Chibi / Cozy — Soft', prompt: 'Chibi slice-of-life anime style, rounded cute proportions, soft warm watercolor tones, clean rounded outlines.' }
];

export const GENRES = [
  { id: 'action', label: 'Action', directive: 'Diagonal irregular panels, tight close-ups, motion blurs, high contrast rim lighting, energetic short dialogue.' },
  { id: 'adventure', label: 'Adventure', directive: 'Wide establishing shots, open panel gutters, atmospheric horizon views, sense of wonder and momentum.' },
  { id: 'dramatic', label: 'Dramatic', directive: 'Tall vertical panels, heavy pauses, expressive eye close-ups, chiaroscuro shadows, high emotional tension.' },
  { id: 'sad', label: 'Sad', directive: 'Minimal dialogue, generous negative space, lingering silent shots, desaturated tones, rain motifs.' },
  { id: 'comedy', label: 'Comedy', directive: 'Snappy balanced 4-panel pacing, exaggerated reaction faces, bright flat lighting, playful comedic timing.' }
];
