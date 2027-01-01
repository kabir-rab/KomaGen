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
