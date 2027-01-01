import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { openApp, saved, unlock } from './helpers/app.mjs';

/** A solid red picture, so any white margin left after import is easy to see. */
const picture = (page, width, height) => page.evaluate(([w, h]) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d00000';
  ctx.fillRect(0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.9);
}, [width, height]);

/** Puts a story straight into the app's database, then reloads so the app picks it up. */
async function seed(page, story) {
  await page.evaluate((value) => new Promise((resolve) => {
    const open = indexedDB.open('komagen_db_v6', 1);
    open.onsuccess = () => {
      const tx = open.result.transaction('store', 'readwrite');
      tx.objectStore('store').put([value], 'stories');
      tx.oncomplete = () => resolve();
    };
  }), story);
  await page.reload();
  await page.waitForFunction(() => window.exportStoryPDFByIndex && !document.body.innerText.includes('Checking for updates'));
  if (await page.$('#gateKey')) await unlock(page);
  await page.evaluate(() => window.switchTab('library'));
  await page.getByText(story.title).first().waitFor({ state: 'attached' });
}

async function exportFirst(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => { window.exportStoryPDFByIndex(0); })]);
  return readFileSync(await download.path());
}

async function importFile(page, buffer, count) {
  await page.evaluate(() => window.switchTab('library'));
  await page.locator('#tab-library input[type=file]').setInputFiles({ name: 'shared.pdf', mimeType: 'application/pdf', buffer });
  let stories;
  for (let i = 0; i < 100; i++) {
    stories = (await saved(page, 'stories')) || [];
    if (stories.length === count) return stories[0];
    await page.waitForTimeout(100);
  }
  throw new Error('The PDF was not imported.');
}

/** Size of a stored page, plus the colour just inside each corner and in the middle. */
const inspect = (page, src) => page.evaluate((url) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const { width, height } = img;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const white = (x, y) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3).every((v) => v > 240);
    resolve({
      width,
      height,
      whiteCorners: [[2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3]].filter(([x, y]) => white(x, y)).length,
    });
  };
  img.src = url;
}), src);

const pageSizes = (pdf) => [...pdf.toString('latin1').matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);

/** Where each picture sits, as [width, height, x, y] in points from the bottom left. */
const placements = (pdf) => [...pdf.toString('latin1').matchAll(/([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm\s+\/I\w+ Do/g)].map((m) => m.slice(1).map(Number));

const close = (actual, expected, slack = 0.5) => assert.ok(Math.abs(actual - expected) <= slack, `${actual} is not about ${expected}`);

test('a PDF is a 6 × 9 in book, and importing it removes the margin again', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    const pages = [await picture(page, 800, 1200), await picture(page, 1200, 800)];
    await seed(page, { title: 'Red Book', isRTL: true, pages, pageLayouts: [] });

    const pdf = await exportFirst(page);
    // The title page, then the two story pages.
    assert.deepEqual(pageSizes(pdf), [[432, 648], [432, 648], [432, 648]]);
    assert.match(pdf.toString('latin1'), /komagen:wm komagen:book komagen:cover komagen:rtl/);
    const [, portrait, landscape] = placements(pdf);
    [396, 594, 18, 27].forEach((v, i) => close(portrait[i], v));
    // A landscape page keeps its shape, centred in the same box.
    [396, 264, 18, 192].forEach((v, i) => close(landscape[i], v));

    const story = await importFile(page, pdf, 2);
    assert.equal(story.title, 'Red Book');
    assert.equal(story.isRTL, true);
    assert.equal(story.watermarked, true, 'so the next export adds no second watermark');
    const first = await inspect(page, story.pages[0]);
    close(first.height, 1200, 1); // the art area, with no upscaling beyond the picture in the PDF
    close(first.width, 800, 1);
    assert.equal(first.whiteCorners, 0, 'no margin');

    // Round again: still the same size, so no second margin.
    const again = await exportFirst(page);
    [396, 594, 18, 27].forEach((v, i) => close(placements(again)[1][i], v));
    const twice = await importFile(page, again, 3);
    const repeat = await inspect(page, twice.pages[0]);
    assert.deepEqual([repeat.width, repeat.height, repeat.whiteCorners], [first.width, first.height, 0]);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('import size follows the print quality setting', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await seed(page, { title: 'Big Book', pages: [await picture(page, 1800, 2700)], pageLayouts: [] });
    const pdf = await exportFirst(page);
    assert.equal((await inspect(page, (await importFile(page, pdf, 2)).pages[0])).height, 1280);
    await page.evaluate(() => localStorage.setItem('komagen_print_quality', 'true'));
    // The picture holds 2700 px, so print quality gives the full 2528.
    assert.equal((await inspect(page, (await importFile(page, pdf, 3)).pages[0])).height, 2528);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('other and older PDFs import with the whole page', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    const red = await picture(page, 400, 600);
    let count = 0;
    for (const keywords of ['', 'komagen:wm komagen:rtl']) {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      doc.addImage(red, 'JPEG', 100, 100, 200, 300);
      doc.setProperties({ title: 'Old one', keywords });
      const story = await importFile(page, Buffer.from(doc.output('arraybuffer')), ++count);
      const result = await inspect(page, story.pages[0]);
      assert.equal(result.height, 1280);
      close(result.width, 905, 1);
      assert.equal(result.whiteCorners, 4);
      assert.equal(story.watermarked, Boolean(keywords));
      assert.equal(story.isRTL, Boolean(keywords));
    }
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
