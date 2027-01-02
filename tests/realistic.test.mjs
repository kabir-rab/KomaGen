import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, openProjectCard, savedHero, unlock, wait } from './helpers/app.mjs';

const toggle = (page) => page.getByRole('switch', { name: /Keep realistic/, includeHidden: true });
const isOn = (page) => toggle(page).getAttribute('aria-checked');
const stored = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);

async function reload(page) {
  await page.reload();
  await page.waitForSelector('#heroName', { state: 'attached' });
  await wait(500);
}

async function showToggle(page) {
  await page.click('#newProjectBtn');
  await page.fill('#heroName', 'Ren');
  await page.click('#step1NextBtn');
  await page.click('#modeOptA');
}

test('keep realistic is on by default and an old stored "false" is ignored', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    assert.equal(await isOn(app.page), 'true');
    await app.page.evaluate(() => localStorage.setItem('komagen_keep_realistic', 'false'));
    await reload(app.page);
    assert.equal(await isOn(app.page), 'true');
    assert.equal(await stored(app.page, 'komagen_keep_realistic'), null);
  } finally {
    await app.close();
  }
});

test('an off choice survives a reload, and a fresh start turns the switch on again', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await showToggle(app.page);
    await toggle(app.page).click();
    await wait(1300); // saved with the project
    await reload(app.page);
    assert.equal(await isOn(app.page), 'false');

    assert.equal(await stored(app.page, 'komagen_keep_realistic_v2'), 'false');

    await openProjectCard(app.page);
    await app.page.locator('#projectBar, #tab-projects').getByRole('button', { name: 'Edit hero' }).click();
    assert.equal(await isOn(app.page), 'false', 'the project remembers the choice');
    await app.page.getByRole('button', { name: 'Reset Hero' }).click();
    await app.page.locator('#confirmOkBtn').click();
    await app.page.waitForFunction(() => document.querySelector('[role=switch][aria-checked="true"]'));
    assert.equal(await isOn(app.page), 'true');
    assert.equal(await stored(app.page, 'komagen_keep_realistic_v2'), null);
    await reload(app.page);
    assert.equal(await isOn(app.page), 'true');
  } finally {
    await app.close();
  }
});

test('a hero made from text is not marked realistic', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await makeHero(app.page);
    assert.equal((await savedHero(app.page)).keepRealistic, false);
    assert.doesNotMatch(app.gemini.requests[0], /Do NOT stylize/);
  } finally {
    await app.close();
  }
});
