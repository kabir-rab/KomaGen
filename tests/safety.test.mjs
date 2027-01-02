// The content word filter, run in plain Node (its browser-only imports are stripped).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = (await readFile(new URL('../src/features/safety.js', import.meta.url), 'utf8'))
  .replace(/^import .*$/gm, '');
const stubs = `const addLog = () => {};
const document = { getElementById: () => ({ classList: { add() {}, remove() {} } }) };\n`;
const { scanTextSafety, cleanPromptForSafety, SAFETY_TERMS } =
  await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(stubs + source)}`);

const flagged = (text) => scanTextSafety(text).flagged;

test('innocent text is left alone', () => {
  for (const text of [
    'Stitch visits Essex.', 'Mama Fox takes a bite.', 'The sun will shine.', 'She sang a song.',
    'The races extra round', 'A sextet from Sussex', 'Dickens wrote at the cocktail bar in Scunthorpe',
    'We began using our menu', 'He grasps ex parte notes', 'Bob lew off course', 'Pass, excellent!',
    'イエローのピエロ', 'ぱちんこ屋でヤクソク', 'グローバルな熱血ヒーロー', '裸足で走る',
    '커피와 피아노', '해피 피자', '그녀는 여성인 것 같아', '여행의 시발점', '피에로와 피의자'
  ]) {
    assert.deepEqual(scanTextSafety(text).matches, [], text);
    assert.equal(cleanPromptForSafety(text).cleaned, text);
  }
});

test('every listed term is still caught on its own and in a sentence', () => {
  for (const term of Object.values(SAFETY_TERMS).flat()) {
    assert.ok(flagged(term), term);
    assert.ok(flagged(`"${term.toUpperCase()}!"`), term);
  }
});

test('plurals, inflections and compounds are caught', () => {
  for (const word of ['bloodied', 'fucker', 'nudity', 'sexy', 'corpses', 'decapitated', 'bullshit', 'blow job', 'sangue', 'le sang']) {
    assert.ok(flagged(`a ${word} here`), word);
  }
});

test('simple obfuscation is caught', () => {
  for (const text of [
    'p.o.r.n', 'n u d e', 'f-u-c-k', 'p_o_r_n', 'po.rn', 's3x!', '$h1t', 'b1tch', 'n4ked', 'ｓｅｘ', 'po\u200Brn',
    'S E X', 'porn2', 'sex_scene', '这是porn吧', 'エロ本', 'セ ッ ク ス', '血まみれ', '피가 났다', '피투성이', '성인물', '개새끼야'
  ]) assert.ok(flagged(text), text);
});

test('only what is flagged is replaced', () => {
  const clean = (text) => cleanPromptForSafety(text).cleaned;
  assert.equal(clean('Essex has sex, S.E.X and s3x!'), 'Essex has [filtered], [filtered] and [filtered]!');
  assert.equal(clean('「ｓｅｘ」！ イエローとエロ'), '「[filtered]」！ イエローと[filtered]');
  assert.equal(clean('a n u d e statue'), 'a [filtered] statue');
  assert.equal(clean('bloody corpses'), '[filtered] [filtered]');
});
