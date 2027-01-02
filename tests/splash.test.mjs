import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ringMarkup } from '../src/features/ring.js';
import { copyOfBuild, openApp, unlock, wait } from './helpers/app.mjs';

/** A newer build that stays "downloading" for `ms`. */
function slowBuild(ms) {
  const dir = copyOfBuild();
  const edit = (file, change) => writeFileSync(join(dir, file), change(readFileSync(join(dir, file), 'utf8')));
  edit('index.html', (html) => html.replace('<head>', '<head><meta name="test-build" content="2">'));
  edit('sw.js', (sw) => `${sw.replace(/(url:"index\.html",revision:")[^"]+/, '$1test-build-2')}
self.addEventListener('install', (e) => e.waitUntil(new Promise((done) => setTimeout(done, ${ms}))));`);
  return dir;
}
const isNew = (page) => page.evaluate(() => Boolean(document.querySelector('meta[name="test-build"]')));
const skipButton = (page) => page.getByRole('button', { name: 'Continue without waiting' });

test('the screen before React loads is the same ring as the loading screen', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ring = ringMarkup({ size: 180, center: '<img src="./icons/icon-192x192.png" alt="" class="kg-splash-logo">' });
  const plain = (s) => s.replace(/kg-grad-\w+/g, 'id');
  assert.ok(plain(html).includes(plain(ring)));
});

test('the loading screen stays for a download, then restarts into it', async () => {
  const app = await openApp({ serviceWorker: true });
  const { page } = app;
  try {
    await unlock(page);
    app.site.dir = slowBuild(5000);
    await page.reload();
    await page.getByText('Downloading new version…').waitFor();
    await wait(3500); // longer than checking alone may take
    assert.ok(await skipButton(page).isVisible());
    await page.waitForFunction(() => document.querySelector('meta[name="test-build"]'), null, { timeout: 15000 });
    await page.waitForSelector('.kg-splash', { state: 'detached' });
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('continuing without waiting never reloads over unfinished work', async () => {
  const app = await openApp({ serviceWorker: true });
  const { page } = app;
  try {
    await unlock(page);
    app.site.dir = slowBuild(5000);
    await page.reload();
    await skipButton(page).click();
    await page.waitForSelector('.kg-splash', { state: 'detached' });
    await page.getByRole('status').filter({ hasText: 'Downloading new version' }).waitFor(); // the banner
    await page.evaluate(() => window.switchTab('create'));
    await page.fill('#storyPrompt', 'unfinished plot');
    await page.getByText('Update ready').waitFor({ timeout: 15000 });
    await wait(1000);
    assert.equal(await page.inputValue('#storyPrompt'), 'unfinished plot');
    assert.equal(await isNew(page), false);
  } finally {
    await app.close();
  }
});
