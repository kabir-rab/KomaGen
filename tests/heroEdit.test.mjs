import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, openApp, savedHero, unlock, wait } from './helpers/app.mjs';
import { realisticPageRule } from '../src/features/likeness.js';

const COLOUR_ONLY = 'change only the colour of the existing hair to crimson red; keep the same cut, length, hairline, parting, thinning areas and bald scalp; do not add any hair';
const text = (request) => JSON.parse(request).contents[0].parts.at(-1).text;

async function convert(page) {
  await page.click('#newProjectBtn');
  await page.fill('#heroName', 'Ren');
  await page.click('#step1NextBtn');
  await page.click('#modeOptA');
  await page.click('#heroDropzone');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('I agree, continue').click()]);
  await chooser.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await page.waitForSelector('#removeOrigBtn:not(.hidden)');
  await page.click('#convertPhotoBtn');
  await page.waitForSelector('#hero-step-4:not(.hidden)');
}

async function apply(app) {
  const before = app.gemini.requests.length;
  await app.page.click('#applyEditBtn');
  await app.page.waitForFunction(() => !document.getElementById('applyEditBtn').disabled && !document.getElementById('heroEditPrompt').value);
  assert.equal(app.gemini.requests.length, before + 1);
  return text(app.gemini.requests.at(-1));
}

test('an edit sends only what was just picked, remembers it and can be undone', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await convert(page);
    assert.equal(await page.isVisible('#undoEditBtn'), false);

    await page.click('#hairColorSwatches [title="Crimson"]');
    assert.equal(await page.inputValue('#heroEditPrompt'), 'hair colour: crimson red');
    const colour = await apply(app);
    assert.ok(colour.includes(`Change ONLY this: "${COLOUR_ONLY}".`), colour);
    assert.doesNotMatch(colour, /bob|length, texture and colour/);
    assert.match(colour, /Never add hair where scalp shows/);
    assert.equal(await page.locator('#hairColorSwatches .active').count(), 0);
    assert.deepEqual((await savedHero(page)).changes, { hairColor: 'crimson red' });

    await page.selectOption('#custOutfit', 'cloak');
    const outfit = await apply(app);
    assert.match(outfit, /Change ONLY this: "change the outfit to: wanderer cloak"/);
    assert.match(outfit, /override the photo; keep them unless the change above replaces them: hair colour: crimson red/);

    await page.selectOption('#custHairStyle', 'long');
    const style = await apply(app);
    assert.match(style, /"change the hairstyle to long flowing hair; keep the same hair colour"/);
    assert.doesNotMatch(style, /Never add hair|silver/);

    await page.click('#undoEditBtn');
    await wait(500);
    assert.deepEqual((await savedHero(page)).changes, { hairColor: 'crimson red', outfit: 'wanderer cloak' });

    await page.reload();
    await wait(1200);
    assert.deepEqual((await savedHero(page)).changes, { hairColor: 'crimson red', outfit: 'wanderer cloak' });
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('typed tweaks are kept as changes, and a new conversion clears them', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await convert(page);
    await page.fill('#heroEditPrompt', 'add round glasses');
    assert.match(await apply(app), /Change ONLY this: "add round glasses"/);
    assert.deepEqual((await savedHero(page)).changes, { custom: ['add round glasses'] });

    await page.click('#heroDot3');
    await page.click('#convertPhotoBtn');
    await page.waitForSelector('#hero-step-4:not(.hidden)');
    await wait(500);
    assert.equal((await savedHero(page)).changes, undefined);
  } finally {
    await app.close();
  }
});

test('page rules let changes override the photo without adding hair', () => {
  const colour = realisticPageRule('ink', { hairColor: 'crimson red' });
  assert.match(colour, /hair colour: crimson red\. These changes override the real photo/);
  assert.match(colour, /Never add hair where scalp shows/);
  assert.doesNotMatch(colour, /length, texture and colour/);
  assert.doesNotMatch(realisticPageRule('ink', { hairStyle: 'high ponytail' }), /Never add hair|Keep the same hairstyle/);
  assert.match(realisticPageRule('ink'), /Keep the same hairstyle, hairline, parting, length, texture and colour/);
});
