import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, unlock, wait } from './helpers/app.mjs';

const MODELS = /generativelanguage\.googleapis\.com\/.*pageSize=1/;

async function openDialog(page) {
  await page.click('button[aria-label="Settings"]');
  await page.getByRole('button', { name: 'API key and models' }).click();
  await page.waitForSelector('#settingsModal:not(.hidden)');
}

/** The key that survives a reload, read back through the dialog. */
async function keptKey(page) {
  await page.reload();
  await page.waitForSelector('#gateTitle', { state: 'detached' });
  await openDialog(page);
  return page.inputValue('#apiKeyInput');
}

async function save(page, key) {
  await page.fill('#apiKeyInput', key);
  await page.click('#settingsSaveBtn');
}

/** Holds every key check until `release()`, and counts them. */
async function holdChecks(context) {
  const held = { count: 0 };
  const released = new Promise((resolve) => { held.release = resolve; });
  await context.route(MODELS, async (route) => {
    held.count += 1;
    await released;
    await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{}' });
  });
  return held;
}

async function withApp(run) {
  const app = await openApp();
  try {
    await unlock(app.page);
    await openDialog(app.page);
    await run(app);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
}

test('a rejected key keeps the old one and says why', () => withApp(async ({ page }) => {
  await save(page, 'BAD');
  await page.getByRole('alert').waitFor();
  assert.match(await page.textContent('#settingsError'), /didn’t accept/);
  assert.equal(await page.isVisible('#settingsModal'), true);
  assert.equal(await page.isEnabled('#settingsSaveBtn'), true);
  assert.equal(await keptKey(page), 'TEST-KEY');
  assert.equal(await page.isVisible('#settingsError'), false);
}));

test('offline, a new key is refused but model names still save', () => withApp(async ({ page, context }) => {
  await context.route(MODELS, (route) => route.abort());
  await save(page, 'OTHER-KEY');
  await page.getByRole('alert').waitFor();
  assert.match(await page.textContent('#settingsError'), /reach Google/);

  await page.fill('#textModelInput', 'my-text-model');
  await save(page, 'TEST-KEY');
  await page.waitForSelector('#settingsModal', { state: 'hidden' });
  assert.equal(await page.evaluate(() => localStorage.getItem('komagen_text_model')), 'my-text-model');
  assert.equal(await keptKey(page), 'TEST-KEY');
}));

test('an accepted key replaces the old one, checked once for a double tap, and stays encrypted', () => withApp(async ({ page, context }) => {
  const held = await holdChecks(context);
  await save(page, 'NEW-KEY');
  assert.equal(await page.textContent('#settingsSaveBtn'), 'Checking…');
  assert.equal(await page.isDisabled('#settingsSaveBtn'), true);
  await page.evaluate(() => document.getElementById('settingsSaveBtn').click());
  await wait(100);
  assert.equal(held.count, 1);
  held.release();
  await page.waitForSelector('#settingsModal', { state: 'hidden' });
  await wait(300);
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes('NEW-KEY'));
  assert.equal(await keptKey(page), 'NEW-KEY');
}));

test('closing the dialog during the check saves nothing', () => withApp(async ({ page, context }) => {
  const held = await holdChecks(context);
  await save(page, 'LATE-KEY');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await openDialog(page);
  assert.equal(await page.textContent('#settingsSaveBtn'), 'Save Settings');
  held.release();
  await wait(300);
  assert.equal(await page.isVisible('#settingsModal'), true);
  assert.equal(await keptKey(page), 'TEST-KEY');
}));

test('an emptied field removes the key and locks', () => withApp(async ({ page }) => {
  await save(page, '');
  await page.waitForSelector('#gateTitle');
  await wait(300);
  await page.reload();
  await page.waitForSelector('#gateTitle');
  assert.equal(await page.inputValue('#gateKey'), '');
}));
