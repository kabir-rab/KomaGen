import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, unlock } from './helpers/app.mjs';

const SUPPORTING = [
  { name: 'Mika Sato', role: 'ally', description: 'short blue hair, green raincoat' },
  { name: 'Old Bram', description: 'white beard, brown apron' },
  { name: 'Lord Vex', role: 'Villain', description: 'tall, silver mask, black cloak' },
  { name: 'Pip', role: 'other', description: 'tiny, red cap' },
  { name: 'Zed', role: 'villain', description: 'never appears' },
];
const PAGES = [
  ['Mika waves at Ren.', 'VEX! Stop!'],
  ['Bram watches the mikado clock and the pipes.', ''],
  ['Pip runs. Ren follows.', ''],
];

const textOf = (body) => JSON.parse(body).contents[0].parts.map((p) => p.text || '').join('\n');
const partsOf = (body) => JSON.parse(body).contents[0].parts;

/** Opens the app with a story of our own, and records the progress labels. */
async function ready({ failPortraits = false } = {}) {
  const app = await openApp();
  const { page, context, gemini } = app;
  await context.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const body = route.request().postData() || '';
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    const json = (value, status = 200) => route.fulfill({ status, headers, body: JSON.stringify(value) });
    if (failPortraits && body.includes('Character reference portrait')) {
      gemini.requests.push(body);
      return json({ error: 'no' }, 500);
    }
    if (!body.includes('responseMimeType')) return route.fallback();
    gemini.requests.push(body);
    const script = body.includes('page_number')
      ? { pages: PAGES.map(([action, dialogue], i) => ({ page_number: i + 1, panels: [{ panel: 1, action, dialogue }] })) }
      : { title: 'Test Tale', synopsis: 'A test.', characters: { hero: { name: 'Ren', description: 'red coat' }, supporting: SUPPORTING } };
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(script) }] } }] });
  });
  await unlock(page);
  await makeHero(page);
  await page.evaluate(() => window.switchTab('create'));
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
  return app;
}

async function generate(app) {
  const { page, gemini } = app;
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
  await page.evaluate(() => {
    window.labels = [];
    new MutationObserver(() => {
      const text = document.getElementById('loaderCount')?.textContent;
      if (text && window.labels.at(-1) !== text) window.labels.push(text);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  const before = gemini.requests.length;
  await page.click('#genComicBtn');
  await page.waitForSelector('#loaderOverlay', { state: 'hidden' });
  await page.waitForFunction(() => window.state.stories.length === 1);
  const sent = gemini.requests.slice(before);
  return {
    portraits: sent.filter((r) => r.includes('Character reference portrait')),
    pages: sent.filter((r) => r.includes('Manga Page')),
    sent,
  };
}

const attached = (body) => partsOf(body).map((p) => p.text?.match(/^Reference portrait of (.+?),/)?.[1]).filter(Boolean);

test('roles are shown and kept; portraits go only to the pages that name the character', async () => {
  const app = await ready();
  const { page } = app;
  try {
    const roles = page.locator('#draftCharacterList [data-role]');
    assert.deepEqual(await roles.allTextContents(), ['Ally', 'Other', 'Villain', 'Other', 'Villain']);
    // Roles are changed on the Cast screen.
    await page.evaluate(() => {
      window.state.cast = window.state.cast.map((c) => (c.name === 'Old Bram' ? { ...c, role: 'ally' } : c));
      window.updateComicGate();
    });
    assert.equal(await roles.nth(1).textContent(), 'Ally');

    const { portraits, pages, sent } = await generate(app);
    // Villain first, then the allies; Pip is over the limit and Zed is in no scene.
    assert.deepEqual(portraits.map((r) => textOf(r).match(/nobody else: (.+?)\./)[1]), ['Lord Vex', 'Mika Sato', 'Old Bram']);
    for (const r of portraits) {
      assert.doesNotMatch(r, /Manga Page/);
      assert.equal(partsOf(r).length, 1);
    }
    assert.equal(pages.length, 3);
    assert.deepEqual(attached(pages[0]), ['Mika Sato', 'Lord Vex']);
    assert.deepEqual(attached(pages[1]), ['Old Bram']);
    assert.deepEqual(attached(pages[2]), []);
    // Each label is followed by its picture; the hero sheet comes first and the previous page last.
    const parts = partsOf(pages[1]);
    assert.match(parts[0].text, /^Character sheet of the hero/);
    assert.match(parts[2].text, /^Reference portrait of Old Bram/);
    assert.ok(parts[3].inlineData);
    assert.match(parts[4].text, /^Previous page/);
    assert.match(textOf(pages[1]), /Old Bram \(ally\)\. Look: white beard, brown apron\./);
    assert.doesNotMatch(textOf(pages[1]), /Pip \(|Mika Sato/);
    assert.match(textOf(pages[2]), /Pip \(supporting character\)\. Look: tiny, red cap\./);
    // The title page shows the villain.
    assert.match(sent.at(-1), /Reference portrait of Lord Vex/);
    const labels = await page.evaluate(() => window.labels);
    assert.deepEqual(labels, ['Drawing Lord Vex', 'Drawing Mika Sato', 'Drawing Old Bram', 'Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3', 'Title page']);
    assert.equal(await page.textContent('#loaderCount').catch(() => ''), '');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a portrait that cannot be drawn does not stop the comic', async () => {
  const app = await ready({ failPortraits: true });
  try {
    const { portraits, pages } = await generate(app);
    assert.equal(portraits.length, 3);
    assert.equal(pages.length, 3);
    assert.deepEqual(attached(pages[0]), []);
    assert.match(textOf(pages[0]), /Lord Vex \(villain\)\. Look: tall, silver mask, black cloak\./);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
