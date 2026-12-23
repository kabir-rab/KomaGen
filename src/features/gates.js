import * as lucide from '../lib/icons.js';
import { state } from './state.js';
import { addLog } from './console.js';
import { scanTextSafety } from './safety.js';
import { renderScenePreview } from './comic.js';

export function hasHeroBase() {
  return Boolean(state.hero?.image);
}

export function syncDraftFromInputs() {
  const titleEl = document.getElementById('draftTitleInput');
  const synEl = document.getElementById('draftSynopsisInput');
  if (state.draftScript) {
    if (titleEl && titleEl.value.trim()) state.draftScript.title = titleEl.value.trim();
    if (synEl && synEl.value.trim()) state.draftScript.synopsis = synEl.value.trim();
  }
}

export function hasStoryDraft() {
  syncDraftFromInputs();
  if (!state.draftScript) return false;
  if (Array.isArray(state.draftScript.pages) && state.draftScript.pages.length > 0) return true;
  const hasTitle = Boolean((state.draftScript.title || '').trim());
  const hasSyn = Boolean((state.draftScript.synopsis || '').trim());
  return hasTitle && hasSyn;
}

export function ensureDraftPages() {
  syncDraftFromInputs();
  if (!state.draftScript) return false;
  if (!Array.isArray(state.draftScript.pages) || state.draftScript.pages.length === 0) {
    const count = Math.max(1, Math.min(4, Number(state.pageCount) || 2));
    const syn = (state.draftScript.synopsis || document.getElementById('storyPrompt')?.value || 'Hero adventure').trim();
    state.draftScript.pages = Array.from({ length: count }, (_, idx) => ({
      page_number: idx + 1,
      layout: 'Dynamic manga layout',
      panels: [{
        panel: 1,
        camera: idx === 0 ? 'Wide establishing shot' : 'Dynamic close-up',
        action: `${syn} (Page ${idx + 1})`,
        dialogue: ''
      }]
    }));
    addLog('warn', 'StoryFlow', `Rebuilt ${count} placeholder page scripts from your draft so comic generation can proceed.`);
  }
  return true;
}

export function updateComicGate() {
  const btn = document.getElementById('genComicBtn');
  const note = document.getElementById('comicGateNote');
  const text = document.getElementById('comicGateText');
  if (!btn || !note) return;
  const heroReady = hasHeroBase();
  const storyReady = hasStoryDraft();
  const canGenerate = heroReady && storyReady;
  btn.disabled = !canGenerate;
  if (!canGenerate) {
    const missing = [];
    if (!heroReady) missing.push('Hero character');
    if (!storyReady) missing.push('Story draft');
    if (text) text.textContent = `Complete ${missing.join(' & ')} before generating the comic output.`;
    note.classList.remove('hidden');
  } else {
    note.classList.add('hidden');
  }
}

export function hasValidHeroName() {
  const raw = (document.getElementById('heroName')?.value || '').trim();
  if (!raw) return false;
  return !scanTextSafety(raw).flagged;
}

export function canUnlockHeroStep2() {
  return hasHeroBase() && hasValidHeroName();
}

export function syncHeroStepLocks() {
  const unlocked = canUnlockHeroStep2();
  const active = unlocked ? state.heroStep : 1;
  state.heroStep = active;

  const subtitles = {
    1: unlocked ? 'Step 1 of 3: Base ready — continue to Customize or Confirm.' : 'Step 1 of 3: Lock a safe name and create your hero base.',
    2: 'Step 2 of 3: Optional tweaks (face locked).',
    3: 'Step 3 of 3: Hero locked and ready for Story Studio.'
  };
  const subEl = document.getElementById('heroFlowSubtitle');
  if (subEl) subEl.textContent = subtitles[active] || subtitles[1];

  const gateMsg = document.getElementById('step1GateMsg');
  if (gateMsg) {
    if (!hasValidHeroName()) {
      gateMsg.textContent = 'Enter a safe hero name first.';
      gateMsg.className = 'text-[11px] text-rose-300';
    } else if (!hasHeroBase()) {
      gateMsg.textContent = 'Generate or convert your hero base to unlock Step 2.';
      gateMsg.className = 'text-[11px] text-amber-300';
    } else {
      gateMsg.textContent = 'Base verified — Step 2 & 3 unlocked.';
      gateMsg.className = 'text-[11px] text-emerald-400';
    }
  }

  const step1Next = document.getElementById('step1NextBtn');
  const step2Next = document.getElementById('step2NextBtn');
  const quickCreate = document.getElementById('heroQuickCreateBtn');
  if (step1Next) step1Next.disabled = !unlocked;
  if (step2Next) step2Next.disabled = !unlocked;
  if (quickCreate) quickCreate.disabled = !unlocked;

  [1, 2, 3].forEach(i => {
    const panel = document.getElementById('hero-step-' + i);
    const btn = document.getElementById('heroStepBtn' + i);
    const isAllowed = i === 1 || unlocked;
    if (panel) panel.classList.toggle('hidden', i !== active);
    if (btn) {
      btn.disabled = !isAllowed;
      btn.className = i === active
        ? 'py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white'
        : !isAllowed
        ? 'py-2 rounded-lg font-medium transition text-zinc-600 opacity-50 cursor-not-allowed'
        : 'py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white';
    }
  });
}

export function setStoryStep(n) {
  if (n > 1 && !state.draftScript) {
    addLog('warn', 'StoryFlow', 'Draft a storyline in Step 1 first.');
    updateComicGate();
    return;
  }
  syncDraftFromInputs();
  state.storyStep = n;
  [1, 2, 3].forEach(i => {
    document.getElementById('story-step-' + i).classList.toggle('hidden', i !== n);
    const btn = document.getElementById('storyStepBtn' + i);
    btn.className = i === n
      ? 'py-2 rounded-lg font-medium transition bg-[#7C5CFC] text-white'
      : 'py-2 rounded-lg font-medium transition text-zinc-400 hover:text-white';
  });
  if (n === 3) renderScenePreview();
  updateComicGate();
}

export function refreshIcons() {
  if (lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
}
