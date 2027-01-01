import { heroReferences, pageConfigs, requestPage } from './comic.js';
import { ART_STYLES, GENRES } from './config.js';
import { addLog } from './console.js';
import { realisticPageRule } from './likeness.js';
import { PAGE_ASPECT, PRINT_SIDE, STANDARD_SIDE, fitToPage } from './pageFormat.js';
import { IMAGE_SAFETY_GUARD, cleanPromptForSafety } from './safety.js';
import { state } from './state.js';

// Not the genre directives: those describe panels and dialogue.
const MOODS = {
  action: 'explosive energy, motion and high-contrast rim lighting',
  adventure: 'wonder and momentum, with a wide atmospheric horizon',
  dramatic: 'high emotional tension and deep chiaroscuro shadows',
  sad: 'quiet melancholy, muted tones, rain and empty space',
  comedy: 'playful comic energy, an expressive face and bright flat lighting',
};

// One is picked at random, so that title pages do not all look alike.
export const COVER_DIRECTIONS = [
  'Low-angle heroic shot, the hero towering against the sky.',
  'Close portrait of the hero, looking straight at the viewer.',
  'The hero seen from behind, looking back over one shoulder at the world of the story.',
  'Small full-body hero inside a vast, detailed setting.',
  'Dynamic diagonal composition with the hero in mid-movement.',
  'Bird\'s-eye view looking down on the hero and the surroundings.',
  'Side profile of the hero against a large, simple symbol of the story, such as the moon or a doorway.',
];

/**
 * Asks Gemini for cover art with no lettering, in the chosen art style.
 * Resolves to a 2:3 image data URL, or null if it could not be made. Never throws.
 */
export async function createCoverArt({ title, synopsis, styleId, genreId, print }) {
  try {
    const style = ART_STYLES.find(s => s.id === styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === genreId) || GENRES[0];
    const safeTitle = cleanPromptForSafety(title || 'Untitled Manga', 'Comic title').cleaned;
    const safeSyn = cleanPromptForSafety(synopsis || '', 'Storyline').cleaned;
    const direction = COVER_DIRECTIONS[Math.floor(Math.random() * COVER_DIRECTIONS.length)];
    const parts = heroReferences();
    const likeness = parts.length ? 'CRITICAL: The picture features the hero. Keep their exact face, hair, and outfit identical to the attached reference sheet.' : 'The picture features the hero of the story.';
    parts.push({ text: `Draw ONE cover illustration for a comic book: a single full-bleed ${PAGE_ASPECT} portrait picture, not split into panels. ${likeness} ${state.hero?.keepRealistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} Style: ${style.prompt}. Mood (${genre.label}): ${MOODS[genre.id]}. Composition: ${direction} The story, for inspiration only and never to be written in the picture: "${safeTitle}". ${safeSyn} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks, captions, sound effects or speech bubbles anywhere. Keep calm, uncluttered space near the top and near the bottom, where a title is added later; keep the hero's face clear of both. ${IMAGE_SAFETY_GUARD}` });
    const res = await requestPage(parts, pageConfigs(print), 'Title page');
    const image = (res?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
    if (!image) throw new Error('No image returned');
    const raw = `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
    const art = await fitToPage(raw, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
    // fitToPage hands back its input when the picture cannot be read.
    if (art === raw) throw new Error('The picture could not be read');
    return art;
  } catch (e) {
    addLog('warn', 'Comic', `The title page art could not be made (${e.message}). The first page is used instead.`);
    return null;
  }
}
