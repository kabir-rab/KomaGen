import { addLog } from './logger';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export class RateLimitError extends Error {
  constructor(message, resetAtTimestamp, retryAfterSeconds, rawDetails) {
    super(message);
    this.name = 'RateLimitError';
    this.resetAt = resetAtTimestamp;
    this.retryAfterSeconds = retryAfterSeconds;
    this.rawDetails = rawDetails;
  }
}

function parseRetryInfo(response, bodyText) {
  let retrySeconds = null;
  const retryHeader = response.headers.get('retry-after');
  if (retryHeader && !Number.isNaN(Number(retryHeader))) {
    retrySeconds = Number(retryHeader);
  }
  try {
    const json = JSON.parse(bodyText);
    const details = json?.error?.details || [];
    for (const d of details) {
      if (d.retryDelay && typeof d.retryDelay === 'string') {
        const match = d.retryDelay.match(/([0-9.]+)s/);
        if (match) retrySeconds = Math.ceil(Number(match[1]));
      }
    }
  } catch (_) {}

  if (!retrySeconds) retrySeconds = 60; // Safe default cooldown estimate
  const resetAt = Date.now() + retrySeconds * 1000;
  return { retrySeconds, resetAt };
}

async function callGemini(model, apiKey, payload, actionName) {
  if (!apiKey) {
    const msg = 'No Gemini API key configured. Open Settings to paste your key or connect Google Sign-In.';
    addLog('error', 'GeminiClient', msg);
    throw new Error(msg);
  }

  const url = `${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  addLog('info', 'GeminiClient', `Starting ${actionName} (${model})`);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const text = await res.text();

  if (res.status === 429 || text.includes('RESOURCE_EXHAUSTED') || text.includes('quota')) {
    const { retrySeconds, resetAt } = parseRetryInfo(res, text);
    const resetDateStr = new Date(resetAt).toLocaleTimeString();
    const errMsg = `API rate limit / quota reached. Estimated reset at ${resetDateStr} (in ${retrySeconds}s).`;
    addLog('warn', 'RateLimit', errMsg, text);
    throw new RateLimitError(errMsg, resetAt, retrySeconds, text);
  }

  if (!res.ok) {
    addLog('error', 'GeminiClient', `${actionName} failed with HTTP ${res.status}`, text);
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 220)}`);
  }

  addLog('info', 'GeminiClient', `Completed ${actionName} successfully`);
  return JSON.parse(text);
}

/**
 * Generates or updates a Hero Character Sheet using Gemini Image Generation
 * Falls back gracefully if image model isn't enabled on the user's key.
 */
export async function generateHeroImage({ apiKey, prompt, stylePrompt, referenceImageBase64, editPrompt }) {
  const parts = [];

  if (referenceImageBase64) {
    const cleanB64 = referenceImageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: cleanB64
      }
    });
  }

  const fullPrompt = editPrompt
    ? `Keep the exact same anime character identity from the attached reference image. Apply ONLY this modification: "${editPrompt}". Maintain style: ${stylePrompt}. Clean neutral background, full upper-body character sheet.`
    : `Create a clean anime/manga character reference sheet (front view and 3/4 view, neutral standing pose, plain light gray background). Character description: ${prompt}. Art style: ${stylePrompt}.`;

  parts.push({ text: fullPrompt });

  const data = await callGemini(
    'gemini-2.0-flash-exp-image-generation',
    apiKey,
    {
      contents: [{ parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
    },
    editPrompt ? 'Edit Hero Character' : 'Generate Hero Character'
  );

  const candidates = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = candidates.find((p) => p.inlineData?.data);
  if (!imgPart) {
    addLog('warn', 'GeminiClient', 'No image returned in response payload', data);
    throw new Error('Model returned text only without an image. Check model availability for your API key.');
  }
  return `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
}

/**
 * Stage 1: Director - Builds structured JSON comic script with consistent characters
 */
export async function generateComicScript({ apiKey, storyPrompt, heroName, heroDescription, stylePrompt, genreDirective, pageCount, isRTL }) {
  const systemPrompt = `You are a professional manga director. Output STRICT JSON only (no markdown fences).
Create a ${pageCount}-page comic script starring "${heroName}" (${heroDescription}).
Style: ${stylePrompt}
Genre pacing & lighting: ${genreDirective}
Reading order: ${isRTL ? 'Japanese Right-to-Left (top-right panel first, moving left and down)' : 'Standard Left-to-Right (top-left panel first, moving right and down)'}.
Keep every character's visual appearance 100% locked across all pages.

Required JSON schema:
{
  "title": "Short Catchy Title",
  "characters": {
    "hero": "${heroName}: locked visual traits...",
    "supporting": ["Side character name: locked visual traits..."]
  },
  "pages": [
    {
      "page_number": 1,
      "layout": "3-panel dynamic manga layout",
      "panels": [
        { "panel": 1, "camera": "Wide shot", "action": "...", "dialogue": "..." }
      ]
    }
  ]
}`;

  const data = await callGemini(
    'gemini-2.0-flash',
    apiKey,
    {
      contents: [{ parts: [{ text: `${systemPrompt}\n\nStory idea: ${storyPrompt}` }] }],
      generationConfig: { responseMimeType: 'application/json' }
    },
    'Generate Comic Script (Stage 1)'
  );

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  try {
    return JSON.parse(rawText);
  } catch (e) {
    addLog('error', 'ScriptParser', 'Failed to parse JSON script from Gemini', rawText);
    throw new Error('Could not parse comic script JSON. See Error Console for raw output.');
  }
}

/**
 * Stage 2: Artist - Renders a single comic page while injecting the Hero Reference Sheet
 */
export async function generateComicPage({ apiKey, script, pageData, heroImageBase64, previousPageBase64, stylePrompt, genreDirective, isRTL }) {
  const parts = [];

  if (heroImageBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: heroImageBase64.replace(/^data:image\/[a-z]+;base64,/, '')
      }
    });
  }

  if (previousPageBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: previousPageBase64.replace(/^data:image\/[a-z]+;base64,/, '')
      }
    });
  }

  const panelInstructions = (pageData.panels || [])
    .map((p) => `Panel ${p.panel} (${p.camera}): ${p.action} ${p.dialogue ? `Speech bubble: "${p.dialogue}"` : '(silent)'}`)
    .join('\n');

  const prompt = `Draw manga comic Page ${pageData.page_number} of ${script.pages.length}.
CRITICAL CONSISTENCY: The main hero MUST look identical to the attached character reference sheet (same face, hair, outfit, proportions).
Characters: Hero = ${script.characters?.hero}. Supporting = ${(script.characters?.supporting || []).join('; ')}.
Style: ${stylePrompt}
Genre mood: ${genreDirective}
Reading flow: ${isRTL ? 'JAPANESE RIGHT-TO-LEFT panel and speech bubble order.' : 'LEFT-TO-RIGHT panel order.'}
Layout: ${pageData.layout}
Panels:
${panelInstructions}`;

  parts.push({ text: prompt });

  const data = await callGemini(
    'gemini-2.0-flash-exp-image-generation',
    apiKey,
    {
      contents: [{ parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
    },
    `Render Page ${pageData.page_number} (Stage 2)`
  );

  const candidates = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = candidates.find((p) => p.inlineData?.data);
  if (!imgPart) {
    throw new Error(`Page ${pageData.page_number} did not return image data.`);
  }
  return `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
}
