import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { copyOfBuild, openApp, unlock, wait } from './helpers/app.mjs';

/** Makes a copy of the build that the service worker sees as a newer one. */
function newerBuild() {
  const dir = copyOfBuild();
  const edit = (file, change) => writeFileSync(join(dir, file), change(readFileSync(join(dir, file), 'utf8')));
  edit('index.html', (html) => html.replace('<head>', '<head><meta name="test-build" content="2">'));
  edit('sw.js', (sw) => sw.replace(/(url:"index\.html",revision:")[^"]+/, '$1test-build-2'));
  return dir;
}
const isNew = (page) => page.evaluate(() => Boolean(document.querySelector('meta[name="test-build"]')));

test('a new build is applied at launch when nothing is in progress', async () => {
  const app = await openApp({ serviceWorker: true });
  try {
    await unlock(app.page);
    app.site.dir = newerBuild();
    await app.page.reload();
    await app.page.waitForFunction(() => document.querySelector('meta[name="test-build"]'), null, { timeout: 15000 });
  } finally {
    await app.close();
  }
});

test('unfinished work is never reloaded; Reload applies the update', async () => {
  const app = await openApp({ serviceWorker: true });
  const { page } = app;
  try {
    await unlock(page);
    await page.evaluate(() => window.switchTab('create'));
    await page.fill('#storyPrompt', 'unfinished plot');
    app.site.dir = newerBuild();
    await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await page.getByText('Update ready').waitFor({ timeout: 15000 });
    await wait(1000);
    assert.equal(await page.inputValue('#storyPrompt'), 'unfinished plot');
    assert.equal(await isNew(page), false);
    await page.getByRole('button', { name: 'Reload' }).click();
    await page.waitForFunction(() => document.querySelector('meta[name="test-build"]'), null, { timeout: 15000 });
  } finally {
    await app.close();
  }
});

test('the app opens offline from its cache', async () => {
  const app = await openApp({ serviceWorker: true });
  try {
    await app.context.setOffline(true);
    await app.page.reload();
    await app.page.waitForSelector('#gateTitle');
    await wait(500);
    assert.ok(!(await app.page.innerText('body')).includes('Checking for updates'));
  } finally {
    await app.close();
  }
});
