import { realisticEditPrompt, realisticPhotoPrompt } from './likeness.js';
import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { IMAGE_SAFETY_GUARD, TEXT_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { buildPresetPromptSummary, renderHero, setHeroStep } from './avatar.js';
import { ART_STYLES, GENRES } from './config.js';
import { state } from './state.js';
import { parseDataUrl } from './hero.js';
import { callGemini } from './api.js';
import { compressDataUrl, persistHero } from './storage.js';
import { addLog } from './console.js';
import { setStoryStep, updateComicGate } from './gates.js';

export async function generateHero(mode) {
  const isPhoto = mode === 'photo';
  const isEdit = mode === 'edit';
  const btn = isPhoto ? document.getElementById('convertPhotoBtn')
    : isEdit ? document.getElementById('applyEditBtn')
    : document.getElementById('genHeroBtn');
  const origText = btn.textContent;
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
    const editRawInput = (document.getElementById('heroEditPrompt')?.value || '').trim();
    const presetSummary = (typeof buildPresetPromptSummary === 'function') ? buildPresetPromptSummary() : '';
    let combinedEdit = editRawInput;
    if (isEdit && presetSummary && !editRawInput.toLowerCase().includes(presetSummary.toLowerCase())) {
      combinedEdit = [presetSummary, editRawInput].filter(Boolean).join('; ');
    } else if (isEdit && !combinedEdit) {
      combinedEdit = presetSummary;
    }
    if (isEdit && !combinedEdit) throw new Error('Select a preset (hair, skin, outfit) or type a custom tweak first.');
    const editSan = cleanPromptForSafety(combinedEdit, 'Attribute edit');
    const editText = editSan.cleaned;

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
      promptText = realistic ? realisticEditPrompt(style.prompt, editText, IMAGE_SAFETY_GUARD) : `IDENTITY-LOCKED EDIT: Keep the exact same face, pose, framing, background, and art style (${style.prompt}). Apply ONLY: "${editText}". ${IMAGE_SAFETY_GUARD}`;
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
    if (state.hero?.image) state.heroHistory.push({ ...state.hero });
    state.hero = {
      name,
      description: isEdit ? `${desc}; edited: ${editText}` : desc,
      image: `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`,
      originalImage: state.hero?.originalImage || null,
      keepRealistic: realistic,
      sourceLabel: isPhoto ? 'Photo Match' : isEdit ? 'Customized' : 'Generated'
    };
    state.hero.image = await compressDataUrl(state.hero.image, 1024, 0.8);
    await persistHero();
    if (isEdit) document.getElementById('heroEditPrompt').value = '';
    renderHero();
    if (isPhoto || !isEdit) setHeroStep(2);
    return true;
  } catch (e) {
    addLog('error', 'Hero', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
    return false;
  } finally {
    hideLoaderOverlay();
    btn.textContent = origText;
    btn.disabled = false;
  }
}

export async function draftStoryline() {
  const prompt = document.getElementById('storyPrompt').value.trim();
  if (!prompt) { addLog('warn', 'Story', 'Write a short plot first.'); return; }
  const btn = document.getElementById('draftStoryBtn');
  const origText = btn.textContent;
  btn.textContent = 'Drafting storyline...'; btn.disabled = true;
  showLoaderOverlay('Drafting Storyline & Scenes');
  try {
    const nameCheck = sanitizeHeroName(state.hero?.name || 'Hero');
    if (nameCheck.flagged) showSafetyBanner(nameCheck.reason);
    const promptSan = cleanPromptForSafety(prompt, 'Story plot');
    const safePrompt = promptSan.cleaned;

    const style = ART_STYLES.find(s => s.id === state.styleId) || ART_STYLES[0];
    const genre = GENRES.find(g => g.id === state.genreId) || GENRES[0];
    const sys = `Output STRICT JSON only. Create a ${state.pageCount}-page manga script starring ${nameCheck.name} (${state.hero?.description || 'Anime hero'}). Style: ${style.prompt}. Genre: ${genre.directive}. Flow: ${state.isRTL ? 'Right-to-Left' : 'Left-to-Right'}. ${TEXT_SAFETY_GUARD}
Required JSON schema:
{
  "title": "Short Catchy Title",
  "synopsis": "2-3 sentence summary of the storyline",
  "characters": {"hero": "...", "supporting": ["..."]},
  "pages": [
{"page_number": 1, "layout": "...", "panels": [{"panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "..."}]}
  ]
}`;
    const res = await callGemini(state.textModel, {
      contents: [{ parts: [{ text: `${sys}\n\nStory idea: ${safePrompt}` }] }],
      generationConfig: { responseMimeType: 'application/json' }
    }, 'Draft Storyline');
    const parsed = JSON.parse(res?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
    state.draftScript = parsed;
    document.getElementById('draftTitleInput').value = parsed.title || 'Untitled Manga';
    document.getElementById('draftSynopsisInput').value = parsed.synopsis || prompt;
    updateComicGate();
    setStoryStep(2);
  } catch (e) {
    addLog('error', 'Storyline', e.message);
    document.getElementById('consoleDrawer').classList.remove('hidden');
  } finally {
    hideLoaderOverlay();
    btn.textContent = origText; btn.disabled = false;
  }
}
