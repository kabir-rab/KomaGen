import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, refusedShape, saved, unlock, wait } from './helpers/app.mjs';

const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

/** A fake Google that draws a wide page, and refuses the requests `refuse` picks. */
async function widePages(app, refuse = () => null) {
  const png = await app.page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = 2000;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 3000, 2000);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const pages = [];
  await app.context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('Manga Page')) return route.fallback();
    const request = JSON.parse(body);
    pages.push(request);
    const refused = refusedShape(body) || refuse(request.generationConfig);
    if (refused) return route.fulfill({ status: 400, headers: HEADERS, body: JSON.stringify({ error: refused }) });
    const part = { inlineData: { mimeType: 'image/png', data: png } };
    return route.fulfill({ status: 200, headers: HEADERS, body: JSON.stringify({ candidates: [{ content: { parts: [part] } }] }) });
  });
  return pages;
}

async function ready(app, pageCount = 1) {
  await unlock(app.page);
  await makeHero(app.page);
  if (pageCount > 1) {
    await app.context.route('https://generativelanguage.googleapis.com/**', (route) => {
      if (!(route.request().postData() || '').includes('responseMimeType')) return route.fallback();
      const pages = Array.from({ length: pageCount }, (_, i) => ({ page_number: i + 1, panels: [{ panel: 1, action: 'walks', dialogue: '' }] }));
      const part = { text: JSON.stringify({ title: 'Test Tale', synopsis: 'A test.', pages }) };
      return route.fulfill({ status: 200, headers: HEADERS, body: JSON.stringify({ candidates: [{ content: { parts: [part] } }] }) });
    });
  }
  await draftStory(app.page);
}

async function generate(page) {
  await page.click('#genComicBtn');
  await page.waitForSelector('#tab-read:not(.hidden)');
  await wait(500);
  return (await saved(page, 'stories'))[0];
}

const size = (page, url) => page.evaluate((src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve([img.width, img.height]);
  img.src = src;
}), url);

test('pages are asked for as 2:3 and stored as 2:3', async () => {
  const app = await openApp();
  try {
    await ready(app);
    const requests = await widePages(app);
    assert.equal(await app.page.getAttribute('#printQualityToggle', 'aria-checked'), 'false');
    const story = await generate(app.page);
    assert.deepEqual(requests[0].generationConfig.imageConfig, { aspectRatio: '2:3' });
    assert.equal(requests.length, 1, 'no retry');
    assert.match(requests[0].contents[0].parts.at(-1).text, /2:3 portrait book page/);
    assert.deepEqual(await size(app.page, story.pages[0]), [853, 1280]);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('print quality asks for 2K, stores bigger pages and sends a small reference', async () => {
  const app = await openApp();
  try {
    await ready(app, 2);
    const requests = await widePages(app);
    await app.page.click('#printQualityToggle');
    const story = await generate(app.page);
    assert.deepEqual(requests[0].generationConfig.imageConfig, { aspectRatio: '2:3', imageSize: '2K' });
    assert.equal(requests.length, 2, 'no retry');
    assert.deepEqual(await size(app.page, story.pages[0]), [1685, 2528]);
    const previous = requests[1].contents[0].parts.findLast((p) => p.inlineData).inlineData;
    const [width, height] = await size(app.page, `data:${previous.mimeType};base64,${previous.data}`);
    assert.equal(Math.max(width, height), 1280);
  } finally {
    await app.close();
  }
});

test('portraits, pages and the title page send their shape in imageConfig, with no retry', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await makeHero(app.page);
    // The scenes name the supporting character, so that a portrait of her is drawn.
    await app.context.route('https://generativelanguage.googleapis.com/**', (route) => {
      if (!(route.request().postData() || '').includes('page_number')) return route.fallback();
      const pages = [{ page_number: 1, panels: [{ panel: 1, action: 'Mika waves', dialogue: '' }] }];
      return route.fulfill({ status: 200, headers: HEADERS, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ pages }) }] } }] }) });
    });
    await draftStory(app.page);
    await app.page.click('#printQualityToggle');
    const before = app.gemini.requests.length;
    await generate(app.page);
    const images = app.gemini.requests.slice(before).map((body) => JSON.parse(body));
    assert.deepEqual(images.map((r) => r.generationConfig.imageConfig), [
      { aspectRatio: '2:3' },
      { aspectRatio: '2:3', imageSize: '2K' },
      { aspectRatio: '2:3', imageSize: '2K' },
    ]);
    assert.match(images[0].contents[0].parts[0].text, /^Character reference portrait/);
    assert.match(images[1].contents[0].parts.at(-1).text, /^Manga Page/);
    assert.match(images[2].contents[0].parts.at(-1).text, /cover illustration/);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a refused page setting is dropped, and stays dropped for later pages', async () => {
  const app = await openApp();
  try {
    await ready(app, 2);
    const requests = await widePages(app, (config) => config.imageConfig && 'Unknown name "imageConfig"');
    await app.page.click('#printQualityToggle');
    const story = await generate(app.page);
    assert.deepEqual(requests.map((r) => r.generationConfig.imageConfig?.imageSize ?? Boolean(r.generationConfig.imageConfig)), ['2K', true, false, false]);
    assert.equal(story.pages.length, 2);
    assert.deepEqual(await size(app.page, story.pages[1]), [1685, 2528]);
  } finally {
    await app.close();
  }
});

test('a rejected key or a rate limit is not retried', async () => {
  for (const error of ['API_KEY_INVALID', 'RESOURCE_EXHAUSTED']) {
    const app = await openApp();
    try {
      await ready(app);
      const requests = await widePages(app, () => error);
      await app.page.click('#genComicBtn');
      await wait(1200);
      assert.equal(requests.length, 1, error);
    } finally {
      await app.close();
    }
  }
});
