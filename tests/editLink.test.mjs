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
const pressed = (page, ...ids) => Promise.all(ids.map((id) => page.getAttribute(id, 'aria-pressed')));
const castPressed = (page) => pressed(page, '#castModeText', '#castModePicture');
const heroPressed = (page) => pressed(page, '#modeOptB', '#modeOptA');
const heroMode = (page) => page.waitForSelector('#hero-step-2', { state: 'visible' });

test('a named character opens from the story on Mode, and the way back returns there', async () => {
  const app = await ready();
  const { page } = app;
  try {
    // Invented by the story, so already named.
    await tapMika(page);
    await page.waitForSelector('#cast-step-2');
    assert.deepEqual(await castPressed(page), ['true', 'false']);
    await page.click('#castModeText');
    assert.equal(await page.inputValue('#castDesc'), 'a friend');
    assert.equal(await shown(page, '#castBackBtn'), false);
    await page.fill('#castDesc', 'green coat');
    await page.click('#castStoryBackBtn');
    await backOnStoryline(page);
    assert.equal(await page.textContent('#draftCharacterList [data-look]'), 'Your description: green coat');
    assert.equal(await page.locator('#draftCharacterList [data-new]').count(), 0, 'edited, so no longer new');

    // Once drawn, they still open on Mode, with the portrait kept and Customise one tap away.
    await tapMika(page);
    await page.click('#castModeText');
    await page.click('#castDrawBtn');
    await page.waitForSelector('#cast-step-4');
    await page.click('#castDoneBtn');
    await backOnStoryline(page);
    const portrait = await page.evaluate(() => window.state.cast[0].portrait);
    await tapMika(page);
    await page.waitForSelector('#cast-step-2');
    assert.equal(await shown(page, '#castPortrait'), true);
    await page.click('#castDot4');
    await page.waitForSelector('#cast-step-4');
    assert.equal(await page.evaluate(() => window.state.cast[0].portrait), portrait);

    // From the Cast list too; a picture is the highlighted choice, and asking for text does not remove it unasked.
    await page.evaluate(() => {
      window.state.cast[0].photo = window.state.cast[0].portrait;
      window.state.cast[0].mode = 'upload';
      window.switchTab('cast');
    });
    await page.click('#castList [data-edit]');
    await page.waitForSelector('#cast-step-2');
    assert.deepEqual(await castPressed(page), ['false', 'true']);
    await page.click('#castModeText');
    await page.getByRole('button', { name: 'Cancel' }).click();
    assert.equal(await page.evaluate(() => Boolean(window.state.cast[0].photo)), true);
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

    const image = await page.evaluate(() => window.state.hero.image);
    await tapHero(page);
    await heroMode(page);
    assert.deepEqual(await heroPressed(page), ['true', 'false']);
    await page.click('#modeOptA');
    await page.click('#heroDot2');
    assert.deepEqual(await heroPressed(page), ['false', 'true']);
    assert.equal(await page.evaluate(() => window.state.hero.image), image);
    await page.click('#heroDot4');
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
    await heroMode(page);

    // The project page's hero entry opens on Mode as well.
    await page.click('#heroDot4');
    await page.click('[aria-label="Back to project"]');
    await page.locator('[data-section="hero"]').getByRole('button', { name: 'Edit' }).click();
    await heroMode(page);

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

test('an unnamed hero opens on Name', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.evaluate(() => window.switchTab('hero'));
    await page.waitForSelector('#hero-step-1', { state: 'visible' });
    await page.evaluate(() => window.switchTab('cast'));
    await page.click('#castAddBtn');
    await page.waitForSelector('#cast-step-1');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
