import { watermark } from './watermark.js';
import { requestUploadConsent } from './uiEvents.js';
import { hasValidHeroName, updateComicGate } from './gates.js';
import { onHeroNameInput, sanitizeHeroName, showSafetyBanner } from './safety.js';
import { defaultHeroTraits, state, untouchedHeroTraits } from './state.js';
import { confirmAction } from './settings.js';
import { compressDataUrl, persistHero } from './storage.js';
import { addLog } from './console.js';
import { generateHero } from './generate.js';
import { clearHero } from './heroReset.js';

function showNameRequired() {
  const hint = document.getElementById('heroNameHint');
  if (hint) { hint.textContent = 'Please enter a character name.'; hint.classList.remove('hidden'); }
}

export function setHeroStep(n) {
  const target = Math.max(1, Math.min(5, Number(n) || 1));
  if (target > 1 && !hasValidHeroName()) {
    if (document.getElementById('heroName')?.value.trim()) onHeroNameInput();
    else showNameRequired();
    return;
  }
  state.heroStep = target;

  const labels = {
    1: 'Step 1 of 5 · Choose a Name',
    2: 'Step 2 of 5 · Creation Mode',
    3: state.heroCreationMode === 'photo' ? 'Step 3 of 5 · Upload Image' : 'Step 3 of 5 · Describe Hero',
    4: 'Step 4 of 5 · Customize & Iterate',
    5: 'Step 5 of 5 · Finalize'
  };
  const sub = document.getElementById('heroFlowSubtitle');
  if (sub) sub.textContent = labels[target] || labels[1];

  for (let i = 1; i <= 5; i++) {
    const panel = document.getElementById('hero-step-' + i);
    if (panel) panel.classList.toggle('hidden', i !== target);
    const dot = document.getElementById('heroDot' + i);
    if (dot) {
      dot.classList.toggle('active', i === target);
      dot.classList.toggle('done', i < target);
    }
  }

  const optA = document.getElementById('heroOptionAPanel');
  const optB = document.getElementById('heroOptionBPanel');
  if (optA && optB) {
    optA.classList.toggle('hidden', state.heroCreationMode !== 'photo');
    optB.classList.toggle('hidden', state.heroCreationMode === 'photo');
  }

  renderHero();
}

export async function resetHero() {
  const ok = await confirmAction('Start Over', 'Clear your current hero and restart the 5-step flow?', 'Start Over');
  if (!ok) return;
  await clearHero();
}

export function renderHero() {
  const mainImg = document.getElementById('heroPreviewImg');
  const svgEl = document.getElementById('heroSvgPreview');
  const ph = document.getElementById('heroPlaceholder');
  const nameWrap = document.getElementById('persistentHeroNameWrap');
  const nameEl = document.getElementById('persistentHeroName');
  const badge = document.getElementById('heroModeBadge');
  const convBtn = document.getElementById('convertPhotoBtn');
  const remBtn = document.getElementById('removeOrigBtn');

  const displayName = (document.getElementById('heroName')?.value || state.hero?.name || '').trim();
  if (nameEl) nameEl.textContent = displayName;
  if (nameWrap) nameWrap.classList.toggle('hidden', state.heroStep === 1);

  const hasRealImg = Boolean(state.hero?.image && !state.hero.image.startsWith('data:image/svg+xml'));
  const hasSvg = Boolean(state.heroHasGenerated && (!hasRealImg || state.hero?.isSvgPreview));

  if (hasRealImg && !state.hero?.isSvgPreview) {
    if (mainImg) { mainImg.src = state.hero.image; mainImg.classList.remove('hidden'); }
    if (svgEl) svgEl.classList.add('hidden');
    if (ph) ph.classList.add('hidden');
  } else if (hasSvg || (state.heroHasGenerated && svgEl)) {
    if (mainImg) mainImg.classList.add('hidden');
    if (svgEl) {
      svgEl.innerHTML = buildCharacterSVG(state.heroTraits, displayName);
      svgEl.classList.remove('hidden');
    }
    if (ph) ph.classList.add('hidden');
  } else {
    if (mainImg) mainImg.classList.add('hidden');
    if (svgEl) svgEl.classList.add('hidden');
    if (ph) ph.classList.remove('hidden');
  }

  if (badge) {
    if (state.hero?.sourceLabel) {
      badge.textContent = state.hero.sourceLabel;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // A hidden <img> must not keep holding a picture that has been removed.
  if (!hasRealImg) mainImg?.removeAttribute('src');
  if (!state.hero?.originalImage) document.getElementById('heroOrigPreviewImg')?.removeAttribute('src');

  const hasOrig = Boolean(state.hero?.originalImage);
  if (convBtn) convBtn.disabled = !hasOrig;
  if (remBtn) remBtn.classList.toggle('hidden', !hasOrig);
  document.getElementById('undoEditBtn')?.classList.toggle('hidden', !state.heroHistory.length);

  updateAvatarStageLayout();
  updateComicGate();
}

export function handleHeroUpload(e) {
  const file = e?.target?.files?.[0];
  if (!file || !file.type?.startsWith('image/')) return;
  const statusEl = document.getElementById('uploadStatusText');
  if (statusEl) statusEl.textContent = `Loaded: ${file.name} — ready to generate!`;
  const reader = new FileReader();
  reader.onload = async () => {
    const compressed = await compressDataUrl(reader.result, 1024, 0.9);
    const name = (document.getElementById('heroName')?.value || state.hero?.name || '').trim();
    state.hero = {
      name,
      description: document.getElementById('heroDesc')?.value || '',
      image: null,
      originalImage: compressed,
      sourceLabel: 'Photo Uploaded',
      isSvgPreview: true
    };
    state.heroCreationMode = 'photo';
    state.heroHasGenerated = false;
    await persistHero();
    renderHero();
    addLog('info', 'Upload', `Reference photo loaded into dual-frame left box.`);
  };
  reader.readAsDataURL(file);
}

export function buildCharacterSVG(traits, name) {
  const t = traits || state.heroTraits;
  const outfitColors = {
    techwear: ['#1E1B2E', '#7C5CFC', '#EF4444'],
    uniform: ['#1E293B', '#E2E8F0', '#3B82F6'],
    armor: ['#0F172A', '#38BDF8', '#A855F7'],
    cloak: ['#27272A', '#92400E', '#F59E0B']
  };
  const [c1, c2, c3] = outfitColors[t.outfit] || outfitColors.techwear;
  const hairBack = t.hairStyle === 'long'
    ? `<path d="M56 76 Q50 132 62 172 L138 172 Q150 132 144 76 Z" fill="${t.hairColor}" opacity="0.92"/>`
    : t.hairStyle === 'ponytail'
    ? `<path d="M128 56 Q168 62 160 132 Q142 110 132 78 Z" fill="${t.hairColor}"/>`
    : '';
  const hairFront = t.hairStyle === 'spiky'
    ? `<path d="M56 82 L64 42 L84 62 L100 30 L118 60 L138 40 L144 82 Q128 58 100 62 Q72 58 56 82 Z" fill="${t.hairColor}"/>`
    : `<path d="M56 86 Q60 40 100 38 Q140 40 144 86 Q128 62 100 68 Q72 62 56 86 Z" fill="${t.hairColor}"/>`;
  const bgGlow = ['#7C5CFC', '#3B82F6', '#A855F7', '#EC4899', '#10B981'][t.seed % 5];

  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
    <defs>
      <radialGradient id="hg" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${bgGlow}" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#0D0D11" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="200" height="200" fill="url(#hg)"/>
    ${hairBack}
    <!-- Body / Outfit -->
    <path d="M44 200 Q54 142 100 138 Q146 142 156 200 Z" fill="${c1}" stroke="${c2}" stroke-width="2.5"/>
    <path d="M84 140 L100 166 L116 140" fill="none" stroke="${c3}" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Neck & Head -->
    <rect x="88" y="118" width="24" height="26" rx="10" fill="${t.skinColor}"/>
    <ellipse cx="100" cy="92" rx="34" ry="38" fill="${t.skinColor}"/>
    <!-- Eyes -->
    <ellipse cx="86" cy="94" rx="5.5" ry="7" fill="#111827"/>
    <ellipse cx="114" cy="94" rx="5.5" ry="7" fill="#111827"/>
    <circle cx="88" cy="91" r="2" fill="#FFFFFF"/>
    <circle cx="116" cy="91" r="2" fill="#FFFFFF"/>
    <!-- Subtle Visor Accent -->
    <rect x="74" y="85" width="52" height="16" rx="6" fill="${c2}" fill-opacity="0.18" stroke="${c2}" stroke-width="1.5"/>
    <!-- Mouth -->
    <path d="M93 111 Q100 116 107 111" fill="none" stroke="#7C2D12" stroke-width="2.2" stroke-linecap="round"/>
    ${hairFront}
  </svg>`;
}

export function updateAvatarStageLayout() {
  const stage = document.getElementById('avatarStage');
  const boxOrig = document.getElementById('avatarBoxOrig');
  const origImg = document.getElementById('heroOrigPreviewImg');
  const origBadge = document.getElementById('origBoxBadge');
  if (!stage || !boxOrig) return;

  const isUploadMode = state.heroCreationMode === 'photo';
  const hasOrig = Boolean(state.hero?.originalImage);

  stage.classList.remove('mode-dual', 'mode-focused');

  if (isUploadMode && hasOrig && (state.heroStep === 3 || state.heroStep === 4 || state.heroStep === 5)) {
    boxOrig.classList.remove('is-hidden');
    if (origImg) {
      origImg.src = state.hero.originalImage;
      origImg.classList.remove('hidden');
    }
    if (origBadge) origBadge.classList.remove('hidden');
    if (state.heroHasGenerated || state.heroStep >= 4) {
      // Smooth CSS transition: Original shrinks to top-left badge; AI expands to center
      stage.classList.add('mode-focused');
    } else {
      // Side-by-side dual frame before first generation
      stage.classList.add('mode-dual');
    }
  } else {
    boxOrig.classList.add('is-hidden');
    if (origImg) origImg.classList.add('hidden');
    if (origBadge) origBadge.classList.add('hidden');
  }
}

export function confirmHeroNameAndNext() {
  const input = document.getElementById('heroName');
  const check = sanitizeHeroName(input?.value || '');
  if (check.flagged) {
    showSafetyBanner(check.reason);
    return;
  }
  const name = (input?.value || '').trim();
  if (!name) {
    showNameRequired();
    return;
  }
  if (!state.hero) state.hero = { name, description: '', image: null, originalImage: null, sourceLabel: '' };
  else state.hero.name = name;
  persistHero();
  setHeroStep(2);
}

export function chooseHeroMode(mode) {
  state.heroCreationMode = mode === 'photo' ? 'photo' : 'text';
  state.heroHasGenerated = false;
  setHeroStep(3);
}

export function handleHeroDrop(ev) {
  ev.preventDefault();
  ev.currentTarget.classList.remove('border-[#7C5CFC]');
  const file = ev.dataTransfer?.files?.[0];
  if (!file) return;
  requestUploadConsent(() => handleHeroUpload({ target: { files: [file] } }));
}

export const HAIR_STYLE_LABELS = {
  bob: 'bob-cut hair',
  spiky: 'spiky shonen hair',
  long: 'long flowing hair',
  ponytail: 'high ponytail'
};

export const HAIR_COLOR_LABELS = {
  '#E2E8F0': 'silver',
  '#EF4444': 'crimson red',
  '#3B82F6': 'cobalt blue',
  '#A855F7': 'violet purple',
  '#18181B': 'obsidian black',
  '#F59E0B': 'amber gold'
};

export const SKIN_COLOR_LABELS = {
  '#FDE2D2': 'porcelain fair skin',
  '#F1C29B': 'warm light skin',
  '#D99B6C': 'tan skin',
  '#B57449': 'bronze skin',
  '#7D4B2B': 'deep brown skin'
};

export const OUTFIT_LABELS = {
  techwear: 'dark techwear jacket',
  uniform: 'academy uniform',
  armor: 'neon armor',
  cloak: 'wanderer cloak'
};

/** The presets picked since the last successful generation, as words. */
export function pickedChanges() {
  const t = state.heroTraits || {};
  const touched = state.heroTraitsTouched || {};
  const picked = {};
  if (touched.hairStyle) picked.hairStyle = HAIR_STYLE_LABELS[t.hairStyle];
  if (touched.hairColor) picked.hairColor = HAIR_COLOR_LABELS[t.hairColor];
  if (touched.skinColor) picked.skin = SKIN_COLOR_LABELS[t.skinColor];
  if (touched.outfit) picked.outfit = OUTFIT_LABELS[t.outfit];
  return picked;
}

export function buildPresetPromptSummary() {
  const p = pickedChanges();
  return [
    p.hairStyle && `hairstyle: ${p.hairStyle}`,
    p.hairColor && `hair colour: ${p.hairColor}`,
    p.skin && `skin: ${p.skin}`,
    p.outfit && `outfit: ${p.outfit}`,
  ].filter(Boolean).join(', ');
}

/** Forgets the picks and typed tweak, so they are not sent again with a later edit. */
export function resetHeroPicks() {
  state.heroTraitsTouched = untouchedHeroTraits();
  state.heroCustomExtra = '';
  const box = document.getElementById('heroEditPrompt');
  if (box) { box.value = ''; delete box.dataset.lastPreset; }
  for (const id of ['custHairStyle', 'custOutfit']) {
    const el = document.getElementById(id);
    if (el) el.value = '';
  }
  for (const id of ['hairColorSwatches', 'skinColorSwatches']) {
    document.getElementById(id)?.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
  }
}

export function syncPresetIntoPromptBox() {
  const el = document.getElementById('heroEditPrompt');
  if (!el) return;
  const presetText = buildPresetPromptSummary();
  const userExtra = (state.heroCustomExtra || '').trim();
  const combined = [presetText, userExtra].filter(Boolean).join('; ');
  el.value = combined;
  el.dataset.lastPreset = presetText;
}

export function onHeroEditPromptInput() {
  const el = document.getElementById('heroEditPrompt');
  if (!el) return;
  const presetText = buildPresetPromptSummary();
  const val = el.value.trim();
  if (!presetText) {
    state.heroCustomExtra = val;
  } else if (val.startsWith(presetText)) {
    state.heroCustomExtra = val.slice(presetText.length).replace(/^[;,\s]+/, '');
  } else {
    // User edited the box directly — preserve their full text as custom input
    state.heroCustomExtra = val;
  }
}

export function updateHeroTrait(key, val, btnEl) {
  // An empty value is the "Keep current" option.
  state.heroTraits[key] = val || defaultHeroTraits()[key];
  if (!state.heroTraitsTouched) state.heroTraitsTouched = {};
  state.heroTraitsTouched[key] = Boolean(val);
  if (btnEl && btnEl.parentElement) {
    btnEl.parentElement.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
  // Always populate/update the prompt box with the combined preset + custom text
  syncPresetIntoPromptBox();
  // Without a key the drawn preview stands in for a picture; with one, the real picture stays.
  if (state.heroHasGenerated && !state.apiKey) {
    state.hero.isSvgPreview = true;
    renderHero();
  }
}

export async function runHeroGeneration(mode) {
  // If user has an API key configured, use the real Gemini generation flow
  if (state.apiKey) {
    if (mode === 'photo' && !state.hero?.originalImage) return;
    // Stay on this step if generation failed.
    if (!(await generateHero(mode))) return;
    state.heroHasGenerated = true;
    if (state.hero) state.hero.isSvgPreview = false;
    setHeroStep(4);
    return;
  }

  // Prototype simulation: brief loading spinner + dynamic SVG avatar + smooth dual->focused transition
  const spinner = document.getElementById('avatarGenSpinner');
  const btn = mode === 'photo' ? document.getElementById('convertPhotoBtn')
    : mode === 'edit' ? document.getElementById('applyEditBtn')
    : document.getElementById('genHeroBtn');
  if (spinner) spinner.classList.remove('hidden');
  if (btn) btn.disabled = true;

  await new Promise(r => setTimeout(r, 850));

  state.heroTraits.seed = (state.heroTraits.seed || 0) + 1;
  const name = (document.getElementById('heroName')?.value || state.hero?.name || '').trim();
  const svgStr = buildCharacterSVG(state.heroTraits, name);
  const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgStr)));
  state.hero = {
    ...(state.hero || {}),
    name,
    description: document.getElementById('heroDesc')?.value || '',
    image: svgDataUrl,
    sourceLabel: mode === 'photo' ? 'Photo Match' : mode === 'edit' ? 'Updated' : 'Generated',
    isSvgPreview: true
  };
  state.heroHasGenerated = true;
  await persistHero();

  if (spinner) spinner.classList.add('hidden');
  if (btn) btn.disabled = false;

  if (state.heroStep === 3) setHeroStep(4);
  else renderHero();
  addLog('info', 'HeroStudio', `Generated prototype preview (${mode}).`);
}

export async function downloadHeroCard() {
  const name = (state.hero?.name || 'hero').replace(/\s+/g, '_').toLowerCase();
  const src = state.hero?.image;
  if (!src) return;
  const a = document.createElement('a');
  a.href = await watermark(src, 'image/png');
  a.download = `${name}_komagen_character.png`;
  a.click();
}
