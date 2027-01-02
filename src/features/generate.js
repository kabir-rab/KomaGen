import { editInstructions, realisticEditPrompt, realisticPhotoPrompt, styledEditPrompt } from './likeness.js';
import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { IMAGE_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { buildPresetPromptSummary, pickedChanges, renderHero, resetHeroPicks, setHeroStep } from './avatar.js';
import { ART_STYLES } from './config.js';
import { state } from './state.js';
import { parseDataUrl } from './hero.js';
import { callGemini } from './api.js';
import { compressDataUrl, persistHero } from './storage.js';
import { addLog } from './console.js';
import { MAX_UNDO } from './castStore.js';

function mergeChanges(before = {}, now) {
  const custom = [...(before.custom || []), ...(now.custom || [])];
  return { ...before, ...now, ...(custom.length ? { custom } : {}) };
}

export async function generateHero(mode) {
  const isPhoto = mode === 'photo';
  const isEdit = mode === 'edit';
  const btn = isPhoto ? document.getElementById('convertPhotoBtn')
    : isEdit ? document.getElementById('applyEditBtn')
    : document.getElementById('genHeroBtn');
  const label = [...btn.childNodes];
  btn.textContent = isPhoto ? 'Converting...' : isEdit ? 'Applying...' : 'Generating...';
  btn.disabled = true;
  showLoaderOverlay(isPhoto ? 'Converting Photo to Hero' : isEdit ? 'Customizing Hero' : 'Generating Your Hero');
  try {
    const nameCheck = sanitizeHeroName(document.getElementById('heroName').value);
    const name = nameCheck.name;
    document.getElementById('heroName').value = name;
    if (nameCheck.flagged) showSafetyBanner(nameCheck.reason);

    const descSan = cleanPromptForSafety(document.getElementById('heroDesc').value || '', 'Character description');
    const desc = descSan.cleaned;
    // Only what was picked or typed for this edit; the summary the picks put in the box is not typed text.
    let typedText = isEdit ? (document.getElementById('heroEditPrompt')?.value || '').trim() : '';
    const presetSummary = buildPresetPromptSummary();
    if (presetSummary) typedText = typedText.replace(presetSummary, '').replace(/^[;,\s]+|[;,\s]+$/g, '');
    if (typedText) typedText = cleanPromptForSafety(typedText, 'Attribute edit').cleaned;
    const now = isEdit ? { ...pickedChanges(), ...(typedText ? { custom: [typedText] } : {}) } : {};
    const editText = editInstructions(now);
    if (isEdit && !editText) throw new Error('Select a preset (hair, skin, outfit) or type a custom tweak first.');

    const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
    const parts = [];
    let promptText = '';
    // The choice is made at photo conversion and stays with the hero for later edits and pages.
    const realistic = isPhoto ? state.keepRealistic : Boolean(isEdit && state.hero?.keepRealistic);
    if (isPhoto && state.hero?.originalImage) {
      parts.push({ inlineData: parseDataUrl(state.hero.originalImage) });
      promptText = realistic ? realisticPhotoPrompt(style.prompt, IMAGE_SAFETY_GUARD) : `STRICT LIKENESS CONVERSION: Transform the EXACT person in the attached reference photo into an anime/manga character sheet (front-facing upper body, clean neutral light-gray background). Preserve exact facial structure, jawline, nose, lips, eyes, skin tone, hair silhouette/color, and distinctive traits. Art style: ${style.prompt}. ${IMAGE_SAFETY_GUARD}`;
    } else if (isEdit && state.hero?.image) {
      parts.push({ inlineData: parseDataUrl(state.hero.image) });
      if (realistic && state.hero.originalImage) parts.push({ inlineData: parseDataUrl(state.hero.originalImage) });
      promptText = realistic ? realisticEditPrompt(style.prompt, now, IMAGE_SAFETY_GUARD, state.hero.changes) : styledEditPrompt(style.prompt, now, IMAGE_SAFETY_GUARD);
    } else {
      promptText = `Anime/manga character reference sheet (front view upper body, plain light gray background). Description: ${desc}. Style: ${style.prompt}. ${IMAGE_SAFETY_GUARD}`;
    }
    parts.push({ text: promptText });
    const data = await callGemini(state.imageModel, {
      contents: [{ parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
    }, isPhoto ? 'Photo-to-Anime' : isEdit ? 'Hero Edit' : 'Hero Text');
    const imgPart = (data?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
    if (!imgPart) throw new Error('No image returned by model.');
    // A new conversion or text hero starts with no changes; an edit adds to what is already there.
    const changes = isEdit ? mergeChanges(state.hero?.changes, now) : null;
    // The drawn placeholder shown while picking presets is not part of the version to restore.
    if (state.hero?.image) {
      const { originalImage, ...drawing } = state.hero;
      state.heroHistory = [...state.heroHistory, { ...drawing, isSvgPreview: false }].slice(-MAX_UNDO);
    }
    state.hero = {
      name,
      description: isEdit ? `${desc}; edited: ${editText}` : desc,
      image: `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`,
      originalImage: state.hero?.originalImage || null,
      keepRealistic: realistic,
      ...(changes ? { changes } : {}),
      sourceLabel: isPhoto ? 'Photo Match' : isEdit ? 'Customized' : 'Generated'
    };
    state.hero.image = await compressDataUrl(state.hero.image, 1024, 0.8);
    await persistHero();
    resetHeroPicks();
    renderHero();
    if (isPhoto || !isEdit) setHeroStep(2);
    return true;
  } catch (e) {
    addLog('error', 'Hero', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
    return false;
  } finally {
    hideLoaderOverlay();
    btn.replaceChildren(...label);
    btn.disabled = false;
  }
}
