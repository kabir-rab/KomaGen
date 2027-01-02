import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draftStory, makeHero, openApp, openProjectCard, saved, savedHero, savedProjects, unlock, wait } from './helpers/app.mjs';

const form = (page) => page.evaluate(() => ({
  name: document.getElementById('heroName').value,
  description: document.getElementById('heroDesc').value,
  plot: document.getElementById('storyPrompt').value,
  step: document.getElementById('heroFlowSubtitle').textContent.trim().slice(0, 11),
}));
const BLANK = { name: '', description: '', plot: '', step: 'Step 1 of 5' };

test('create a comic, keep it in its project, start fresh, then share it as a PDF', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    assert.deepEqual(await form(page), BLANK);
    await makeHero(page);
    await draftStory(page, { rtl: true });

    app.gemini.failPages = true;
    await page.click('#genComicBtn');
    await wait(1200);
    assert.equal((await savedHero(page)).name, 'Ren', 'a failed page keeps the hero');
    assert.equal(await page.inputValue('#storyPrompt'), 'a walk', 'and the story');

    app.gemini.failPages = false;
    await page.evaluate(() => document.getElementById('consoleDrawer').classList.add('hidden'));
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(800);
    assert.equal((await page.textContent('#readerRtlBtn')).trim(), 'RTL');
    const kept = { name: 'Ren', description: 'red coat', plot: 'a walk', step: 'Step 4 of 5' };
    assert.deepEqual(await form(page), kept, 'the hero and story stay in the project');
    const [project] = await savedProjects(page);
    assert.equal(project.comics.length, 1);
    assert.equal(project.comics[0].version, 1);

    await page.reload();
    await wait(1200);
    assert.ok(await page.isVisible('#newProjectBtn'), 'the app starts on Projects');
    assert.deepEqual(await form(page), BLANK);
    await openProjectCard(page);
    assert.deepEqual(await form(page), kept, 'reopened');

    await page.click('#closeProjectBtn');
    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    assert.deepEqual(await form(page), BLANK, 'a new project starts blank');
    assert.equal(await page.getAttribute('#rtlToggleBtn', 'aria-checked'), 'false');
    await page.evaluate(() => window.switchTab('library'));
    assert.match(await page.textContent('#libraryList'), /Version 1/);

    await page.evaluate(() => window.switchTab('library'));
    const [download] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => { window.exportStoryPDFByIndex(0); })]);
    const buffer = readFileSync(await download.path());
    await page.locator('#tab-library input[type=file]').setInputFiles({ name: 'shared.pdf', mimeType: 'application/pdf', buffer });
    await page.getByText('to your library').waitFor();
    const stories = await saved(page, 'stories');
    assert.equal(stories.length, 2);
    assert.equal(stories[0].isRTL, true);
    assert.equal(stories[0].watermarked, true);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a comic that cannot be saved keeps the hero and story', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await draftStory(page);
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'stories') throw new DOMException('full', 'QuotaExceededError');
        return put.call(this, value, key);
      };
    });
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(500);
    assert.equal((await savedHero(page)).name, 'Ren');
    assert.equal(await page.inputValue('#storyPrompt'), 'a walk');
    assert.equal((await savedProjects(page))[0].comics.length, 0, 'no version for a comic that was not saved');
  } finally {
    await app.close();
  }
});
