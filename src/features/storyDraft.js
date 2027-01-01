import { hideLoaderOverlay, showLoaderOverlay } from './loader.js';
import { TEXT_SAFETY_GUARD, cleanPromptForSafety, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { ART_STYLES, GENRES } from './config.js';
import { state } from './state.js';
import { callGemini } from './api.js';
import { addLog } from './console.js';
import { setStoryStep, updateComicGate } from './gates.js';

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
