import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, saved, savedProjects, unlock, wait } from './helpers/app.mjs';

const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const ACTIONS = ['Ren walks to the wide gate', 'Mika waves at Ren', 'Ren goes home'];

/** An app with a three page comic already made. Every picture Google draws is a different colour. */
async function made() {
  const app = await openApp();
  const { page, context, gemini } = app;
  await unlock(page);
  await makeHero(page);
  const colours = await page.evaluate(() => Array.from({ length: 20 }, (_, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `hsl(${i * 47}, 80%, 50%)`;
    ctx.fillRect(0, 0, 200, 300);
    return canvas.toDataURL('image/png').split(',')[1];
  }));
  let drawn = 0;
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    const json = (part) => route.fulfill({ status: 200, headers: HEADERS, body: JSON.stringify({ candidates: [{ content: { parts: [part] } }] }) });
    if (body.includes('page_number')) {
      gemini.requests.push(body);
      const pages = ACTIONS.map((action, i) => ({ page_number: i + 1, panels: [{ panel: 1, camera: 'Wide shot', action, dialogue: '' }] }));
      return json({ text: JSON.stringify({ pages }) });
    }
    if (body.includes('responseMimeType') || gemini.failPages || !body.includes('imageConfig')) return route.fallback();
    gemini.requests.push(body);
    return json({ inlineData: { mimeType: 'image/png', data: colours[drawn++] } });
  });
  await draftStory(page);
  await page.click('#genComicBtn');
  await page.waitForFunction(() => window.state.comics.length === 1);
  await toScenes(page);
  return app;
}

async function toScenes(page) {
  await page.evaluate(() => window.switchTab('create'));
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

const statuses = (page) => page.locator('#scenePreviewList [data-page-status]').allTextContents();
const DRAWN = 'Drawn';
const EDITED = 'Edited – needs redraw';
const stories = (page) => saved(page, 'stories');
const prompt = (body) => JSON.parse(body).contents[0].parts.at(-1).text;

async function edit(page, number, fields) {
  await page.click(`[aria-label="Edit page ${number}"]`);
  for (const [field, value] of Object.entries(fields)) await page.fill(`#scenePreviewList [data-field="${field}"]`, value);
  await page.click('[data-save-scene]');
}

// Stands in for the storyline rules: the change is accepted without writing the scenes again.
const keepScenes = (page) => page.evaluate(() => {
  window.state.draftScript.scenesKey = window.sceneKey();
  window.setStoryStep(3);
});

async function redraw(app, versions) {
  const before = app.gemini.requests.length;
  await app.page.click('#redrawBtn');
  await app.page.waitForFunction((n) => window.state.comics.length === n, versions);
  await wait(200);
  return app.gemini.requests.slice(before);
}

test('one edited page is the only picture drawn for the new version', async () => {
  const app = await made();
  const { page } = app;
  try {
    const [first] = await stories(page);
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);
    assert.equal(await page.isVisible('#redrawBtn'), false);
    assert.equal(await page.textContent('#genComicBtn'), 'Redraw the whole comic · 4 images');
    const layouts = () => page.locator('[data-scene-page] .truncate').allTextContents();
    assert.deepEqual(await layouts(), first.pageLayouts);

    await page.click('[aria-label="Edit page 2"]');
    assert.equal(await page.isVisible('#genComicBtn'), false, 'nothing is drawn while a scene is open');
    await page.fill('#scenePreviewList [data-field="action"]', 'Never mind');
    // The open form survives a visit to another tab.
    await page.evaluate(() => window.switchTab('library'));
    await page.evaluate(() => window.switchTab('create'));
    assert.equal(await page.inputValue('#scenePreviewList [data-field="action"]'), 'Never mind');
    await page.click('[data-cancel-scene]');
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);

    await edit(page, 2, { camera: 'Close-up', action: 'Ren fights in a quiet silent fight', dialogue: 'Oh shit <b>' });
    assert.deepEqual(await statuses(page), [DRAWN, EDITED, DRAWN]);
    assert.equal(await page.isVisible('#sceneStaleNote'), false);
    assert.equal(await page.evaluate(() => window.hasStoryDraft()), true);
    assert.equal(await page.evaluate(() => window.state.draftScript.pages[1].panels[0].dialogue), 'Oh [filtered] <b>');
    assert.deepEqual(await layouts(), first.pageLayouts, 'the layout is kept');
    assert.equal(await page.textContent('#redrawBtn'), 'Redraw 1 changed page · 1 image');
    await wait(300);
    assert.match(JSON.stringify((await savedProjects(page))[0].data.draft.pages), /Close-up/);

    await page.evaluate(() => {
      window.labels = [];
      new MutationObserver(() => {
        const text = document.getElementById('loaderCount').textContent;
        if (text) window.labels.push(text);
      }).observe(document.getElementById('loaderCount'), { childList: true });
    });
    const sent = await redraw(app, 2);
    assert.equal(sent.length, 1);
    assert.match(prompt(sent[0]), /Panel 1 \(Close-up\): Ren fights.*"Oh \[filtered\] <b>"/);
    assert.ok(prompt(sent[0]).includes(first.pageLayouts[1]));
    const parts = JSON.parse(sent[0]).contents[0].parts;
    const previous = parts[parts.findIndex((p) => p.text?.startsWith('Previous page')) + 1].inlineData;
    assert.equal(`data:${previous.mimeType};base64,${previous.data}`, first.pages[0]);
    assert.deepEqual(await page.evaluate(() => window.labels), ['Redrawing page 2 (1 of 1)']);

    const [second, old] = await stories(page);
    assert.deepEqual(old, first, 'the earlier version is untouched');
    assert.equal(second.version, 2);
    assert.equal(second.pages[0], first.pages[0]);
    assert.notEqual(second.pages[1], first.pages[1]);
    assert.equal(second.pages[2], first.pages[2]);
    assert.deepEqual(second.cover, first.cover);
    assert.deepEqual(second.pageLayouts, first.pageLayouts);
    await toScenes(page);
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);
    assert.equal(await page.isVisible('#redrawBtn'), false);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a new title needs no pictures; a new look touches only that character\'s pages', async () => {
  const app = await made();
  const { page } = app;
  try {
    const [first] = await stories(page);
    await page.evaluate(() => window.setStoryStep(2));
    await page.fill('#draftTitleInput', 'Another Tale');
    await keepScenes(page);
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);
    assert.equal(await page.textContent('#redrawBtn'), 'Save with the new title · no images');
    assert.deepEqual(await redraw(app, 2), []);
    const [second] = await stories(page);
    assert.equal(second.title, 'Another Tale');
    assert.deepEqual(second.pages, first.pages);
    assert.deepEqual(second.cover, first.cover);

    await toScenes(page);
    await page.evaluate(() => {
      window.state.cast = window.state.cast.map((c) => ({ ...c, description: 'a tall rival' }));
    });
    await keepScenes(page);
    assert.deepEqual(await statuses(page), [DRAWN, EDITED, DRAWN]);
    const sent = await redraw(app, 3);
    assert.equal(sent.length, 1);
    assert.match(prompt(sent[0]), /a tall rival/);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a new art style or print quality means drawing everything', async () => {
  const app = await made();
  const { page } = app;
  try {
    await page.click('#printQualityToggle');
    assert.deepEqual(await statuses(page), [EDITED, EDITED, EDITED]);
    assert.equal(await page.isVisible('#redrawBtn'), false);
    assert.match(await page.textContent('#redrawNote'), /print quality/);
    await page.click('#printQualityToggle');
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);

    // Neither makes the scenes stale: they are shown as they are, marked for drawing.
    const onPlot = async (change) => {
      await page.click('text=Edit Plot');
      await page.waitForSelector('#story-step-1:not(.hidden)');
      await change();
      await page.click('#storyStepBtn3');
      await page.waitForSelector('#story-step-3:not(.hidden)');
    };
    await onPlot(() => page.click('#rtlToggleBtn'));
    assert.deepEqual(await statuses(page), [EDITED, EDITED, EDITED]);
    assert.match(await page.textContent('#redrawNote'), /the reading direction/);
    await onPlot(() => page.click('#rtlToggleBtn'));
    assert.deepEqual(await statuses(page), [DRAWN, DRAWN, DRAWN]);

    await onPlot(() => page.selectOption('#styleSelect', 'seinen'));
    assert.deepEqual(await statuses(page), [EDITED, EDITED, EDITED]);
    assert.match(await page.textContent('#redrawNote'), /the art style/);
    assert.equal(await page.textContent('#genComicBtn'), 'Redraw the whole comic · 4 images');
    await page.evaluate(() => window.renderChangedPages());
    const before = app.gemini.requests.length;
    await page.click('#genComicBtn');
    await page.waitForFunction(() => window.state.comics.length === 2);
    assert.equal(app.gemini.requests.length - before, 4, 'three pages and the title page');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a redraw that fails, or cannot be saved, adds no version', async () => {
  const app = await made();
  const { page, gemini } = app;
  try {
    const before = await stories(page);
    await edit(page, 3, { action: 'Ren sleeps' });
    gemini.failPages = true;
    await page.click('#redrawBtn');
    await page.waitForSelector('#consoleDrawer:not(.hidden)');
    await page.waitForSelector('#loaderOverlay', { state: 'hidden' });
    assert.deepEqual(await stories(page), before);
    assert.equal(await page.evaluate(() => window.state.stories.length), 1);
    assert.equal(await page.textContent('#redrawBtn'), 'Redraw 1 changed page · 1 image');

    gemini.failPages = false;
    await page.evaluate(() => {
      document.getElementById('consoleDrawer').classList.add('hidden');
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'stories') throw new DOMException('full', 'QuotaExceededError');
        return put.call(this, value, key);
      };
    });
    await page.click('#redrawBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(300);
    assert.deepEqual(await stories(page), before);
    assert.equal(await page.evaluate(() => window.state.comics.length), 1);

    // With the latest version gone from the Library, it is a first comic again.
    await page.evaluate(() => { window.state.stories = []; });
    await toScenes(page);
    assert.equal(await page.textContent('#genComicBtn'), 'Confirm & Generate Comic Pages');
    assert.equal(await page.isVisible('#redrawBtn'), false);
    assert.deepEqual(await statuses(page), []);
  } finally {
    await app.close();
  }
});
