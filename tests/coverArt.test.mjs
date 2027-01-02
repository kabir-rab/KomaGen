import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, draftStory, makeHero, openApp, saved, savedHero, unlock, wait } from './helpers/app.mjs';

const isCover = (body) => body.includes('cover illustration');
const texts = (body) => JSON.parse(body).contents[0].parts.map((p) => p.text || '').join('\n');

async function generate(page) {
  await page.click('#genComicBtn');
  await page.waitForSelector('#tab-read:not(.hidden)');
  await wait(500);
  return (await saved(page, 'stories'))[0];
}

test('a new comic gets title page art, and the pages are asked for as before', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await makeHero(app.page);
    await draftStory(app.page);
    const story = await generate(app.page);

    const covers = app.gemini.requests.filter(isCover);
    assert.equal(covers.length, 1);
    assert.match(texts(covers[0]), /Modern shonen anime manga style/);
    assert.match(texts(covers[0]), /NO text, letters/);
    assert.match(texts(covers[0]), /Character sheet of the hero/);
    assert.match(texts(covers[0]), /Style guide \(page 1 of this comic\)/);
    assert.match(texts(covers[0]), /colouring and rendering exactly/);
    assert.match(texts(covers[0]), /STRICT SAFETY RULES/);
    assert.doesNotMatch(covers[0], /Manga Page/);
    assert.deepEqual(JSON.parse(covers[0]).generationConfig.imageConfig, { aspectRatio: '2:3' });

    const page = app.gemini.requests.find((b) => b.includes('Manga Page'));
    assert.match(texts(page), /DYNAMIC PAGE LAYOUT \(MUST DIFFER FROM ADJACENT PAGES\)/);

    assert.match(story.cover.art, /^data:image\/(webp|jpeg);base64,/);
    assert.equal(story.cover.styleId, 'shonen');
    assert.equal(story.cover.hero, 'Ren');
    assert.ok(Number.isInteger(story.cover.seed));
    assert.equal(story.pages.length, 1);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a failed title page still saves the comic', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await makeHero(app.page);
    await draftStory(app.page);
    await app.context.route('https://generativelanguage.googleapis.com/**', (route) => {
      if (!isCover(route.request().postData() || '')) return route.fallback();
      return route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    });
    const story = await generate(app.page);
    assert.equal(story.pages.length, 1);
    assert.equal(story.cover.art, null);
    assert.equal(story.cover.hero, 'Ren');
    assert.equal((await savedHero(app.page)).name, 'Ren', 'the project keeps the hero');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a realistic hero sends the real photo and likeness rules for the title page', async () => {
  const app = await openApp();
  try {
    const { page } = app;
    await unlock(page);
    await page.click('#newProjectBtn');
    await page.fill('#heroName', 'Ren');
    await page.click('#step1NextBtn');
    await page.click('#modeOptA');
    await page.click('#heroDropzone');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('I agree, continue').click()]);
    await chooser.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
    await page.waitForSelector('#removeOrigBtn:not(.hidden)');
    await page.click('#convertPhotoBtn');
    await page.waitForFunction(() => document.getElementById('heroFlowSubtitle').textContent.includes('Step 4'));
    await draftStory(page);
    await generate(page);

    const cover = texts(app.gemini.requests.find(isCover));
    assert.match(cover, /Real photo of the hero/);
    assert.match(cover, /CRITICAL LIKENESS/);
  } finally {
    await app.close();
  }
});
