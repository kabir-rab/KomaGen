import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock } from './helpers/app.mjs';

const scenesAsked = (app) => app.gemini.requests.filter((r) => r.includes('page_number')).length;

async function ready() {
  const app = await openApp();
  await unlock(app.page);
  await makeHero(app.page);
  await draftStory(app.page);
  return app;
}

test('scenes are replaced only once the user agrees', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await page.evaluate(() => {
      window.state.draftScript.pages[0].panels[0].action = 'My own edit';
      window.state.genreId = 'none-of-these';
      window.setStoryStep(2);
    });
    await page.click('#createScenesBtn');
    assert.equal(await page.isVisible('#confirmModal'), true);
    assert.match(await page.textContent('#confirmMessage'), /edits .* will be lost/);
    await page.click('#confirmCancelBtn');
    assert.equal(scenesAsked(app), 1, 'nothing is sent');
    assert.equal(await page.evaluate(() => window.state.draftScript.pages[0].panels[0].action), 'My own edit');
    assert.equal(await page.isVisible('#story-step-2'), true);

    await page.click('#createScenesBtn');
    await page.click('#confirmOkBtn');
    await page.waitForSelector('#story-step-3:not(.hidden)');
    assert.equal(scenesAsked(app), 2);
    assert.equal(await page.evaluate(() => window.state.draftScript.pages[0].panels[0].action), 'walks');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('scenes saved with the art style and direction in their key stay current, or stay stale', async () => {
  const app = await ready();
  const { page } = app;
  try {
    // As an earlier version saved it.
    const save = (styleId, isRTL, genreId) => page.evaluate(([style, rtl, genre]) => {
      const draft = window.state.draftScript;
      const key = JSON.parse(window.sceneKey());
      if (genre) key[3] = genre;
      draft.scenesKey = JSON.stringify([...key, style, rtl]);
    }, [styleId, isRTL, genreId]);
    const current = () => page.evaluate(() => window.hasStoryDraft());
    const parts = () => page.evaluate(() => JSON.parse(window.state.draftScript.scenesKey).length);

    await save('shonen', false);
    assert.equal(await current(), true);
    assert.equal(await parts(), 4);
    await page.evaluate(() => { window.state.styleId = 'seinen'; window.toggleRTL(); });
    assert.equal(await current(), true, 'style and direction no longer count');

    // Changed before the update: still out of date, until changed back.
    await save('shonen', true);
    assert.equal(await current(), false);
    await save('seinen', false);
    assert.equal(await current(), false);
    await page.evaluate(() => window.toggleRTL());
    assert.equal(await current(), true);

    await save('seinen', false, 'none-of-these');
    assert.equal(await current(), false, 'another genre stays stale');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
