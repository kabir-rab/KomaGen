import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, unlock, wait } from './helpers/app.mjs';

test('a key Google rejects keeps the app locked', async () => {
  const app = await openApp();
  try {
    await app.page.fill('#gateKey', 'BAD');
    await app.page.click('button[type=submit]');
    await app.page.getByRole('alert').waitFor();
    assert.equal(await app.page.locator('#gateTitle').count(), 1);
  } finally {
    await app.close();
  }
});

test('an accepted key is not stored as plain text and survives a reload', async () => {
  const app = await openApp();
  try {
    await unlock(app.page);
    await wait(300);
    assert.ok(!(await app.page.evaluate(() => JSON.stringify(localStorage))).includes('TEST-KEY'));
    await app.page.reload();
    await app.page.waitForSelector('#gateTitle', { state: 'detached' });
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
