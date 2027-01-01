import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, wait } from './helpers/app.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile Safari/604.1';

test('the install arrow stays away after Skip', async () => {
  const app = await openApp({ userAgent: IPHONE });
  try {
    const skip = app.page.getByRole('button', { name: 'Skip' });
    await skip.click();
    await app.page.reload();
    await wait(1500);
    assert.equal(await skip.count(), 0);
    assert.ok(await app.page.locator('[aria-label="Get the app"]:visible').count());
  } finally {
    await app.close();
  }
});

test('the installed app shows no install button or arrow', async () => {
  const app = await openApp({ userAgent: IPHONE });
  try {
    await app.context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
    await app.page.reload();
    await wait(1500);
    assert.equal(await app.page.getByRole('button', { name: 'Skip' }).count(), 0);
    assert.equal(await app.page.locator('[aria-label="Get the app"]').count(), 0);
  } finally {
    await app.close();
  }
});
