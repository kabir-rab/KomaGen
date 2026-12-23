import { addLog } from './console.js';
import { state } from './state.js';
import { persistHero } from './storage.js';
import { syncHeroSummary } from './reset.js';
import { syncHeroStepLocks } from './gates.js';

export // ==================== MULTILINGUAL SAFETY & CONTENT GUARD ====================
const SAFETY_TERMS = {
  profanity: [
    'fuck','fucking','fucked','shit','bitch','asshole','bastard','dick','prick','cunt','whore','slut','cock','pussy','wtf','stfu',
    'mierda','puta','puto','cabron','cabrón','joder','cojones','chingar','pendejo','verga','culero',
    'merde','putain','connard','salope','encule','enculé','foutre','bite','chatte',
    'scheisse','scheiße','fotze','wichser','arschloch','hurensohn','ficken','schlampe',
    'kuso','shine','死ね','クソ','糞','ちんこ','まんこ','ファック',
    '시발','씨발','병신','지랄','개새끼','존나',
    'porra','caralho','buceta','merda','cazzo','stronzo','puttana','vaffanculo','sharmota','kosom'
  ],
  sexual: [
    'nsfw','explicit','porn','porno','hentai','erotic','erotica','nude','nudes','naked','orgasm','fetish','bdsm','xxx','sex','sexual','sext','blowjob','handjob','intercourse','genitals','nipple','nipples','vagina','penis',
    'desnudo','sexo','pornográfico','nu','sexe','nackt','エロ','ポルノ','裸','セックス','섹스','야동','성인'
  ],
  gore: [
    'blood','bloody','gore','gory','bleeding','bleed','intestines','entrails','decapitate','decapitation','dismember','mutilate','corpse','slaughter','viscera','splatter',
    'sangre','sangriento','sang','saignant','blut','blutig','血','出血','グロ','피','유혈'
  ]
};

export const SAFE_NAME_FALLBACKS = ['Kira', 'Sora', 'Ren', 'Hana', 'Aoi', 'Kai'];

export function normalizeForSafety(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[@4]/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/5|\$/g, 's')
    .replace(/7/g, 't')
    .replace(/[_\-.]+/g, ' ');
}

export function scanTextSafety(text) {
  const raw = (text || '').trim();
  if (!raw) return { flagged: false, categories: [], matches: [] };
  const norm = normalizeForSafety(raw);
  const compact = norm.replace(/[^\p{L}\p{N}]+/gu, '');
  const categories = new Set();
  const matches = [];

  const checkList = (list, cat) => {
    for (const term of list) {
      const tNorm = normalizeForSafety(term).replace(/[^\p{L}\p{N}]+/gu, '');
      if (!tNorm) continue;
      const wordRegex = new RegExp(`(^|[^\p{L}\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\p{L}\p{N}]|$)`, 'iu');
      if (wordRegex.test(raw) || wordRegex.test(norm) || (tNorm.length >= 4 && compact.includes(tNorm))) {
        categories.add(cat);
        matches.push(term);
      }
    }
  };

  checkList(SAFETY_TERMS.profanity, 'bad language');
  checkList(SAFETY_TERMS.sexual, 'sexual/explicit content');
  checkList(SAFETY_TERMS.gore, 'blood/gore');

  return {
    flagged: categories.size > 0,
    categories: Array.from(categories),
    matches: Array.from(new Set(matches))
  };
}

export function showSafetyBanner(msg) {
  const el = document.getElementById('safetyBanner');
  document.getElementById('safetyText').textContent = msg;
  el.classList.remove('hidden');
  addLog('warn', 'Safety', msg);
}

export function dismissSafetyBanner() {
  document.getElementById('safetyBanner').classList.add('hidden');
}

export function sanitizeHeroName(rawName) {
  const trimmed = (rawName || '').trim();
  const check = scanTextSafety(trimmed);
  if (!trimmed || check.flagged) {
    const idx = Math.abs(trimmed.length) % SAFE_NAME_FALLBACKS.length;
    const safeName = SAFE_NAME_FALLBACKS[idx];
    return {
      name: safeName,
      flagged: check.flagged,
      reason: check.flagged ? `Blocked unsafe character name (${check.categories.join(', ')}). Replaced with "${safeName}".` : ''
    };
  }
  const cleaned = trimmed.replace(/[<>]/g, '').slice(0, 32);
  return { name: cleaned || 'Kira', flagged: false, reason: '' };
}

export async function applyHeroName() {
  const input = document.getElementById('heroName');
  const status = document.getElementById('heroNameStatus');
  const hint = document.getElementById('heroNameHint');
  const raw = (input?.value || '').trim();
  if (!raw) {
    status.textContent = 'Name required';
    status.className = 'text-[10px] text-rose-400 font-semibold';
    hint.textContent = 'Please enter a hero name before applying.';
    hint.classList.remove('hidden');
    addLog('warn', 'HeroName', 'Rejected empty hero name.');
    return;
  }
  const check = scanTextSafety(raw);
  if (check.flagged) {
    status.textContent = 'Flagged';
    status.className = 'text-[10px] text-rose-400 font-semibold';
    hint.textContent = `Unsafe name (${check.categories.join(', ')}). Preview pane was not updated.`;
    hint.classList.remove('hidden');
    showSafetyBanner(`Hero name "${raw}" was blocked (${check.categories.join(', ')}). Please choose a safe name.`);
    return;
  }
  const cleaned = raw.replace(/[<>]/g, '').slice(0, 32);
  input.value = cleaned;
  status.textContent = 'Safe name applied';
  status.className = 'text-[10px] text-emerald-400 font-semibold';
  hint.classList.add('hidden');
  if (!state.hero) state.hero = { name: cleaned, description: '', image: null, originalImage: null, sourceLabel: 'Draft' };
  else state.hero.name = cleaned;
  await persistHero();
  document.getElementById('heroSummaryName').textContent = cleaned;
  document.getElementById('heroFinalName').textContent = cleaned;
  addLog('info', 'HeroName', `Applied safe hero name: "${cleaned}".`);
}

export function onHeroNameInput() {
  const input = document.getElementById('heroName');
  const status = document.getElementById('heroNameStatus');
  const hint = document.getElementById('heroNameHint');
  const check = scanTextSafety(input.value);
  if (check.flagged) {
    status.textContent = 'Flagged';
    status.className = 'text-[10px] text-rose-400 font-semibold';
    hint.textContent = `Name contains ${check.categories.join(', ')} in a detected language. It will be auto-replaced before generation.`;
    hint.classList.remove('hidden');
  } else {
    status.textContent = 'Safe name';
    status.className = 'text-[10px] text-emerald-400';
    hint.classList.add('hidden');
  }
  syncHeroSummary();
  syncHeroStepLocks();
}

export function checkStoryPromptLive() {
  const text = document.getElementById('storyPrompt').value;
  const note = document.getElementById('storySafetyNote');
  const check = scanTextSafety(text);
  if (check.flagged) {
    note.textContent = `Warning: Detected ${check.categories.join(', ')} in your prompt. Explicit/sexual scenes and bad language will be stripped, and images will avoid blood/gore.`;
    note.classList.remove('hidden');
  } else {
    note.classList.add('hidden');
  }
}

export function cleanPromptForSafety(text, contextLabel = 'Prompt') {
  const check = scanTextSafety(text);
  let cleaned = (text || '').trim();
  if (check.flagged) {
    for (const term of check.matches) {
      const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
      cleaned = cleaned.replace(rx, '[filtered]');
    }
    showSafetyBanner(`${contextLabel} contained ${check.categories.join(', ')}. Explicit/adult language and scenes have been removed.`);
  }
  return { cleaned, check };
}

export const IMAGE_SAFETY_GUARD = 'STRICT SAFETY RULES: Completely NO blood, NO gore, NO wounds, NO viscera, NO nudity, NO sexual or explicit content, and NO offensive symbols. Keep all characters fully clothed in age-appropriate anime/manga attire.';

export const TEXT_SAFETY_GUARD = 'STRICT SAFETY RULES: Family-friendly/teen-safe manga only. Remove all profanity, slurs, adult/explicit language, and any sexual or romantic-explicit scenes across all languages. Keep action non-graphic with zero blood or gore.';
