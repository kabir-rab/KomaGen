import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, copyOfBuild, makeHero, openApp, unlock } from './helpers/app.mjs';

/** A solid red picture, so anything drawn on it is easy to find. */
const picture = (page, width = 600, height = 800) => page.evaluate(([w, h]) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d00000';
  ctx.fillRect(0, 0, w, h);
  return canvas.toDataURL('image/png');
}, [width, height]);

/** The box around everything that is no longer red: left, right and the middle 40px. */
const marks = (page, src) => page.evaluate(async (url) => {
  const img = new Image();
  img.src = url;
  await img.decode();
  const { width, height } = img;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const boxes = { left: null, centre: null, right: null };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (Math.abs(data[i] - 208) < 25 && data[i + 1] < 25 && data[i + 2] < 25) continue;
      const side = Math.abs(x - width / 2) <= 20 ? 'centre' : x < width / 2 ? 'left' : 'right';
      const box = (boxes[side] ||= { x0: x, x1: x, y0: y, y1: y });
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y1 = y;
    }
  }
  return boxes;
}, src);

/** Puts stories straight into the app's database, reloads and opens the library. */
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
  await page.waitForFunction(() => window.switchTab && !document.body.innerText.includes('Checking for updates'));
  if (await page.$('#gateKey')) await unlock(page);
  await page.evaluate(() => window.switchTab('library'));
}

/** Opens a story in the reader and returns the picture shown for its first page. */
async function read(page, title, original) {
  await page.evaluate(() => window.switchTab('library'));
  await page.getByText(title).first().click();
  const img = page.locator('#readerTrack img[alt="Page 1"]');
  await img.waitFor({ state: 'attached' });
  if (original) {
    await page.waitForFunction((src) => document.querySelector('#readerTrack img[alt="Page 1"]').getAttribute('src') !== src, original);
  } else {
    await page.waitForTimeout(500);
  }
  return img.getAttribute('src');
}

const sample = (name, dataUrl) => {
  if (process.env.MARKS_SAMPLE) writeFileSync(join(process.env.MARKS_SAMPLE, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
};

const inCorner = (box, side) => {
  assert.ok(box, `no mark bottom ${side}`);
  assert.ok(box.y0 > 740 && box.y1 < 786, `not just above the bottom edge: ${JSON.stringify(box)}`);
  if (side === 'left') assert.ok(Math.abs(box.x0 - 12) <= 2, JSON.stringify(box));
  else assert.ok(Math.abs(box.x1 - 587) <= 2, JSON.stringify(box));
};

const inMiddle = (box) => {
  assert.ok(box, 'no page number bottom centre');
  assert.ok(box.y0 > 740 && box.y1 < 786, `not just above the bottom edge: ${JSON.stringify(box)}`);
  assert.ok(Math.abs(box.x0 + box.x1 - 599) <= 2 && box.x1 - box.x0 < 40, `not a small centred pill: ${JSON.stringify(box)}`);
};

test('story pages carry the logo, title and page number; imported marked pages are left alone', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    const red = await picture(page);
    const long = 'The Extremely Long Chronicle of the Wandering Swordsman Who Never Found His Way Home Again';
    await seed(page, [
      { title: 'Red Tale', pages: [red], pageLayouts: [] },
      { title: long, pages: [red], pageLayouts: [] },
      { title: 'Marked Import', pages: [red], pageLayouts: [], imported: true, watermarked: true },
    ]);

    const short = await read(page, 'Red Tale', red);
    sample('short.jpg', short);
    const first = await marks(page, short);
    inCorner(first.left, 'left');
    inCorner(first.right, 'right');
    inMiddle(first.centre);
    assert.ok(first.left.x1 < 200, 'a short title gets a short pill');

    // Same picture, another title: not served from the cache, and cut short before the page number.
    const cut = await read(page, long, red);
    sample('long.jpg', cut);
    assert.notEqual(cut, short);
    // Plain red between the title pill and the number pill.
    const gap = await page.evaluate(async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const ctx = Object.assign(document.createElement('canvas'), { width: 600, height: 800 }).getContext('2d');
      ctx.drawImage(img, 0, 0);
      for (let x = 260; x < 290; x++) {
        const { data } = ctx.getImageData(x, 755, 1, 30);
        if (data.every((v, i) => i % 4 !== 1 || v < 25)) return x;
      }
      return 0;
    }, cut);
    assert.ok(gap, 'the title runs into the page number');

    assert.equal(await read(page, 'Marked Import'), red);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the hero download carries only the logo pill, with text alone if the logo is missing', async () => {
  const dir = copyOfBuild();
  const icon = 'icons/icon-192x192.png';
  rmSync(join(dir, icon));
  const app = await openApp({ dir });
  const { page, context } = app;
  try {
    await unlock(page);
    const art = (await picture(page)).split(',')[1];
    await context.route('https://generativelanguage.googleapis.com/**:generateContent**', (route) => route.fulfill({
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      json: { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: art } }] } }] },
    }));
    await makeHero(page);
    const download = async () => {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.evaluate(() => document.querySelector('#hero-step-5 button').click()),
      ]);
      return `data:image/png;base64,${readFileSync(await file.path()).toString('base64')}`;
    };

    const plain = await download();
    const without = await marks(page, plain);
    assert.equal(without.left, null);
    assert.equal(without.centre, null, 'no page number on a hero card');
    inCorner(without.right, 'right');

    cpSync(join(DIST, icon), join(dir, icon));
    const full = await download();
    sample('hero.png', full);
    const withLogo = await marks(page, full);
    assert.equal(withLogo.left, null, 'no title on a hero card');
    assert.equal(withLogo.centre, null);
    inCorner(withLogo.right, 'right');
    assert.ok(withLogo.right.x0 < without.right.x0 - 15, 'the logo makes the pill wider');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
