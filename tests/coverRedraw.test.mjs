import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { draftStory, makeHero, openApp, saved, savedProjects, unlock, wait } from './helpers/app.mjs';

const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const isCover = (body) => body.includes('cover illustration');
const url = ({ mimeType, data }) => `data:${mimeType};base64,${data}`;

// A build of its own, with redrawCover on window, so that it is asked for exactly as the app would.
const dir = mkdtempSync(join(tmpdir(), 'komagen-cover-'));
before(() => build({
  root: new URL('..', import.meta.url).pathname,
  logLevel: 'error',
  build: { outDir: dir, emptyOutDir: true },
  plugins: [{
    name: 'test-hook',
    enforce: 'pre',
    transform: (code, id) => (id.endsWith('/src/features/boot.js')
      ? `import { redrawCover as testRedrawCover } from './coverRedraw.js';\n${code}\nwindow.testRedrawCover = testRedrawCover;`
      : null),
  }],
}));
after(() => rmSync(dir, { recursive: true, force: true }));

/** An app with a comic made, Mika (with a portrait and a real picture) ticked for the title page. */
async function made() {
  const app = await openApp({ dir });
  const { page } = app;
  await unlock(page);
  await makeHero(page);
  await draftStory(page);
  await page.click('#genComicBtn');
  await page.waitForFunction(() => window.state.comics.length === 1);
  await wait(300);
  await page.evaluate(() => {
    const picture = (fill) => {
      const canvas = document.createElement('canvas');
      canvas.width = 200;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, 200, 300);
      return canvas.toDataURL('image/png');
    };
    const { state } = window;
    const mika = state.draftScript.characters.supporting[0];
    state.cast = [{ id: mika.id, name: 'Mika', role: 'other', description: 'a friend', portrait: picture('#0a0'), photo: picture('#a0a'), keepLikeness: true }];
    state.draftScript.cover = { who: [mika.id] };
    state.stories[0].cover = { art: picture('#d00'), seed: 7, styleId: 'shonen', hero: 'Ren' };
    window.newArt = picture('#00d').split(',')[1];
  });
  const art = await page.evaluate(() => window.newArt);
  await app.context.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const body = route.request().postData() || '';
    if (!isCover(body)) return route.fallback();
    app.gemini.requests.push(body);
    if (app.gemini.failCover) return route.fulfill({ status: 500, headers: HEADERS, body: '{}' });
    await app.gemini.hold;
    return route.fulfill({ status: 200, headers: HEADERS, body: JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: art } }] } }] }) });
  });
  app.gemini.requests.length = 0;
  return app;
}

const redraw = (page) => page.evaluate(() => window.testRedrawCover());
const cover = (page) => page.evaluate(() => window.state.stories[0].cover);

test('one request redraws only the title page, in the comic\'s style, with the ticked character', async () => {
  const app = await made();
  const { page } = app;
  try {
    const [story] = await saved(page, 'stories');
    const old = await cover(page);
    // Chosen after the comic was drawn: the cover must still match the pages.
    await page.evaluate(() => { window.state.styleId = 'mono_manga'; });
    assert.equal(await redraw(page), true);
    await wait(300);

    assert.equal(app.gemini.requests.length, 1);
    const parts = JSON.parse(app.gemini.requests[0]).contents[0].parts;
    assert.deepEqual(parts.map((p) => (p.inlineData ? 'picture' : p.text.split(' ').slice(0, 3).join(' '))), [
      'Style guide (page', 'picture',
      'Character sheet of', 'picture',
      'Reference portrait of', 'picture',
      'Real picture of', 'picture',
      'Draw ONE cover',
    ]);
    assert.equal(parts[0].text, 'Style guide (page 1 of this comic):');
    assert.match(url(parts[1].inlineData), /^data:image\/(webp|jpeg);base64,/);
    assert.equal(parts[4].text, 'Reference portrait of Mika, a supporting character who is NOT the hero:');
    assert.equal(parts[6].text, 'Real picture of Mika (likeness only, ignore its background):');
    const text = parts.at(-1).text;
    assert.match(text, /ART STYLE \(it comes first[^)]*\): Modern shonen anime manga style/);
    assert.doesNotMatch(text, /Pure black and white/);
    assert.match(text, /must match its art style, linework, colouring and rendering exactly/);
    assert.match(text, /Do NOT copy its composition, its panels or any of its lettering/);
    assert.match(text, /together with Mika\. No one else named in the story appears\./);
    assert.match(text, /SUPPORTING CHARACTERS[\s\S]*- Mika \(supporting character\)\. The attached image labelled "Reference portrait of Mika"/);
    assert.match(text, /STRICT SAFETY RULES/);
    assert.match(text, /CRITICAL LIKENESS: Mika is real[\s\S]*applies ONLY to linework[\s\S]*same level of realism/);

    const now = await cover(page);
    assert.notEqual(now.art, old.art);
    assert.equal(now.seed, 7);
    assert.equal(now.styleId, 'shonen');
    assert.equal(now.hero, 'Ren');
    const [after_] = await saved(page, 'stories');
    assert.equal(after_.cover.art, now.art);
    assert.deepEqual(after_.pages, story.pages);
    const sent = ['Page 1 (style guide)', 'Hero drawing', 'Mika: portrait', 'Mika: photo'];
    assert.deepEqual((await savedProjects(page))[0].data.draft.cover.sent, sent);
    assert.equal((await savedProjects(page))[0].data.draft.cover.who.length, 1);
    assert.equal(await page.isVisible('#tab-read'), true);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a failed drawing or a failed save keeps the old title page', async () => {
  const app = await made();
  const { page } = app;
  try {
    const old = await cover(page);
    app.gemini.failCover = true;
    assert.equal(await redraw(page), false);
    assert.deepEqual(await cover(page), old);

    app.gemini.failCover = false;
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'stories') throw new DOMException('full', 'QuotaExceededError');
        return put.apply(this, arguments);
      };
    });
    assert.equal(await redraw(page), false);
    assert.deepEqual(await cover(page), old);
    assert.equal(await page.evaluate(() => window.state.draftScript.cover.sent), undefined);
    assert.equal(await page.isVisible('#loaderOverlay'), false);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a second tap is ignored, and a result for a project left behind is dropped', async () => {
  const app = await made();
  const { page } = app;
  try {
    const old = await cover(page);
    let release;
    app.gemini.hold = new Promise((resolve) => { release = resolve; });
    await page.evaluate(() => { window.first = window.testRedrawCover(); });
    assert.equal(await redraw(page), false);
    for (let i = 0; i < 100 && !app.gemini.requests.length; i++) await wait(50);
    const project = await page.evaluate(() => window.state.projectId);
    await page.evaluate(() => { window.state.projectId = 'another'; });
    release();
    assert.equal(await page.evaluate(() => window.first), false);
    await page.evaluate((id) => { window.state.projectId = id; }, project);
    assert.equal(app.gemini.requests.length, 1);
    assert.deepEqual(await cover(page), old);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
