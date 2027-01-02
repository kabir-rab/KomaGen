import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, openProjectCard, saved, savedProjects, unlock, wait } from './helpers/app.mjs';

const SUPPORTING = [
  { name: 'Mika', role: 'ally', description: 'short blue hair' },
  { name: '<b>Vex</b>', role: 'villain', description: 'silver mask' },
];

const isCover = (body) => body.includes('cover illustration');
const card = (page) => page.locator('#scenePreviewList [data-title-card]');
const chip = (page, name) => card(page).getByRole('button', { name, exact: true });
const ticked = (page) => card(page).locator('[data-cover-who][aria-pressed="true"] [data-name]').allTextContents();

async function scenes() {
  const app = await openApp();
  const { page, context, gemini } = app;
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('responseMimeType')) return route.fallback();
    gemini.requests.push(body);
    const script = body.includes('page_number')
      ? { pages: [{ page_number: 1, panels: [{ panel: 1, action: 'walks', dialogue: '' }] }] }
      : { title: 'Test Tale', synopsis: 'A test.', characters: { hero: { name: 'Ren', description: 'red coat' }, supporting: SUPPORTING } };
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    return route.fulfill({ status: 200, headers, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(script) }] } }] }) });
  });
  await unlock(page);
  await makeHero(page);
  await draftStory(page);
  return app;
}

async function generate(page) {
  await page.click('#genComicBtn');
  await page.waitForSelector('#tab-read:not(.hidden)');
  await wait(500);
  await page.evaluate(() => window.switchTab('create'));
}

test('the title page card comes first, with the villain ticked, and the ticks are kept', async () => {
  const app = await scenes();
  const { page, gemini } = app;
  try {
    assert.equal(await page.locator('#scenePreviewList > div').first().getAttribute('data-title-card'), '');
    assert.deepEqual(await ticked(page), ['<b>Vex</b>']);
    const hero = card(page).locator('[data-hero-chip]');
    assert.deepEqual([await hero.getAttribute('aria-pressed'), await hero.isDisabled()], ['true', true]);
    assert.ok((await chip(page, 'Mika').boundingBox()).height >= 44);
    // Nothing to redraw, show or list before there is a comic.
    assert.equal(await card(page).locator('[data-redraw-cover], [data-cover-art], [data-cover-sent]').count(), 0);

    await chip(page, 'Mika').click();
    await chip(page, '<b>Vex</b>').click();
    assert.deepEqual(await ticked(page), ['Mika']);
    await wait(300);
    assert.equal((await savedProjects(page))[0].data.draft.cover.who.length, 1);

    await generate(page);
    const [cover] = gemini.requests.filter(isCover);
    assert.match(cover, /together with Mika\./);
    assert.ok(cover.includes('Style guide (page 1 of this comic)'));
    await card(page).locator('[data-cover-art]').waitFor();
    assert.ok((await card(page).locator('[data-cover-sent] li').allTextContents()).includes('Page 1 (style guide)'));
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the title page can be redrawn on its own, and the card survives reopening the project', async () => {
  const app = await scenes();
  const { page, gemini } = app;
  try {
    await generate(page);
    const pagesBefore = (await saved(page, 'stories'))[0].pages;
    await chip(page, 'Mika').click();
    const before = gemini.requests.length;
    await card(page).getByRole('button', { name: 'Redraw title page (1 image)' }).click();
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(500);
    const requests = gemini.requests.slice(before);
    assert.equal(requests.length, 1);
    assert.ok(isCover(requests[0]));
    assert.match(requests[0], /Mika/);
    assert.deepEqual((await saved(page, 'stories'))[0].pages, pagesBefore);

    await wait(1200);
    await page.reload();
    await page.waitForFunction(() => !document.body.innerText.includes('Checking for updates'));
    if (await page.locator('#gateKey').count()) await unlock(page);
    await page.evaluate(() => window.switchTab('projects'));
    await openProjectCard(page);
    await page.locator('[data-section="story"] button').click();
    assert.deepEqual((await ticked(page)).sort(), ['<b>Vex</b>', 'Mika']);
    await card(page).locator('[data-cover-art]').waitFor();
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a character added or removed on the Cast screen changes the cover choices', async () => {
  const app = await scenes();
  const { page } = app;
  try {
    await page.evaluate(() => {
      window.state.cast = [...window.state.cast, { id: 'gus', name: 'Gus', role: 'other', description: '', photo: null, portrait: null }];
      return window.saveActive();
    });
    await chip(page, 'Gus').waitFor();
    assert.equal(await chip(page, 'Gus').getAttribute('aria-pressed'), 'false');
    await page.evaluate(() => {
      window.state.cast = window.state.cast.filter((c) => c.id !== 'gus');
      return window.saveActive();
    });
    await chip(page, 'Gus').waitFor({ state: 'detached' });
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
