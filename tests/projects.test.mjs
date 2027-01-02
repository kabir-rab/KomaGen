import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, draftStory, makeHero, openApp, openProjectCard, saved, savedProjects, unlock, wait } from './helpers/app.mjs';

const PHOTO = `data:image/png;base64,${PNG}`;
const names = (page) => page.locator('#tab-projects li[data-project] .text-sm').allTextContents();
const values = (page) => page.evaluate(() => [document.getElementById('heroName').value, document.getElementById('storyPrompt').value]);

async function reload(page) {
  await page.reload();
  await page.waitForSelector('#newProjectBtn:not([disabled])');
}

async function menu(page, name, action) {
  await page.getByRole('button', { name: `Options for ${name}`, exact: true }).click();
  await page.getByRole('button', { name: action, exact: true }).click();
}

async function home(page) {
  await page.evaluate(() => window.switchTab('projects'));
  await page.waitForSelector('#closeProjectBtn');
}

test('a project is saved as you go and comes back after a reload', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    await makeHero(page);
    await draftStory(page);
    await wait(1300);
    await reload(page);
    assert.deepEqual(await values(page), ['', '']);
    assert.deepEqual(await names(page), ['Test Tale']);
    await openProjectCard(page);
    assert.deepEqual(await values(page), ['Ren', 'a walk']);
    assert.match(await page.textContent('[data-section="hero"]'), /Ren is drawn/);
    assert.match(await page.textContent('[data-section="story"]'), /Test Tale · 1 page/);
    assert.ok(await page.evaluate(() => Boolean(window.state.hero.image) && window.state.draftScript.pages.length === 1));

    // The bar leads between the screens and back.
    await page.getByRole('button', { name: 'Edit story' }).click();
    assert.ok(await page.isVisible('#story-step-3'), 'back where the story was left');
    assert.equal(await page.isDisabled('#genComicBtn'), false);
    await page.click('#projectBar [data-screen="hero"]');
    assert.ok(await page.isVisible('#heroPreviewImg'));
    await page.getByRole('button', { name: 'Back to project' }).click();
    await page.waitForSelector('#closeProjectBtn');

    // Pictures are files, not text.
    const [record] = await savedProjects(page);
    assert.match(record.data.hero.image.blob, /^image\//);

    await page.getByRole('button', { name: 'Edit story' }).click();
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(500);
    await home(page);
    await page.getByRole('button', { name: 'Read version 1' }).click();
    assert.ok(await page.isVisible('#tab-read'));
    // A comic deleted from the Library is no longer listed.
    await page.evaluate(() => { window.deleteStory(0); });
    await page.click('#confirmOkBtn');
    await home(page);
    await page.locator('[data-section="comic"]').getByText('Not made yet').waitFor();
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('projects stay separate, and can be renamed, duplicated and deleted', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    await makeHero(page, 'Ren');
    await draftStory(page);
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(500);
    await home(page);
    await page.click('#closeProjectBtn');

    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    assert.deepEqual(await values(page), ['', '']);
    await makeHero(page, 'Mika');
    await home(page);
    await page.click('#closeProjectBtn');
    await page.waitForFunction(() => document.querySelectorAll('li[data-project]').length === 2);
    assert.deepEqual(await names(page), ["Mika's project", 'Test Tale'], 'newest first');

    await openProjectCard(page, 1);
    assert.deepEqual(await values(page), ['Ren', 'a walk']);
    await page.click('#closeProjectBtn');
    await openProjectCard(page, 0);
    assert.deepEqual(await values(page), ['Mika', '']);
    await page.click('#closeProjectBtn');

    await menu(page, 'Test Tale', 'Rename');
    await page.fill('#projectNameInput', 'Night <walk>');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByText('Night walk').waitFor();

    await menu(page, 'Night walk', 'Duplicate');
    await page.getByText('Night walk copy').waitFor();
    assert.equal((await savedProjects(page)).length, 3);

    await menu(page, 'Night walk', 'Delete');
    assert.match(await page.textContent('#confirmMessage'), /stay in the Library/);
    await page.click('#confirmOkBtn');
    await page.waitForFunction(() => document.querySelectorAll('li[data-project]').length === 2);
    assert.equal((await saved(page, 'stories')).length, 1);
    assert.match(await page.textContent('#tab-projects'), /Saved on this device only/);

    // A project nothing was put into is not kept.
    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    await home(page);
    await page.click('#closeProjectBtn');
    await page.waitForSelector('#newProjectBtn');
    await wait(300);
    assert.equal((await savedProjects(page)).length, 2);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a hero from an earlier version becomes a project; deleting its photo also removes the old copy', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.waitForFunction(() => localStorage.getItem('komagen_projects_migrated'));
    const old = { name: 'Kira', description: 'silver hair', image: PHOTO, originalImage: PHOTO, sourceLabel: 'From photo' };
    await page.evaluate((hero) => new Promise((resolve) => {
      localStorage.removeItem('komagen_projects_migrated');
      const open = indexedDB.open('komagen_db_v6', 1);
      open.onsuccess = () => {
        const tx = open.result.transaction('store', 'readwrite');
        tx.objectStore('store').put(hero, 'hero');
        tx.oncomplete = () => { open.result.close(); resolve(); };
      };
    }), old);
    await reload(page);
    await page.getByText("Kira's project").waitFor();
    assert.deepEqual(await saved(page, 'hero'), old, 'the old record is left as it was');
    const [project] = await savedProjects(page);
    assert.equal(project.data.hero.originalImage.blob, 'image/png');
    await reload(page);
    assert.equal((await savedProjects(page)).length, 1, 'copied once');

    await openProjectCard(page);
    await page.getByRole('button', { name: 'Open Your photo' }).click();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#photoViewer').getByRole('button', { name: 'Download' }).click()]);
    assert.equal(download.suggestedFilename(), 'kira_photo.png');
    await page.locator('#photoViewer').getByRole('button', { name: 'Delete photo' }).click();
    await page.click('#confirmOkBtn');
    await page.waitForSelector('#photoViewer', { state: 'detached' });
    await wait(500);
    assert.equal((await savedProjects(page))[0].data.hero.originalImage, null);
    assert.deepEqual(await saved(page, 'hero'), { ...old, originalImage: null });
    assert.equal(await page.getAttribute('#heroOrigPreviewImg', 'src'), null);
    assert.equal(await page.getByRole('button', { name: 'Open Your photo' }).count(), 0);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
