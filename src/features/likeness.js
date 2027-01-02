// Prompts for “Keep realistic features” (written for Nano Banana image models), and for edits.
// The art style is limited to rendering, because words like “anime” alone pull faces towards generic eyes and jawlines.
// A "change" is { hairColor, hairStyle, skin, outfit, custom: [typed requests] }; every key is optional.
// Nothing here may tell the model to keep an attribute that the change replaces.
const typed = (c) => (c.custom || []).filter(Boolean);

const LABELS = { hairColor: 'hair colour', hairStyle: 'hairstyle', skin: 'skin tone', outfit: 'outfit' };

const listChanges = (c) => [
  ...Object.keys(LABELS).filter((key) => c[key]).map((key) => `${LABELS[key]}: ${c[key]}`),
  ...typed(c).map((text) => `"${text}"`),
].join('; ');

/** Words the change the user has just asked for, naming only what they picked or typed. */
export function editInstructions(now) {
  const custom = typed(now);
  const parts = [];
  if (now.hairStyle && now.hairColor) {
    parts.push(`change the hairstyle to ${now.hairStyle} and the hair colour to ${now.hairColor}`);
  } else if (now.hairStyle) {
    parts.push(`change the hairstyle to ${now.hairStyle}; keep the same hair colour`);
  } else if (now.hairColor) {
    const unless = custom.length ? ' (unless the typed request says otherwise)' : '';
    parts.push(`change only the colour of the existing hair to ${now.hairColor}; keep the same cut, length, hairline, parting, thinning areas and bald scalp; do not add any hair${unless}`);
  }
  if (now.skin) parts.push(`change the skin tone to ${now.skin}`);
  if (now.outfit) parts.push(`change the outfit to: ${now.outfit}`);
  return [...parts, ...custom].join('; ');
}

// Likeness rules, leaving out whatever the change replaces.
function lock(c = {}) {
  const custom = typed(c).length > 0;
  const hair = !c.hairStyle && !c.hairColor ? 'Keep the same hairstyle, hairline, parting, length, texture and colour.'
    : !c.hairStyle ? 'Keep the same hairstyle, hairline, parting, length and texture.'
    : !c.hairColor ? 'Keep the same hair colour.'
    : '';
  return [
    'Do NOT stylize, reshape, beautify or idealize the facial features. Keep realistic proportions.',
    'Match the real person exactly: face shape, forehead, jawline, chin and cheekbones; eye size, shape, spacing and eyelids; eyebrows; nose width and length; lip shape and mouth width; ears.',
    `Keep their ${c.skin ? '' : 'skin tone, '}apparent age, wrinkles, moles, scars and other marks, and glasses if worn.`,
    'Keep facial hair exactly as it is (style, length, density, colour and edges). Never add or remove a beard, moustache or stubble.',
    hair,
    c.hairStyle ? '' : `Never add hair where scalp shows: keep thinning areas and bald patches as they are${custom ? ', unless a requested change explicitly asks for more hair' : ''}.`,
    'Keep the same body shape, build, weight, shoulder width and height proportions. Do not slim, enlarge or add muscle.',
    'No enlarged anime eyes, no pointed chin, no tiny nose.',
  ].filter(Boolean).join(' ');
}

// Typed requests can name anything, so they outrank the rules.
const scope = (c) => (typed(c).length ? 'The following rules apply only to what the requested changes do not explicitly alter. ' : '');

const renderStyle = (style) =>
  `Art style (${style}) applies ONLY to linework, shading, colour and background, never to anatomy or facial features.`;

export const realisticPhotoPrompt = (style, guard) =>
  `The attached photo shows a real person. Redraw this exact person as an illustrated comic character: front-facing, head to waist (full body only if the photo shows it), plain light grey background. They must be instantly recognisable to someone who knows them. ${lock()} Where something is not visible in the photo, keep it consistent with what is. ${renderStyle(style)} ${guard}`;

/** `now` is the change being made; `prior` holds earlier changes, which the photo must not undo. */
export function realisticEditPrompt(style, now, guard, prior = {}) {
  const earlier = { ...prior };
  for (const key of Object.keys(LABELS)) if (now[key]) delete earlier[key];
  const kept = listChanges(earlier);
  // Rules cover what is being changed now and what was changed before.
  const all = { ...earlier, ...now, custom: [...typed(earlier), ...typed(now)] };
  return `Edit the first image (the character). The second image, if present, is the real photo and is the authority on likeness for everything that has not been changed. Change ONLY this: "${editInstructions(now)}". Everything not named in that change stays identical to the first image, including pose, framing and background.${kept ? ` Earlier changes already in the first image override the photo; keep them unless the change above replaces them: ${kept}.` : ''} ${scope(all)}${lock(all)} ${renderStyle(style)} ${guard}`;
}

export function styledEditPrompt(style, now, guard) {
  const keep = [
    !now.hairStyle && 'hairstyle, hair length and hairline',
    !now.hairColor && 'hair colour',
    !now.skin && 'skin tone',
    !now.outfit && 'outfit',
  ].filter(Boolean).join(', ');
  const scalp = now.hairStyle ? '' : ` Never add hair where scalp shows${typed(now).length ? ' unless the change explicitly asks for more hair' : ''}.`;
  return `IDENTITY-LOCKED EDIT: Keep the exact same face, pose, framing, background, and art style (${style}). Change ONLY this: "${editInstructions(now)}". Everything not named in that change stays identical${keep ? `, including ${keep}` : ''}.${scalp} ${guard}`;
}

/** `changes` is what the user changed after the photo (state.hero.changes); it outranks the photo. */
export function realisticPageRule(style, changes) {
  const c = changes || {};
  const list = listChanges(c);
  const override = list
    ? ` The user changed these after the photo was taken: ${list}. These changes override the real photo: follow the character sheet for them in every panel.`
    : '';
  return `CRITICAL LIKENESS: the hero is a real person. The character sheet shows their design and outfit; the real photo is the authority on their face, hair, beard and build${list ? ', except for the changes listed below' : ''}. Keep them identical in every panel, angle and expression.${override} ${scope(c)}${lock(c)} ${renderStyle(style)}`;
}

// ---- Supporting characters: the same promise as for the hero, but the subject may be a person or an animal.

const quoted = (changes) => (changes || []).filter(Boolean).map((text) => `"${text}"`).join('; ');

// Typed changes can name anything, so they outrank the rules.
function castLock(changes) {
  const scope = quoted(changes) ? 'The following rules apply only to what the requested changes do not explicitly alter; face shape and facial features stay the same unless a change names them. ' : '';
  return `${scope}Do NOT stylize, reshape, beautify or idealize any feature. Keep realistic proportions. Match the subject in the picture exactly. For a person: face shape, forehead, jawline, chin and cheekbones; eye size, shape, spacing and eyelids; eyebrows; nose; lips and mouth; ears; skin tone, apparent age, wrinkles, moles, scars and glasses; hairstyle, hairline, thinning areas, hair colour and facial hair; body shape, build, weight and height proportions. For an animal: the same species and breed, head shape, muzzle, eyes and eye colour, ears, coat length, colours and markings, body shape, size and tail; never make it human, and give it no clothes it is not wearing. A colour change recolours the existing hair or fur only: same length, cut and hairline, and no added hair. No enlarged anime eyes, no pointed chin, no tiny nose. Add nothing that is not there.`;
}

/** Said once when anyone real is on a page, so that nobody is drawn more cartoon-like than the rest. */
export const sameRealismRule =
  'Draw every real person and animal at the same level of realism as one another, in every panel and at every size: none may look more cartoon-like than another, whatever their age or role.';

/** A pet's picked changes: fur instead of hair. `now` is shaped like the hero's changes. */
export function petInstructions(now) {
  const parts = [];
  if (now.hairColor) parts.push(`change only the fur colour to ${now.hairColor}; keep the same coat length, pattern, markings and shape`);
  if (now.outfit) parts.push(`dress them in: ${now.outfit}`);
  return [...parts, ...typed(now)].join('; ');
}

/** A first drawing (or a redraw) from the user's picture, keeping any changes already asked for. */
export const castPhotoPrompt = (name, style, changes, guard) => {
  const asked = quoted(changes);
  return `Character reference portrait for a comic. The attached picture shows ${name}, who may be a person or an animal. Redraw exactly this subject as an illustrated comic character, instantly recognisable to someone who knows them: facing the viewer, on a plain light grey background with no scenery. Show as much of the body as the picture shows (the whole body only if the picture shows it), and draw only this ONE subject. Leave out food and anything they are holding, and show the whole face with nothing in front of it.${asked ? ` Apply these changes the user asked for, and no others: ${asked}.` : ''} ${castLock(changes)} Where something is not visible in the picture, keep it consistent with what is. ${renderStyle(style)} ABSOLUTELY NO text, letters, numbers, logos, signatures, watermarks or speech bubbles. ${guard}`;
};

/** `now` is the change being asked for; `prior` holds earlier ones. With `locked`, the user's picture is sent second. */
export function castEditPrompt(name, style, now, prior, locked, guard) {
  const kept = quoted(prior);
  return `Edit the first image, the comic character ${name}.${locked ? ' The second image is the real picture and is the authority on likeness for everything that has not been changed.' : ''} Change ONLY this: "${now}". Everything not named in that change stays identical to the first image, including face, body, pose, framing, background and art style.${kept ? ` Earlier changes already in the first image stay unless this one replaces them: ${kept}.` : ''} ${locked ? `${castLock([...(prior || []), now])} ` : ''}${renderStyle(style)} ${guard}`;
}

/** What a comic page is told about a character whose real picture is attached. */
export function castPageRule(name, style, changes) {
  const asked = quoted(changes);
  return `CRITICAL LIKENESS: ${name} is real. The image labelled "Real picture of ${name}" is the authority on their face, hair or fur, markings and build${asked ? `, except for these changes the user made, which override the picture (follow the reference portrait for them): ${asked}` : ''}. Keep them identical in every panel, angle and expression. ${castLock(changes)} ${renderStyle(style)}`;
}
