import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, unlock, wait } from './helpers/app.mjs';

const SUPPORTING = [
  { name: 'Mika Sato', role: 'ally', description: 'short blue hair' },
  { name: 'Old Bram', role: 'ally', description: 'white beard' },
  { name: 'Lord Vex', role: 'villain', description: 'silver mask' },
  { name: 'Pip', role: 'other', description: 'red cap' },
  { name: 'Zed', role: 'villain', description: 'never appears' },
];
// Pip comes after the three who get a portrait, and Zed is on no page.
const ACTIONS = ['Mika waves at Vex.', 'Bram watches Ren.', 'Pip runs.'];

const partsOf = (body) => JSON.parse(body).contents[0].parts;
const promptOf = (body) => partsOf(body).at(-1).text;
const LABEL = /^Real picture of (.+) \(likeness only, ignore its background\):$/;
const realPictures = (body) => partsOf(body).flatMap((p, i, all) => {
  const name = p.text?.match(LABEL)?.[1];
  if (!name) return [];
  const { mimeType, data } = all[i + 1].inlineData;
  return [[name, `data:${mimeType};base64,${data}`]];
});
const sends = (body, url) => body.includes(url.split(',')[1]);

/** A comic of three pages. Everyone but Lord Vex has a photo; Old Bram's likeness is off. */
async function made() {
  const app = await openApp();
  const { page, context, gemini } = app;
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('responseMimeType')) return route.fallback();
    gemini.requests.push(body);
    const script = body.includes('page_number')
      ? { pages: ACTIONS.map((action, i) => ({ page_number: i + 1, panels: [{ panel: 1, action, dialogue: '' }] })) }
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
  const photos = await page.evaluate(() => Object.fromEntries(['mika', 'bram', 'pip', 'zed', 'pipAgain'].map((who, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `hsl(${i * 67}, 80%, 50%)`;
    ctx.fillRect(0, 0, 40, 40);
    return [who, canvas.toDataURL('image/png')];
  })));
  await page.evaluate((p) => {
    const photo = { 'Mika Sato': p.mika, 'Old Bram': p.bram, Pip: p.pip, Zed: p.zed };
    window.state.cast = window.state.draftScript.characters.supporting.map((row) => ({
      id: row.id || crypto.randomUUID(), name: row.name, role: row.role, description: row.description,
      photo: photo[row.name] || null, portrait: null, keepLikeness: row.name !== 'Old Bram',
    }));
  }, photos);
  const before = gemini.requests.length;
  await page.click('#genComicBtn');
  await page.waitForFunction(() => window.state.comics.length === 1);
  await toScenes(page);
  return { app, photos, sent: gemini.requests.slice(before) };
}

async function toScenes(page) {
  await page.evaluate(() => window.switchTab('create'));
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

const statuses = async (page) => {
  await page.evaluate(() => window.setStoryStep(3));
  return (await page.locator('#scenePreviewList [data-page-status]').allTextContents()).map((t) => (t === 'Drawn' ? '-' : 'edited'));
};

const change = (page, name, fields) => page.evaluate(([who, next]) => {
  window.state.cast = window.state.cast.map((c) => (c.name === who ? { ...c, ...next } : c));
}, [name, fields]);

async function describe(page, name, description) {
  await change(page, name, { description });
  await page.evaluate(() => { window.state.draftScript.scenesKey = window.sceneKey(); });
}

test('a page is sent the real picture of each locked character on it, and of nobody else', async () => {
  const { app, photos, sent } = await made();
  try {
    const pages = sent.filter((r) => r.includes('Manga Page'));
    assert.equal(pages.length, 3);
    assert.deepEqual(pages.map(realPictures), [[['Mika Sato', photos.mika]], [], [['Pip', photos.pip]]]);
    // It follows their portrait; Pip has none.
    const labels = partsOf(pages[0]).map((p) => p.text || '');
    const portrait = labels.findIndex((t) => t.startsWith('Reference portrait of Mika Sato'));
    assert.ok(portrait > 0);
    assert.match(labels[portrait + 2], LABEL);
    assert.ok(!pages[2].includes('Reference portrait of Pip'));

    assert.match(promptOf(pages[0]), /CRITICAL LIKENESS: Mika Sato is real\. The image labelled "Real picture of Mika Sato"/);
    assert.match(promptOf(pages[2]), /CRITICAL LIKENESS: Pip is real/);
    // Supporting characters get the same limit on the art style as the hero, and one level of realism for all.
    assert.match(promptOf(pages[0]), /applies ONLY to linework[\s\S]*same level of realism/);
    assert.doesNotMatch(promptOf(pages[1]), /same level of realism/);
    assert.doesNotMatch(promptOf(pages[1]), /Old Bram is real|Real picture of/);
    // He has a picture, so his description is not sent even with likeness off.
    assert.match(promptOf(pages[1]), /Old Bram \(ally\)\./);
    assert.doesNotMatch(promptOf(pages[1]), /white beard/);
    assert.doesNotMatch(promptOf(pages[0]), /Lord Vex is real|short blue hair/);

    assert.ok(pages.every((r) => !sends(r, photos.bram) && !sends(r, photos.zed)));
    assert.ok(!sends(pages[1], photos.mika) && !sends(pages[1], photos.pip));
    assert.ok(!sends(pages[0], photos.pip) && !sends(pages[2], photos.mika));
    assert.ok(sent.every((r) => !sends(r, photos.zed)));
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a new photo or likeness turned on changes their pages; a locked description does not', async () => {
  const { app, photos } = await made();
  const { page, gemini } = app;
  try {
    assert.deepEqual(await statuses(page), ['-', '-', '-']);
    await describe(page, 'Mika Sato', 'long black hair');
    assert.deepEqual(await statuses(page), ['-', '-', '-']);
    // With likeness off, the photo is not what pages are drawn from.
    await change(page, 'Old Bram', { photo: photos.pipAgain });
    assert.deepEqual(await statuses(page), ['-', '-', '-']);
    await change(page, 'Old Bram', { keepLikeness: true });
    assert.deepEqual(await statuses(page), ['-', 'edited', '-']);
    await change(page, 'Pip', { photo: photos.mika });
    assert.deepEqual(await statuses(page), ['-', 'edited', 'edited']);

    const before = gemini.requests.length;
    await page.click('#redrawBtn');
    await page.waitForFunction(() => window.state.comics.length === 2);
    await wait(200);
    const redrawn = gemini.requests.slice(before).filter((r) => r.includes('Manga Page'));
    assert.deepEqual(redrawn.map(realPictures), [[['Old Bram', photos.pipAgain]], [['Pip', photos.mika]]]);
    await toScenes(page);
    assert.deepEqual(await statuses(page), ['-', '-', '-']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
