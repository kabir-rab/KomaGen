import { castMember, isLocked, looksFromPicture, memberById } from './castStore.js';
import { pageConfigs, requestPage } from './comic.js';
import { ART_STYLES } from './config.js';
import { addLog } from './console.js';
import { roleOf } from './gates.js';
import { parseDataUrl } from './hero.js';
import { castEditPrompt, castPageRule, castPhotoPrompt, sameRealismRule } from './likeness.js';
import { fitToPage, STANDARD_SIDE } from './pageFormat.js';
import { IMAGE_SAFETY_GUARD, cleanPromptForSafety } from './safety.js';
import { compressDataUrl } from './storage.js';

// Keeps supporting characters looking the same: who is on which page, their reference portraits,
// and what each page request says about them. Portraits are kept in the project's cast.

export const MAX_PORTRAITS = 3;
const ROLE_ORDER = { villain: 0, ally: 1, other: 2 };
const ARTICLES = /^(the|a|an)\s+/i;
const TITLES = /^((mr|mrs|ms|miss|mx|dr|doctor|prof|professor|sir|lady|lord|captain|capt|king|queen|prince|princess|uncle|aunt|auntie|grandma|grandpa|granny|sensei|master|officer|detective|general|sergeant|old|young|little|big)\.?\s+)+/i;

/** The supporting characters as they are written into prompts. */
export const castList = (supporting = []) => supporting.filter((c) => c.name).map((c) => ({
  id: c.id,
  name: cleanPromptForSafety(c.name, 'Character name').cleaned,
  role: roleOf(c.role),
  description: cleanPromptForSafety(c.description || '', 'Character description').cleaned,
}));

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The ways a script may write a name: the whole of it, without "The" or a title, or the first name.
function aliases(name) {
  const full = name.trim();
  const bare = full.replace(ARTICLES, '').replace(TITLES, '');
  // "The Shadow King" is not called "Shadow".
  const first = ARTICLES.test(full) ? '' : bare.split(/\s+/)[0];
  return [...new Set([full, full.replace(ARTICLES, ''), bare, first].filter((a) => a.length > 1))];
}

// Capitals matter, so that a character called Will or Hope is not found in every "will" and "hope".
function spellings(alias) {
  const capitals = alias.replace(/(^|\s)(\p{Ll})/gu, (_, gap, letter) => gap + letter.toUpperCase());
  return [...new Set([alias, capitals, alias.toUpperCase()])].map(escape).join('|');
}

// Japanese and Chinese are written without spaces, so there are no word edges to look for.
const pattern = (alias) => (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u.test(alias)
  ? new RegExp(spellings(alias), 'gu')
  : new RegExp(`(?<![\\p{L}\\p{N}])(?:${spellings(alias)})(?![\\p{L}\\p{N}])`, 'gu'));

/** The members of the cast whom the page's actions and dialogue name. The hero's name never counts for them. */
export function charactersOnPage(page, cast, heroName = '') {
  // Once the user has ticked who is in the page (page.who, a list of ids), that is the answer.
  if (Array.isArray(page?.who)) return cast.filter((c) => page.who.includes(c.id));
  // The scene writer lists who is in each panel, which catches "the dog" or "she".
  const listed = new Set((page?.panels || []).flatMap((p) => [p.characters || []].flat()).map((n) => String(n).trim().toLowerCase()));
  let text = (page?.panels || []).map((p) => `${p.action || ''} ${p.dialogue || ''}`).join('\n');
  const names = [heroName, ...cast.map((c) => c.name)].map((name) => (name ? aliases(name) : []));
  const uses = new Map();
  for (const own of names) for (const alias of own) uses.set(alias.toLowerCase(), (uses.get(alias.toLowerCase()) || 0) + 1);
  // A short form two people share says nothing about which of them is meant; a whole name always counts.
  const candidates = names.flatMap((own, who) => own
    .filter((alias, i) => i === 0 || uses.get(alias.toLowerCase()) === 1)
    .map((alias) => ({ alias, who })));
  // Longest first, so that "Dark Kai" is not also taken for "Kai".
  candidates.sort((a, b) => b.alias.length - a.alias.length);
  const found = new Set();
  for (const { alias, who } of candidates) {
    text = text.replace(pattern(alias), () => { found.add(who); return '\n'; });
  }
  return cast.filter((c, i) => found.has(i + 1) || listed.has(c.name.trim().toLowerCase()));
}

/** Who gets a portrait: those the scenes name, villains first, then allies, then others. */
export function portraitCast(pages, cast, heroName) {
  const named = new Set(pages.flatMap((page) => charactersOnPage(page, cast, heroName)));
  return cast.filter((c) => named.has(c)).sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]).slice(0, MAX_PORTRAITS);
}

// What the user typed in “Describe changes” earlier, so that drawing them again keeps it.
const askedFor = (changes) => (changes?.length
  ? ` The user then changed: ${changes.map((text) => `"${text}"`).join('; ')}. These changes override the look and the picture.`
  : '');

export const portraitPrompt = (character, style, changes) =>
  `Character reference portrait for a comic. Draw exactly ONE character and nobody else: ${character.name}. Look: ${character.description || 'a design that fits the name'}.${askedFor(changes)} Full body from head to feet, standing, facing the viewer, on a plain light grey background with no scenery. Style: ${style}. ABSOLUTELY NO text, letters, numbers, labels, logos, signatures, watermarks, captions or speech bubbles. ${IMAGE_SAFETY_GUARD}`;

/** For a picture used only as a reference (Keep realistic features off), which is sent with the request. */
export const picturePrompt = (character, style, changes) => {
  return `Character reference portrait for a comic. The attached picture shows ${character.name}, who may be a person or an animal. Use the picture as the reference for who they are, keeping their colouring and distinctive features; you may stylise them freely to suit the art style. An animal or pet stays an animal.${askedFor(changes)} Draw only this ONE character, whole from head to feet, facing the viewer, on a plain light grey background with no scenery. Style: ${style}. ABSOLUTELY NO text, letters, numbers, labels, logos, signatures, watermarks, captions or speech bubbles. ${IMAGE_SAFETY_GUARD}`;
};

const styleOf = (styleId) => (ART_STYLES.find((s) => s.id === styleId) || ART_STYLES[0]).prompt;
const picturePart = (url) => ({ inlineData: parseDataUrl(url) });
// No imageConfig, as for the hero: a fixed shape would have the model reframe, and so redraw, the subject.
const unshaped = () => pageConfigs(false).slice(-1);

// Sends one portrait request and returns the picture as it came.
async function requestPortrait(parts, configs, label) {
  const res = await requestPage(parts, configs, label);
  const image = (res?.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData?.data);
  if (!image) throw new Error('No image returned');
  return `data:${image.inlineData.mimeType || 'image/png'};base64,${image.inlineData.data}`;
}

// A picture that cannot be read comes back unchanged; it must not reach a page request.
async function readable(raw, work) {
  const portrait = await work(raw);
  if (portrait === raw) throw new Error('The picture could not be read');
  return portrait;
}

const keptShape = (raw) => readable(raw, (url) => compressDataUrl(url, STANDARD_SIDE, 0.8));

/** Resolves to an image data URL, or null if it could not be made. Never throws. */
export async function createPortrait(character, styleId) {
  try {
    const style = styleOf(styleId);
    const member = memberById(character.id) || castMember(character.name);
    const label = `Portrait of ${character.name}`;
    // Their own picture decides how they look, so the written description (the story may have invented it) is not sent.
    if (isLocked(member)) {
      const parts = [picturePart(member.photo), { text: castPhotoPrompt(character.name, style, member.changes, IMAGE_SAFETY_GUARD) }];
      return await keptShape(await requestPortrait(parts, unshaped(), label));
    }
    const parts = member?.photo
      ? [picturePart(member.photo), { text: picturePrompt(character, style, member.changes) }]
      : [{ text: portraitPrompt(character, style, member?.changes) }];
    const raw = await requestPortrait(parts, pageConfigs(false), label);
    return await readable(raw, (url) => fitToPage(url, { longSide: STANDARD_SIDE, quality: 0.8 }));
  } catch (e) {
    addLog('warn', 'Comic', `The portrait of ${character.name} could not be made (${e.message}). Their description is used instead.`);
    return null;
  }
}

/** The current portrait with one change made to it, or null if that failed. Never throws. `request` is already cleaned. */
export async function editPortrait(character, styleId, request) {
  try {
    const member = memberById(character.id);
    const locked = isLocked(member);
    const parts = [
      picturePart(member.portrait),
      ...(locked ? [picturePart(member.photo)] : []),
      { text: castEditPrompt(character.name, styleOf(styleId), request, member.changes, locked, IMAGE_SAFETY_GUARD) },
    ];
    return await keptShape(await requestPortrait(parts, unshaped(), `Change to ${character.name}`));
  } catch (e) {
    addLog('warn', 'Comic', `The portrait of ${character.name} could not be changed (${e.message}). It is kept as it was.`);
    return null;
  }
}

export const portraitLabel = (character) =>
  `Reference portrait of ${character.name}, a supporting character who is NOT the hero:`;

/** What a page request says about the supporting characters on it. `drawn` are those whose portrait is attached. */
export function castRule(present, drawn, style) {
  if (!present.length) return '';
  const lines = present.map((c) => {
    const member = memberById(c.id) || castMember(c.name);
    const locked = isLocked(member);
    const who = `- ${c.name} (${c.role === 'other' ? 'supporting character' : c.role}).`;
    const ref = drawn.has(c.name)
      ? ` The attached image labelled "Reference portrait of ${c.name}" is ${c.name}: keep face, hair, build, outfit and colours identical to it.`
      : ' Keep face, hair, build, outfit and colours the same in every panel.';
    // A real picture outranks any written description of them.
    if (locked) return `${who}${ref} ${castPageRule(c.name, style, member.changes)}`;
    const look = c.description && !looksFromPicture(member) ? ` Look: ${c.description.replace(/[.\s]+$/, '')}.` : '';
    const asked = member?.changes?.length ? ` The user then changed: ${member.changes.join('; ')}.` : '';
    return `${who}${look}${asked}${ref}`;
  });
  const real = present.some((c) => isLocked(memberById(c.id) || castMember(c.name)));
  return `\nSUPPORTING CHARACTERS named on this page (none of them is the hero; never give one the hero's face, hair or outfit, or the hero theirs; draw each only where the panels call for them):\n${lines.join('\n')}\n${real ? `${sameRealismRule}\n` : ''}`;
}
