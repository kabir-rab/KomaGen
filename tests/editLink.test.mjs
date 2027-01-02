import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock } from './helpers/app.mjs';

const shown = (page, selector) => page.locator(selector).isVisible();

async function ready() {
  const app = await openApp();
  await unlock(app.page);
  await makeHero(app.page);
  await draftStory(app.page);
  await app.page.click('#storyStepBtn2');
  return app;
}

async function backOnStoryline(page) {
  await page.waitForSelector('#story-step-2', { state: 'visible' });
  assert.equal(await shown(page, '#castStoryBackBtn'), false);
  assert.equal(await shown(page, '#heroStoryBackBtn'), false);
}

const tapMika = (page) => page.locator('#draftCharacterList [data-character]', { hasText: 'Mika' }).locator('[data-edit-member]').click();
const tapNew = (page) => page.click('#newStoryCharacterBtn');
const tapHero = (page) => page.click('[data-edit-hero]');

test('a character opens from the story, at their step, and the way back returns there', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await tapMika(page);
    await page.waitForSelector('#cast-step-3');
    assert.equal(await page.inputValue('#castDesc'), 'a friend');
    assert.equal(await shown(page, '#castBackBtn'), false);
    await page.fill('#castDesc', 'green coat');
    await page.click('#castStoryBackBtn');
    await backOnStoryline(page);
    assert.equal(await page.textContent('#draftCharacterList [data-look]'), 'Your description: green coat');
    assert.equal(await page.locator('#draftCharacterList [data-new]').count(), 0, 'edited, so no longer new');

    // Once drawn, they open on the portrait, and Done goes back to the story.
    await tapMika(page);
    await page.click('#castDrawBtn');
    await page.waitForSelector('#cast-step-4');
    await page.click('#castDoneBtn');
    await backOnStoryline(page);
    await tapMika(page);
    await page.waitForSelector('#cast-step-4');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a new character and the hero open from the story; the tab bar shows no way back', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await tapNew(page);
    await page.waitForSelector('#cast-step-1');
    assert.equal(await page.inputValue('#castName'), '');
    await page.fill('#castName', 'Pip');
    await page.click('#castStoryBackBtn');
    await backOnStoryline(page);
    assert.deepEqual(await page.locator('#draftCharacterList [data-name]').allTextContents(), ['Mika', 'Pip']);

    await tapHero(page);
    await page.waitForSelector('#hero-step-4', { state: 'visible' });
    await page.click('#heroStoryBackBtn');
    await backOnStoryline(page);

    // Switching tabs ends the visit.
    await tapHero(page);
    await page.click('[data-screen="cast"]');
    assert.equal(await shown(page, '#castStoryBackBtn'), false);
    await page.click('#castList [data-edit]');
    assert.equal(await shown(page, '#castBackBtn'), true);
    assert.equal(await shown(page, '#castStoryBackBtn'), false);
    await page.click('[data-screen="hero"]');
    assert.equal(await shown(page, '#heroStoryBackBtn'), false);

    // So does leaving the project.
    await page.click('[data-screen="create"]');
    await tapMika(page);
    await page.click('[aria-label="Back to project"]');
    await page.click('#closeProjectBtn');
    await page.evaluate(() => window.switchTab('cast'));
    assert.equal(await shown(page, '#castStoryBackBtn'), false);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
