import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock, wait } from './helpers/app.mjs';

test('the page request gives the model no title or page number to draw', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await draftStory(page);
    await page.click('#genComicBtn');
    await page.waitForSelector('#tab-read:not(.hidden)');
    await wait(500);
    const request = app.gemini.requests.find((b) => b.includes('Manga Page'));
    const prompt = JSON.parse(request).contents[0].parts.at(-1).text;
    assert.doesNotMatch(prompt, /Title:|Test Tale/);
    assert.doesNotMatch(prompt, /Page \d|\d of \d/);
    assert.match(prompt, /NEVER draw a title, header, footer, page number or the comic's name/);
    assert.match(prompt, /about 6% of the page height/);
    assert.match(prompt, /DYNAMIC PAGE LAYOUT \(MUST DIFFER FROM ADJACENT PAGES\): .+ — .+, gutters: /);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
