// Prompts for “Keep realistic features” (written for Nano Banana image models).
// The art style is limited to rendering, because words like “anime” alone pull faces towards generic eyes and jawlines.
const LOCK = [
  'Do NOT stylize, reshape, beautify or idealize the facial features. Keep realistic proportions.',
  'Match the real person exactly: face shape, forehead, jawline, chin and cheekbones; eye size, shape, spacing and eyelids; eyebrows; nose width and length; lip shape and mouth width; ears.',
  'Keep their skin tone, apparent age, wrinkles, moles, scars and other marks, and glasses if worn.',
  'Keep facial hair exactly as it is (style, length, density, colour and edges). Never add or remove a beard, moustache or stubble.',
  'Keep the same hairstyle, hairline, parting, length, texture and colour.',
  'Keep the same body shape, build, weight, shoulder width and height proportions. Do not slim, enlarge or add muscle.',
  'No enlarged anime eyes, no pointed chin, no tiny nose.',
].join(' ');

const renderStyle = (style) =>
  `Art style (${style}) applies ONLY to linework, shading, colour and background, never to anatomy or facial features.`;

export const realisticPhotoPrompt = (style, guard) =>
  `The attached photo shows a real person. Redraw this exact person as an illustrated comic character: front-facing, head to waist (full body only if the photo shows it), plain light grey background. They must be instantly recognisable to someone who knows them. ${LOCK} Where something is not visible in the photo, keep it consistent with what is. ${renderStyle(style)} ${guard}`;

export const realisticEditPrompt = (style, edit, guard) =>
  `Edit the first image (the character). The second image, if present, is the real photo and is the authority on likeness. Change ONLY this: "${edit}". Everything not named in that change stays identical, including pose, framing and background. ${LOCK} ${renderStyle(style)} ${guard}`;

// `changes` lists attributes the user changed after the photo; see heroChanges in the edit block.
export const realisticPageRule = (style, changes) =>
  `CRITICAL LIKENESS: the hero is a real person. The character sheet shows their design and outfit; the real photo is the authority on their face, hair, beard and build. Keep them identical in every panel, angle and expression. ${LOCK} ${renderStyle(style)}`;
