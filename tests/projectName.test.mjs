import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, savedProjects, unlock, wait } from './helpers/app.mjs';

const bar = (page) => page.locator('#projectBar [data-project-name]');
const title = (page) => page.locator('#tab-projects h2 [data-project-name]');
const customNames = async (page) => (await savedProjects(page)).map((p) => p.customName);

async function save(page, name) {
  if (name !== undefined) await page.fill('#projectNameInput', name);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForSelector('#projectNameInput', { state: 'detached' });
}

async function home(page) {
  await page.evaluate(() => window.switchTab('projects'));
  await page.waitForSelector('#closeProjectBtn');
}

test('a new project can be named from the bar or its page, and the name is kept', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.click('#newProjectBtn');
    await page.waitForSelector('#tab-hero:not(.hidden)');
    await page.fill('#heroName', 'Ren');
    await bar(page).click();
    await save(page, 'Night walk');
    await bar(page).getByText('Night walk').waitFor();
    assert.equal(await page.inputValue('#heroName'), 'Ren', 'what was typed stays');

    // Both targets are big enough to tap, and the pencil is drawn.
    const pencil = page.locator('#projectBar').getByRole('button', { name: 'Rename project' });
    await pencil.locator('svg').waitFor();
    for (const target of [pencil, bar(page)]) {
      const box = await target.boundingBox();
      assert.ok(box.width >= 40 && box.height >= 40);
    }

    await page.fill('#heroName', '');
    await home(page);
    await title(page).getByText('Night walk').waitFor();
    await page.click('#closeProjectBtn');
    await page.waitForSelector('#newProjectBtn');
    await wait(300);
    assert.deepEqual(await customNames(page), ['Night walk'], 'named, so kept although empty');

    // Clearing the name returns to the automatic one.
    await page.locator('#tab-projects li[data-project] button').first().click();
    await title(page).click();
    await save(page, '');
    await title(page).getByText('Untitled project').waitFor();
    // Saving without a change must not turn the automatic name into a chosen one.
    await page.locator('#tab-projects').getByRole('button', { name: 'Rename project' }).click();
    await save(page);
    await wait(300);
    assert.deepEqual(await customNames(page), ['']);
    await page.evaluate(() => window.switchTab('hero'));
    await page.fill('#heroName', 'Mika');
    await home(page);
    await title(page).getByText("Mika's project").waitFor();
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('naming before anything is saved starts the project', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.waitForSelector('#newProjectBtn:not([disabled])');
    await page.evaluate(() => window.switchTab('hero'));
    await bar(page).getByText('New project').waitFor();
    await bar(page).click();
    await save(page);
    assert.deepEqual(await savedProjects(page).catch(() => []), []);
    await page.locator('#projectBar').getByRole('button', { name: 'Rename project' }).click();
    await save(page, 'Later');
    await bar(page).getByText('Later').waitFor();
    assert.deepEqual(await customNames(page), ['Later']);
    await home(page);
    await title(page).getByText('Later').waitFor();
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
