import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const STYLES = ['shonen', 'mono_manga', 'retro_90s', 'seinen', 'chibi'];
const TITLES = [
  'Go',
  'Starfall Academy',
  'The Girl Who Borrowed Tomorrow and Forgot to Give It Back to the Quiet Moon Again',
  'Supercalifragilisticexpialidociousness',
  '星降る夜の約束と忘れられた王国の物語'
];
const FONTS = {
  bangers: 'bangers/files/bangers-latin-400', anton: 'anton/files/anton-latin-400',
  russo: 'russo-one/files/russo-one-latin-400', marker: 'permanent-marker/files/permanent-marker-latin-400',
  bebas: 'bebas-neue/files/bebas-neue-latin-400', block: 'rubik-mono-one/files/rubik-mono-one-latin-400',
  fredoka: 'fredoka/files/fredoka-latin-700', baloo: 'baloo-2/files/baloo-2-latin-700',
  righteous: 'righteous/files/righteous-latin-400', oswald: 'oswald/files/oswald-latin-700'
};

let browser;
let page;

before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  const source = await readFile(new URL('../src/features/titleArt.js', import.meta.url), 'utf8');
  await page.addScriptTag({
    content: "const coverFamily = (key) => `\"KG ${key}\"`;\n" + source.replace(/^import .*$/m, '').replace(/^export /gm, '')
  });
  const fonts = await Promise.all(Object.entries(FONTS).map(async ([key, file]) => {
    const data = await readFile(new URL(`../node_modules/@fontsource/${file}-normal.woff2`, import.meta.url));
    return [key, data.toString('base64')];
  }));
  await page.evaluate(async (list) => {
    for (const [key, data] of list) {
      const face = new FontFace(`KG ${key}`, Uint8Array.from(atob(data), (c) => c.charCodeAt(0)));
      document.fonts.add(await face.load());
    }
    // Lettering alone on a transparent page.
    window.letter = (opts) => {
      const canvas = document.createElement('canvas');
      canvas.width = opts.width || 848;
      canvas.height = opts.height || 1264;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      drawTitle(ctx, { hero: 'Aiko', seed: 1, styleId: 'shonen', title: 'Starfall', ...opts, width: canvas.width, height: canvas.height });
      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    };
  }, fonts);
});

after(() => browser?.close());

test('the same inputs give identical pixels', async () => {
  const same = await page.evaluate((styles) => styles.every((styleId) => {
    const a = letter({ styleId, seed: 42 }).data;
    const b = letter({ styleId, seed: 42 }).data;
    return a.every((v, i) => v === b[i]);
  }), STYLES);
  assert.ok(same);
});

test('different seeds give different lettering', async () => {
  const counts = await page.evaluate((styles) => styles.map((styleId) => new Set(
    [1, 2, 3, 4, 5, 6].map((seed) => {
      const { data } = letter({ styleId, seed, width: 212, height: 316 });
      return data.join();
    })
  ).size), STYLES);
  assert.deepEqual(counts, STYLES.map(() => 6));
});

test('black and white manga lettering uses only greys', async () => {
  const coloured = await page.evaluate((titles) => {
    let count = 0;
    for (let seed = 0; seed < 40; seed++) {
      const { data } = letter({ styleId: 'mono_manga', seed, title: `${titles[seed % titles.length]} 🔥` });
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] !== data[i + 1] || data[i] !== data[i + 2]) count++;
      }
    }
    return count;
  }, TITLES);
  assert.equal(coloured, 0);
});

test('lettering stays off the edges, the middle and the logo corner', async () => {
  const problems = await page.evaluate(({ styles, titles }) => {
    const found = [];
    for (const styleId of styles) {
      for (let seed = 0; seed < 30; seed++) {
        const title = titles[seed % titles.length];
        const hero = seed % 3 ? 'Aiko' : 'Bartholomew Maximilian Featherstonehaugh the Third of Westmarch';
        const { data, width, height } = letter({ styleId, seed, title, hero });
        let drawn = 0;
        const bad = new Set();
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            // Faint blur from soft shadows does not count.
            if (data[(y * width + x) * 4 + 3] < 24) continue;
            drawn++;
            if (x >= width * 0.65 && y >= height * 0.92) bad.add('logo corner');
            if (x < 4 || y < 4 || x >= width - 4 || y >= height - 4) bad.add('edge');
            if (y > height * 0.43 && y < height * 0.52) bad.add('middle');
          }
        }
        if (!drawn) bad.add('nothing drawn');
        if (bad.size) found.push(`${styleId} ${seed}: ${[...bad]}`);
      }
    }
    return found;
  }, { styles: STYLES, titles: TITLES });
  assert.deepEqual(problems, []);
});

test('the hero tag is left off when there is no hero', async () => {
  const [without, withHero] = await page.evaluate(() => ['', 'Aiko'].map(
    (hero) => letter({ hero, seed: 7 }).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 0), 0)
  ));
  assert.ok(withHero > without);
});
