import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, savedProjects, unlock, wait } from './helpers/app.mjs';

const SUPPORTING = [
  { name: 'Biscuit', role: 'ally', description: 'a small brown dog' },
  { name: 'Mika', role: 'ally', description: 'short blue hair' },
  { name: '<b>Vex</b>', role: 'villain', description: 'silver mask' },
];
// Page 2 names nobody: the scene writer lists Biscuit for it.
const PANELS = [
  { action: 'Mika waves', characters: [] },
  { action: 'the dog sleeps', characters: ['Biscuit'] },
  { action: 'Ren goes home', characters: [] },
];

const partsOf = (body) => JSON.parse(body).contents[0].parts;
const labels = (body) => partsOf(body).slice(0, -1).map((p) => p.text).filter(Boolean);
const has = (body, start) => labels(body).some((t) => t.startsWith(start));
const DRAWN = 'Drawn';
const EDITED = 'Edited – needs redraw';

/** An app showing three scenes. With `locked`, Biscuit has a photo that decides how Biscuit looks. */
async function scenes({ locked = false } = {}) {
  const app = await openApp();
  const { page, context, gemini } = app;
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('responseMimeType')) return route.fallback();
    gemini.requests.push(body);
    const script = body.includes('page_number')
      ? { pages: PANELS.map((p, i) => ({ page_number: i + 1, panels: [{ panel: 1, dialogue: '', ...p }] })) }
      : { title: 'Test Tale', synopsis: 'A test.', characters: { hero: { name: 'Ren', description: 'red coat' }, supporting: SUPPORTING } };
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    return route.fulfill({ status: 200, headers, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(script) }] } }] }) });
  });
  await unlock(page);
  await makeHero(page);
  await page.evaluate(() => window.switchTab('create'));
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
  if (locked) {
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 40;
      canvas.getContext('2d').fillRect(0, 0, 40, 40);
      const row = window.state.draftScript.characters.supporting[0];
      window.state.cast = [{ id: row.id, name: row.name, role: row.role, description: row.description, photo: canvas.toDataURL('image/png'), portrait: null, keepLikeness: true }];
    });
  }
  return app;
}

async function draw(app, button, versions) {
  const { page, gemini } = app;
  const before = gemini.requests.length;
  await page.click(button);
  await page.waitForFunction((n) => window.state.comics.length === n, versions);
  await wait(200);
  await page.evaluate(() => window.switchTab('create'));
  await page.waitForSelector('#story-step-3:not(.hidden)');
  return gemini.requests.slice(before).filter((r) => r.includes('Manga Page'));
}

const card = (page, n) => page.locator(`#scenePreviewList [data-scene-page="${n - 1}"]`);
const chip = (page, n, name) => card(page, n).getByRole('button', { name, exact: true });
const ticked = async (page, n) => (await card(page, n).locator('[data-who][aria-pressed="true"]').allTextContents()).map((t) => t.replace('✓ ', ''));
const statuses = (page) => page.locator('#scenePreviewList [data-page-status]').allTextContents();
const sentOn = (page, n) => card(page, n).locator('[data-sent] li').allTextContents();

test('ticking and unticking changes what a page is sent and marks it for redraw', async () => {
  const app = await scenes();
  const { page } = app;
  try {
    assert.deepEqual([await ticked(page, 1), await ticked(page, 2), await ticked(page, 3)], [['Mika'], ['Biscuit'], []]);
    // Names are text, never markup.
    assert.equal(await chip(page, 1, '<b>Vex</b>').count(), 1);
    assert.ok((await chip(page, 1, 'Mika').boundingBox()).height >= 44);
    assert.equal(await page.locator('[data-sent]').count(), 0);

    await draw(app, '#genComicBtn', 1);
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);
    assert.deepEqual(await sentOn(page, 1), ['Hero drawing', 'Mika: portrait']);
    assert.deepEqual(await sentOn(page, 2), ['Hero drawing', 'Biscuit: portrait', 'Previous page']);
    assert.equal(await card(page, 2).locator('[data-sent]').getAttribute('open'), null);

    // Ticking keeps what is typed in an open form.
    await page.click('[aria-label="Edit page 3"]');
    await page.fill('#scenePreviewList [data-field="action"]', 'Half typed');
    await chip(page, 1, 'Mika').click();
    await chip(page, 1, 'Biscuit').click();
    assert.equal(await page.inputValue('#scenePreviewList [data-field="action"]'), 'Half typed');
    await page.click('[data-cancel-scene]');
    assert.deepEqual(await ticked(page, 1), ['Biscuit']);
    assert.deepEqual(await statuses(page), [EDITED, DRAWN, DRAWN]);

    await wait(300);
    const stored = (await savedProjects(page))[0].data.draft.pages;
    assert.equal(stored[0].who.length, 1);
    assert.deepEqual(stored[1].sent, ['Hero drawing', 'Biscuit: portrait', 'Previous page']);

    const [redrawn, ...rest] = await draw(app, '#redrawBtn', 2);
    assert.equal(rest.length, 0);
    assert.ok(has(redrawn, 'Reference portrait of Biscuit'));
    assert.ok(!has(redrawn, 'Reference portrait of Mika'));
    assert.deepEqual(await sentOn(page, 1), ['Hero drawing', 'Biscuit: portrait']);
    assert.deepEqual(await sentOn(page, 2), ['Hero drawing', 'Biscuit: portrait', 'Previous page']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a page with a locked character on it is not sent the previous page', async () => {
  const app = await scenes({ locked: true });
  const { page } = app;
  try {
    const pages = await draw(app, '#genComicBtn', 1);
    assert.deepEqual(pages.map((r) => has(r, 'Previous page')), [false, false, true]);
    assert.deepEqual(await sentOn(page, 2), ['Hero drawing', 'Biscuit: portrait', 'Biscuit: photo']);
    assert.deepEqual(await sentOn(page, 3), ['Hero drawing', 'Previous page']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('new words replace the scene writer list, ticks stay, and no picture is said to be so', async () => {
  const app = await scenes();
  const { page } = app;
  try {
    const edit = async (n, field, value) => {
      await page.click(`[aria-label="Edit page ${n}"]`);
      await page.fill(`#scenePreviewList [data-field="${field}"]`, value);
      await page.click('[data-save-scene]');
    };
    await edit(2, 'camera', 'Close up');
    assert.deepEqual(await ticked(page, 2), ['Biscuit']);
    await edit(2, 'action', 'the room is empty');
    assert.deepEqual(await ticked(page, 2), []);
    await chip(page, 3, 'Mika').click();
    await edit(3, 'dialogue', 'Bye');
    assert.deepEqual(await ticked(page, 3), ['Mika']);

    // A portrait that cannot be made leaves only the description.
    await app.context.route('https://generativelanguage.googleapis.com/**', (route) => (
      (route.request().postData() || '').includes('Character reference portrait')
        ? route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: '{}' })
        : route.fallback()));
    await draw(app, '#genComicBtn', 1);
    assert.deepEqual(await sentOn(page, 1), ['Hero drawing', 'Mika: description only']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
