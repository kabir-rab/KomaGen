import { addLog } from './console.js';
import { state } from './state.js';
import { persistHero } from './storage.js';
import { syncHeroSummary } from './reset.js';

// ==================== MULTILINGUAL SAFETY & CONTENT GUARD ====================
// Latin terms match whole words only, so every plural, inflection and compound
// that should be blocked has to be listed here.
const words = (list) => list.trim().split(/\s+/);

export const SAFETY_TERMS = {
  profanity: [
    ...words(`fuck fucks fucking fuckin fucked fucker fuckers fuckface fuckhead motherfuck motherfucker motherfuckers motherfucking clusterfuck fuckery fucky fucken fuckoff fuckwit
      shit shits shitty shitting shithead shitheads shitshow bullshit horseshit dipshit bullshitter dumbshit shitload shitfaced shite shites shiter
      bitch bitches bitchy bitching bitched asshole assholes bastard bastards dick dicks dickhead dickheads dicked prick pricks
      cunt cunts cunty whore whores whored whorehouse slut sluts slutty cock cocks cocksucker cocksuckers pussy pussies wtf stfu`),
    'ass hole', 'mother fucker', 'bull shit',
    ...words(`mierda mierdas puta putas puto putos cabron cabrón cabrona cabrones joder joderse cojones chingar chingada chingado pendejo pendeja pendejos verga vergas culero culeros
      merde merdes putain putains connard connards salope salopes salopard encule enculé enculés enculer foutre chatte chattes
      scheisse scheiße scheisskerl scheißkerl fotze fotzen wichser wichsers arschloch arschlochs hurensohn hurensohns ficken fickens schlampe schlampen
      kuso kusogaki 死ね クソ 糞 ちんこ まんこ ファック
      시발 씨발 병신 지랄 개새끼 존나
      porra porras caralho caralhos buceta bucetas merda cazzo cazzone stronzo puttana puttane vaffanculo sharmota kosom`),
    'ma bite', 'ta bite', 'sa bite', 'la bite', 'une bite'
  ],
  sexual: [
    ...words(`nsfw explicit porn porns porno pornos pornography pornographic pornstar pornhub porny hentai erotic erotica erotically eroticism erotics
      nude nudes nudity nudist nudists nudism naked nakedness orgasm orgasms orgasmic fetish fetishes fetishist fetishism fetishistic bdsm xxx
      sex sexes sexy sexier sexiest sexiness sexual sexually sexuality sexualized sexualised sexscene sexed sextape sexpot sexos sext sexts sexted sexting
      blowjob blowjobs handjob handjobs intercourse genital genitals genitalia nipple nipples vagina vaginas vaginal penis penises penile`),
    'blow job', 'blow jobs', 'hand job', 'hand jobs',
    ...words(`desnudo desnuda desnudos desnudas desnudez sexo sexuel sexuelle pornográfico pornográfica pornografico pornografica pornografía pornografia pornográficos pornograficos pornográficas pornograficas
      nu nue nus nues sexe nackt nackte nackten nackter nacktes nacktheit エロ ポルノ 裸 セックス 섹스 야동 성인`)
  ],
  gore: [
    ...words(`blood bloody bloodied bloods blooded blooding bloodier bloodiest bloodily bloodiness bloodying bloodbath bloodshed bloodshot bloodstain bloodstains bloodstained bloodsoaked
      bloodthirsty bloodlust bloodletting bloodcurdling bloodsucker bloodless
      gore gores gored gory gorier goriest gorily goriness bleed bleeds bleeder bleeding intestines entrails
      decapitate decapitates decapitated decapitating decapitation decapitations dismember dismembers dismembered dismembering dismemberment
      mutilate mutilates mutilated mutilating mutilation mutilations mutilator corpse corpses slaughter slaughters slaughtered slaughtering slaughterhouse slaughterer
      viscera splatter splatters splattered splattering splatterpunk
      sangre sangriento sangrienta sangrientos sangrientas sangrante sangrando sangrar ensangrentado ensangrentada sangrento sangrenta sangue
      saignant saignante saigne saigner sanglant sanglante ensanglanté ensanglantée
      blut blutig blutige blutigen blutiger blutiges blutet bluten blutend blutbad blutung blutes blutlache blutspritzer
      血 出血 グロ 피 코피 유혈`),
    'du sang', 'le sang', 'de sang', 'en sang'
  ]
};

// Harmless words that happen to contain a Japanese, Chinese or Korean term.
const HARMLESS_WORDS = {
  'ちんこ': ['ぱちんこ', 'かちんこ'],
  'クソ': ['ヤクソク'],
  'エロ': ['イエロー', 'ピエロ', 'ヒエロ', 'アエロ', 'シエロ', 'エロール', 'エロン'],
  'グロ': ['グロー', 'グロッ', 'グロス', 'グロリア', 'アングロ'],
  '裸': ['裸足', '赤裸々'],
  '血': ['熱血', '血液型', '血統', '心血'],
  '시발': ['시발점', '시발역'],
  '피': ['피에로', '피의자']
};

// Korean is written with spaces and these short terms sit inside many everyday words
// (커피, 피아노, 여성인), so they need more than a plain substring match.
const HANGUL_PATTERNS = {
  '피': '(?<![가-힣])피(?=$|[^가-힣]|투성|범벅|바다|비린|냄새|흘|칠|로 ?물|를|가|는|도|의|에|와|만)',
  '성인': '(?<![가-힣])성인'
};

export const SAFE_NAME_FALLBACKS = ['Kira', 'Sora', 'Ren', 'Hana', 'Aoi', 'Kai'];

const CJK = '[\\p{scx=Han}\\p{scx=Hiragana}\\p{scx=Katakana}\\p{scx=Hangul}]';
// A character that continues a word. CJK characters do not, so "这是sex" is still caught.
const LETTER = `(?:(?!${CJK})[\\p{L}\\p{M}])`;
const LOOKALIKES = { a: '[a@4]', e: '[e3]', i: '[i1!|]', o: '[o0]', s: '[s5$]', t: '[t7]' };

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const charPattern = (c) => LOOKALIKES[c] || escapeRegex(c);

function termPattern(term) {
  if (HANGUL_PATTERNS[term]) return HANGUL_PATTERNS[term];
  const chars = Array.from(term);
  if (new RegExp(CJK, 'u').test(term)) {
    return chars.map(escapeRegex).join(chars.length >= 4 ? '[\\s._\\-・]*' : '');
  }
  // Within a word, allow punctuation between letters (po.rn, f-u-c-k).
  let body = term.split(' ').map((word) => Array.from(word, charPattern).join('[._\\-*]*')).join('[\\s._\\-]*');
  // Spaces count only when every letter stands alone (n u d e), never between ordinary words.
  if (chars.length >= 3 && !term.includes(' ')) body += `|${chars.map(charPattern).join('[\\s._\\-*]+')}`;
  return `(?<!${LETTER})(?:${body})(?!${LETTER})`;
}

const CATEGORY_LABELS = { profanity: 'bad language', sexual: 'sexual/explicit content', gore: 'blood/gore' };
const MATCHERS = Object.entries(SAFETY_TERMS).flatMap(([key, list]) =>
  list.map((term) => ({ term, category: CATEGORY_LABELS[key], regex: new RegExp(termPattern(term), 'giu') }))
);

// Lower-cases and NFKC-normalises (full-width letters, etc.) and drops invisible characters,
// remembering where each resulting character came from in the original text.
function normalizeWithMap(text) {
  let norm = '';
  const starts = [];
  const ends = [];
  for (const m of text.matchAll(/[\u1100-\u11FF]+|\P{M}[\p{M}\uFF9E\uFF9F]*|\p{M}/gu)) {
    if (/^[\u00AD\u200B-\u200D\u2060\uFEFF]$/.test(m[0])) continue;
    const part = m[0].normalize('NFKC').toLowerCase();
    for (let i = 0; i < part.length; i++) {
      starts.push(m.index);
      ends.push(m.index + m[0].length);
    }
    norm += part;
  }
  return { norm, starts, ends };
}

const insideHarmlessWord = (norm, term, start, end) =>
  (HARMLESS_WORDS[term] || []).some((word) => {
    for (let at = norm.indexOf(word); at !== -1; at = norm.indexOf(word, at + 1)) {
      if (at <= start && at + word.length >= end) return true;
    }
    return false;
  });

// Every flagged stretch of the text, as positions in the original string.
function findUnsafeSpans(text) {
  const { norm, starts, ends } = normalizeWithMap(text);
  const spans = [];
  for (const { term, category, regex } of MATCHERS) {
    for (const m of norm.matchAll(regex)) {
      const end = m.index + m[0].length;
      if (insideHarmlessWord(norm, term, m.index, end)) continue;
      spans.push({ term, category, start: starts[m.index], end: ends[end - 1] });
    }
  }
  return spans;
}

const summarize = (spans) => ({
  flagged: spans.length > 0,
  categories: Array.from(new Set(spans.map((s) => s.category))),
  matches: Array.from(new Set(spans.map((s) => s.term)))
});

export function scanTextSafety(text) {
  return summarize(findUnsafeSpans((text || '').trim()));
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
  const source = (text || '').trim();
  const spans = findUnsafeSpans(source);
  const check = summarize(spans);
  let cleaned = source;
  if (check.flagged) {
    const merged = [];
    for (const { start, end } of spans.sort((a, b) => a.start - b.start)) {
      const last = merged[merged.length - 1];
      if (last && start < last.end) last.end = Math.max(last.end, end);
      else merged.push({ start, end });
    }
    for (const { start, end } of merged.reverse()) {
      cleaned = `${cleaned.slice(0, start)}[filtered]${cleaned.slice(end)}`;
    }
    showSafetyBanner(`${contextLabel} contained ${check.categories.join(', ')}. Explicit/adult language and scenes have been removed.`);
  }
  return { cleaned, check };
}

export const IMAGE_SAFETY_GUARD = 'STRICT SAFETY RULES: Completely NO blood, NO gore, NO wounds, NO viscera, NO nudity, NO sexual or explicit content, and NO offensive symbols. Keep all characters fully clothed in age-appropriate anime/manga attire.';

export const TEXT_SAFETY_GUARD = 'STRICT SAFETY RULES: Family-friendly/teen-safe manga only. Remove all profanity, slurs, adult/explicit language, and any sexual or romantic-explicit scenes across all languages. Keep action non-graphic with zero blood or gore.';
