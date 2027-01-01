import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { draftStory, makeHero, openApp, saved, unlock, wait } from './helpers/app.mjs';

const COVER = '#readerTrack img[data-cover]';
const shown = async (page) => {
  await page.waitForSelector(`${COVER}:not(.hidden)`, { state: 'attached' });
  return page.getAttribute(COVER, 'src');
};

/** Puts stories straight into the app's database, then reloads so the app picks them up. */
async function seed(page, stories) {
  await page.evaluate((value) => new Promise((resolve) => {
    const open = indexedDB.open('komagen_db_v6', 1);
    open.onsuccess = () => {
      const tx = open.result.transaction('store', 'readwrite');
      tx.objectStore('store').put(value, 'stories');
      tx.oncomplete = () => resolve();
    };
  }), stories);
  await page.reload();
  await page.waitForFunction(() => window.openStory && !document.body.innerText.includes('Checking for updates'));
  if (await page.$('#gateKey')) await unlock(page);
  await page.getByText(stories[0].title).first().waitFor({ state: 'attached' });
}

const picture = (page, colour) => page.evaluate((fill) => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 800, 1200);
  return canvas.toDataURL('image/jpeg', 0.9);
}, colour);

/** Size of two pictures and how far apart their pixels are on average (0 to 255). */
const compare = (page, a, b) => page.evaluate(async (urls) => {
  const [one, two] = await Promise.all(urls.map(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }));
  const pixels = (img) => {
    const canvas = document.createElement('canvas');
    canvas.width = one.width;
    canvas.height = one.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, one.width, one.height);
    return ctx.getImageData(0, 0, one.width, one.height).data;
  };
  const x = pixels(one);
  const y = pixels(two);
  return { sizes: [[one.width, one.height], [two.width, two.height]], difference: x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length };
}, [a, b]);

/** Runs `action` and returns the files it downloaded. */
async function downloads(page, count, action) {
  const files = [];
  const keep = (d) => files.push(d);
  page.on('download', keep);
  await page.evaluate(action);
  for (let i = 0; i < 100 && files.length < count; i++) await wait(100);
  await wait(500);
  page.off('download', keep);
  return Promise.all(files.map(async (d) => ({ name: d.suggestedFilename(), data: readFileSync(await d.path()) })));
}

const dataUrl = (file) => `data:image/${file.name.endsWith('.jpg') ? 'jpeg' : 'png'};base64,${file.data.toString('base64')}`;
const pageCount = (pdf) => [...pdf.toString('latin1').matchAll(/\/MediaBox \[/g)].length;
/** The JPEG pictures inside a PDF made by jsPDF, which stores them byte for byte. */
const embedded = (pdf) => [...pdf.toString('latin1').matchAll(/\/Filter \/DCTDecode[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/g)]
  .map((m) => `data:image/jpeg;base64,${Buffer.from(m[1], 'latin1').toString('base64')}`);

async function importFile(page, buffer, count) {
  await page.evaluate(() => window.switchTab('library'));
  await page.locator('#tab-library input[type=file]').setInputFiles({ name: 'shared.pdf', mimeType: 'application/pdf', buffer });
  for (let i = 0; i < 100; i++) {
    const stories = (await saved(page, 'stories')) || [];
    if (stories.length === count) return stories[0];
    await wait(100);
  }
  throw new Error('The PDF was not imported.');
}

const exportPdf = async (page) => (await downloads(page, 1, () => { window.exportStoryPDFByIndex(0); }))[0].data;

test('a new comic opens on its title page, and every export matches it', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await draftStory(page);
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    const cover = await shown(page);
    await wait(600);

    const layout = await page.evaluate((selector) => {
      const slide = document.querySelector('.reader-slide[data-slide="0"]');
      const img = document.querySelector(selector);
      const box = img.getBoundingClientRect();
      const button = slide.querySelector('button').getBoundingClientRect();
      const on = (x, y) => document.elementFromPoint(x, y) === img;
      return {
        text: slide.innerText.trim().split('\n')[0],
        stretch: Math.abs(box.width / box.height - img.naturalWidth / img.naturalHeight),
        below: button.top >= box.bottom,
        uncovered: [[box.left + 2, box.top + 2], [box.right - 2, box.top + 2], [box.left + 2, box.bottom - 2], [box.right - 2, box.bottom - 2], [box.left + box.width / 2, box.top + 2]].every(([x, y]) => on(x, y)),
        radius: getComputedStyle(img).borderRadius,
      };
    }, COVER);
    assert.match(layout.text, /^Start Reading/);
    assert.ok(layout.stretch < 0.01, 'shown whole');
    assert.equal(layout.below, true);
    assert.equal(layout.uncovered, true, 'nothing lies over the picture');
    assert.equal(layout.radius, '0px');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });

    const [png] = await downloads(page, 1, () => { window.downloadCurrentPage(); });
    assert.match(png.name, /_cover\.png$/);
    const same = await compare(page, cover, dataUrl(png));
    assert.deepEqual(same.sizes[0], same.sizes[1]);
    assert.ok(same.difference < 3, `PNG differs by ${same.difference}`);

    const all = await downloads(page, 2, () => { window.downloadAllPagesPNG(); });
    assert.deepEqual(all.map((f) => f.name), ['Test_Tale_cover.png', 'Test_Tale_page_1.png']);

    const pdf = await exportPdf(page);
    assert.equal(pageCount(pdf), 2);
    assert.match(pdf.toString('latin1'), /komagen:cover/);
    assert.equal(embedded(pdf)[0], cover, 'the PDF holds the very picture the reader shows');

    await page.click('.reader-slide[data-slide="0"] button');
    const [first] = await downloads(page, 1, () => { window.downloadCurrentPage(); });
    assert.equal(first.name, 'Test_Tale_page_1.png');

    const story = await importFile(page, pdf, 2);
    assert.equal(story.pages.length, 1);
    assert.match(story.cover.finished, /^data:image\/jpeg/);
    await page.evaluate(() => window.openStory(0));
    assert.equal(await shown(page), story.cover.finished, 'no new lettering or watermark');
    const again = await exportPdf(page);
    assert.equal(pageCount(again), 2);
    assert.equal(embedded(again)[0], story.cover.finished);
    const twice = await importFile(page, again, 3);
    assert.equal(twice.pages.length, 1);
    const drift = await compare(page, cover, twice.cover.finished);
    assert.ok(drift.difference < 6, `round trips differ by ${drift.difference}`);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('an older comic gets the same title page every time, and an imported PDF none', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    const red = await picture(page, '#d00000');
    await seed(page, [
      { title: 'Old Tale', pages: [red], pageLayouts: [] },
      { title: 'Other Tale', pages: [await picture(page, '#0000d0')], pageLayouts: [] },
    ]);
    await page.evaluate(() => window.openStory(0));
    const first = await shown(page);
    // Switching before the other one is drawn must not leave it on screen.
    await page.evaluate(() => { window.openStory(1); window.openStory(0); });
    assert.equal(await shown(page), first);
    await page.reload();
    await page.waitForFunction(() => window.openStory && !document.body.innerText.includes('Checking for updates'));
    if (await page.$('#gateKey')) await unlock(page);
    await page.getByText('Old Tale').first().waitFor({ state: 'attached' });
    await page.evaluate(() => window.openStory(0));
    assert.equal(await shown(page), first);

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.addImage(red, 'JPEG', 100, 100, 200, 300);
    doc.setProperties({ title: 'Plain' });
    const story = await importFile(page, Buffer.from(doc.output('arraybuffer')), 3);
    assert.equal(story.cover, undefined);
    assert.equal(story.pages.length, 1);
    await page.evaluate(() => window.openStory(0));
    await page.waitForSelector('#readerTrack img[alt="Cover"]', { state: 'attached' });
    assert.equal(await page.$(COVER), null);
    const pdf = await exportPdf(page);
    assert.equal(pageCount(pdf), 1);
    assert.doesNotMatch(pdf.toString('latin1'), /komagen:cover/);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a title page that cannot be drawn falls back to the plain cover', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await seed(page, [{ title: 'Broken', pages: [await picture(page, '#d00000')], pageLayouts: [], cover: { art: 'data:image/png;base64,AAAA', seed: 1 } }]);
    await page.evaluate(() => window.openStory(0));
    await page.waitForSelector('#readerTrack img[alt="Cover"]', { state: 'attached' });
    assert.equal(await page.$(COVER), null);
    const pdf = await exportPdf(page);
    assert.equal(pageCount(pdf), 1);
    assert.doesNotMatch(pdf.toString('latin1'), /komagen:cover/);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
