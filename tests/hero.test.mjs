import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, openApp, savedHero, unlock, wait } from './helpers/app.mjs';

async function uploadPhoto(page) {
  await page.click('#newProjectBtn');
  await page.fill('#heroName', 'Ren');
  await page.click('#step1NextBtn');
  await page.click('#modeOptA');
  await page.click('#heroDropzone');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('I agree, continue').click()]);
  await chooser.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await page.waitForSelector('#removeOrigBtn:not(.hidden)');
}

test('a photo makes a hero, with likeness rules by default', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await uploadPhoto(app.page);
    await app.page.click('#convertPhotoBtn');
    await app.page.waitForFunction(() => document.getElementById('heroFlowSubtitle').textContent.includes('Step 4'));
    assert.match(app.gemini.requests[0], /Do NOT stylize/);
  } finally {
    await app.close();
  }
});

test('a removed photo does not come back after a reload', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await uploadPhoto(app.page);
    await app.page.click('#removeOrigBtn');
    await wait(500);
    await app.page.reload();
    await wait(1200);
    assert.equal((await savedHero(app.page)).originalImage, null);
  } finally {
    await app.close();
  }
});
