import { castList, castRule, portraitLabel } from './castArt.js';
import { castMember, isLocked, memberById, savedPortrait } from './castStore.js';
import { heroReferences, pageConfigs, requestPage } from './comic.js';
import { ART_STYLES, GENRES } from './config.js';
import { addLog } from './console.js';
import { parseDataUrl } from './hero.js';
import { realisticPageRule } from './likeness.js';
import { PAGE_ASPECT, PRINT_SIDE, STANDARD_SIDE, fitToPage } from './pageFormat.js';
import { IMAGE_SAFETY_GUARD, cleanPromptForSafety } from './safety.js';
import { state } from './state.js';
import { compressDataUrl } from './storage.js';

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

const picture = (label, url) => [{ text: label }, { inlineData: parseDataUrl(url) }];

// The ticked characters' pictures, labelled as on a page. `sent` gets a short name for each.
function characterReferences(characters, sent) {
  const parts = [];
  const drawn = new Set();
  for (const { id, name } of characters) {
    const before = sent.length;
    const portrait = savedPortrait(name);
    if (portrait) {
      drawn.add(name);
      parts.push(...picture(portraitLabel({ name }), portrait));
      sent.push(`${name}: portrait`);
    }
    // The same member that castRule writes the likeness rules for.
    const member = memberById(id) || castMember(name);
    if (isLocked(member)) {
      parts.push(...picture(`Real picture of ${name} (likeness only, ignore its background):`, member.photo));
      sent.push(`${name}: photo`);
    }
    if (sent.length === before) sent.push(`${name}: description only`);
  }
  return { parts, drawn };
}

/**
 * Asks Gemini for cover art with no lettering, in the chosen art style.
 * `guide` is page 1 of the comic, whose drawing style the cover copies. `characters` are shown beside the hero.
 * Resolves to { art, sent } (a 2:3 image data URL and short names of the pictures that went with
 * the request), or null if it could not be made. Never throws.
 */
export async function createCoverArt({ title, synopsis, styleId, genreId, print, guide, characters = [], fallback = 'The first page is used instead.' }) {
  try {
    const style = ART_STYLES.find(s => s.id === styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === genreId) || GENRES[0];
    const safeTitle = cleanPromptForSafety(title || 'Untitled Manga', 'Comic title').cleaned;
    const safeSyn = cleanPromptForSafety(synopsis || '', 'Storyline').cleaned;
    const direction = COVER_DIRECTIONS[Math.floor(Math.random() * COVER_DIRECTIONS.length)];
    const parts = [];
    const sent = [];
    if (guide) {
      // A print page is too big to send back.
      parts.push(...picture('Style guide (page 1 of this comic):', await compressDataUrl(guide, STANDARD_SIDE, 0.78)));
      sent.push('Page 1 (style guide)');
    }
    const hero = heroReferences();
    parts.push(...hero);
    if (state.hero?.image) sent.push('Hero drawing');
    if (state.hero?.keepRealistic && state.hero.originalImage) sent.push('Hero photo');
    const present = castList(characters);
    const cast = characterReferences(present, sent);
    parts.push(...cast.parts);

    const match = guide ? ' The attached image labelled "Style guide" is a page of this comic: the cover must match its art style, linework, colouring and rendering exactly. Do NOT copy its composition, its panels or any of its lettering, and do not take who appears or what anyone looks like from it.' : '';
    const likeness = hero.length ? 'CRITICAL: The picture features the hero. Keep their exact face, hair, and outfit identical to the attached reference sheet.' : 'The picture features the hero of the story.';
    const names = present.map((c) => c.name);
    const who = `ON THE COVER: ${names.length ? `the hero as the main figure, together with ${names.join(', ')}` : 'the hero only'}. No one else named in the story appears.`;
    const rules = present.length ? `${castRule(present, cast.drawn, style.prompt)}Every supporting character listed above appears on this cover, once each.` : '';
    parts.push({ text: `Draw ONE cover illustration for a comic book: a single full-bleed ${PAGE_ASPECT} portrait picture, not split into panels. ART STYLE (it comes first: the mood below must never change it): ${style.prompt}.${match} ${likeness} ${state.hero?.keepRealistic ? realisticPageRule(style.prompt, state.hero?.changes) : ''} ${who}${rules} Mood (${genre.label}), for feeling and lighting only, within that art style: ${MOODS[genre.id]}. Composition: ${direction} The story, for inspiration only and never to be written in the picture: "${safeTitle}". ${safeSyn} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks, captions, sound effects or speech bubbles anywhere. Keep calm, uncluttered space near the top and near the bottom, where a title is added later; keep every face clear of both. ${IMAGE_SAFETY_GUARD}` });
    const res = await requestPage(parts, pageConfigs(print), 'Title page');
    const image = (res?.candidates?.[0]?.content?.parts || []).find(x => x.inlineData?.data);
    if (!image) throw new Error('No image returned');
    const raw = `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
    const art = await fitToPage(raw, print ? { longSide: PRINT_SIDE, quality: 0.9 } : { longSide: STANDARD_SIDE, quality: 0.78 });
    // fitToPage hands back its input when the picture cannot be read.
    if (art === raw) throw new Error('The picture could not be read');
    return { art, sent };
  } catch (e) {
    addLog('warn', 'Comic', `The title page art could not be made (${e.message}). ${fallback}`);
    return null;
  }
}
