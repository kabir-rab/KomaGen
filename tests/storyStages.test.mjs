import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock } from './helpers/app.mjs';

const texts = (app) => app.gemini.requests.filter((r) => r.includes('responseMimeType')).map((r) => JSON.parse(r).contents[0].parts[0].text);
const isScenes = (t) => t.includes('page_number');
const shown = (page, id) => page.isVisible(`#${id}`);

async function ready(app) {
  await unlock(app.page);
  await makeHero(app.page);
  await draftStory(app.page);
}

async function recreate(page) {
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

test('scenes come from a second request made from the confirmed storyline', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await page.evaluate(() => window.switchTab('create'));
    await page.fill('#storyPrompt', 'a walk');
    await page.click('#draftStoryBtn');
    await page.waitForSelector('#story-step-2:not(.hidden)');
    assert.equal(texts(app).length, 1);
    assert.equal(isScenes(texts(app)[0]), false, 'the first request asks for no pages');
    assert.equal(await page.textContent('#draftHeroName'), 'Ren');
    assert.equal(await page.inputValue('#draftCharacterList [data-field="name"]'), 'Mika');

    await page.evaluate(() => window.setStoryStep(3));
    assert.equal(await shown(page, 'story-step-2'), true, 'step 3 needs scenes');

    await page.fill('#draftCharacterList [data-field="name"]', 'Juno');
    await page.click('#addCharacterBtn');
    await page.locator('#draftCharacterList [data-field="name"]').nth(1).fill('"><img src=x> Bo');
    await page.fill('#draftSynopsisInput', 'Ren and Juno find a bloody map.');
    await recreate(page);
    const scenes = texts(app)[1];
    assert.ok(isScenes(scenes));
    assert.match(scenes, /Juno/);
    assert.doesNotMatch(scenes, /Mika/);
    assert.match(scenes, /Use exactly these character names/);
    assert.match(scenes, /\[filtered\]/, 'edited text is cleaned');
    assert.equal(await page.locator('#draftCharacterList img').count(), 0);

    // Going back and forth without changes asks for nothing more.
    await page.evaluate(() => window.setStoryStep(2));
    assert.equal(await shown(page, 'sceneStaleNote'), false);
    await recreate(page);
    assert.equal(texts(app).length, 2);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('changing anything the scenes were written from makes them stale', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    const changes = {
      synopsis: () => page.fill('#draftSynopsisInput', 'Something else.'),
      name: () => page.fill('#draftCharacterList [data-field="name"]', 'Juno'),
      role: () => page.selectOption('#draftCharacterList [data-field="role"]', 'villain'),
      removed: () => page.click('#draftCharacterList [data-remove]'),
      pages: () => page.evaluate(() => { window.state.pageCount = 3; }),
      genre: () => page.evaluate(() => { window.state.genreId = 'none-of-these'; }),
      style: () => page.evaluate(() => { window.state.styleId = 'none-of-these'; }),
      direction: () => page.evaluate(() => window.toggleRTL()),
      hero: () => page.evaluate(() => { window.state.hero.name = 'Kai'; }),
    };
    // A new title or a new look keeps the scenes, and any edits made to them.
    await page.evaluate(() => window.setStoryStep(2));
    await page.fill('#draftTitleInput', 'Another Tale');
    await page.fill('#draftCharacterList [data-field="description"]', 'a rival');
    await page.evaluate(() => window.setStoryStep(3));
    assert.equal(await shown(page, 'story-step-3'), true);
    for (const [what, change] of Object.entries(changes)) {
      await page.evaluate(() => window.setStoryStep(2));
      await change();
      await page.evaluate(() => window.setStoryStep(3));
      assert.equal(await shown(page, 'story-step-2'), true, `${what}: kept off step 3`);
      assert.equal(await shown(page, 'sceneStaleNote'), true, `${what}: says so`);
      assert.equal(await page.isDisabled('#genComicBtn'), true, `${what}: cannot generate`);
      const before = app.gemini.requests.length;
      await page.evaluate(() => window.renderComicPages());
      assert.equal(app.gemini.requests.length, before, `${what}: nothing drawn from old scenes`);
      await recreate(page);
      assert.equal(await page.isDisabled('#genComicBtn'), false, `${what}: current again`);
    }
  } finally {
    await app.close();
  }
});

test('reset and starting fresh clear the characters', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    await page.evaluate(() => window.clearStory());
    assert.equal(await page.evaluate(() => window.state.draftScript), null);
    assert.equal(await page.locator('#draftCharacterList [data-character]').count(), 0);
    assert.equal(await page.textContent('#draftHeroName'), '');
  } finally {
    await app.close();
  }
});
