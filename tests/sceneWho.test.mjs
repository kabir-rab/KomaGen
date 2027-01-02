import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, unlock } from './helpers/app.mjs';

// Bix has a picture with likeness on, Nia one with likeness off, Rex none.
const MEMBERS = [
  { id: 'm-bix', name: 'Bix', role: 'ally', description: 'brown spotted terrier', keepLikeness: true, photo: true },
  { id: 'm-nia', name: 'Nia', role: 'ally', description: 'long black braid', keepLikeness: false, photo: true },
  { id: 'm-rex', name: 'Rex', role: 'villain', description: 'silver mask', keepLikeness: true, photo: false },
];

const promptOf = (body) => JSON.parse(body).contents[0].parts.at(-1).text;
const given = (prompt, marker) => JSON.parse(prompt.split(marker)[1].split('\n')[0]);
const RULE = /In the synopsis and in panel actions, do not describe the appearance \(hair, face, build, clothes, colours\) of the hero/;

async function written(members) {
  const app = await openApp();
  const { page, context, gemini } = app;
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('responseMimeType')) return route.fallback();
    gemini.requests.push(body);
    const script = body.includes('page_number')
      ? { pages: [{ page_number: 1, panels: [{ panel: 1, action: 'The dog barks.', dialogue: '', characters: ['Bix'] }] }] }
      : { title: 'Test Tale', synopsis: 'A test.', characters: { hero: { name: 'Ren', description: 'red coat' }, supporting: [{ name: 'Bix', description: 'made up' }] } };
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    return route.fulfill({ status: 200, headers, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(script) }] } }] }) });
  });
  await unlock(page);
  await makeHero(page);
  await page.evaluate((list) => {
    window.state.cast = list.map((m) => ({ ...m, photo: m.photo ? 'data:image/png;base64,AAAA' : null, portrait: null }));
  }, members);
  await page.evaluate(() => window.switchTab('create'));
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
  const [storyline, scenes] = gemini.requests.filter((r) => r.includes('responseMimeType')).map(promptOf);
  return { app, storyline, scenes };
}

test('the description of a character with a picture is sent to neither writing request, and is kept', async () => {
  const { app, storyline, scenes } = await written(MEMBERS);
  try {
    assert.deepEqual(given(storyline, 'Project characters: '), [
      { name: 'Bix', role: 'ally', description: '', hasPicture: true },
      { name: 'Nia', role: 'ally', description: '', hasPicture: true },
      { name: 'Rex', role: 'villain', description: 'silver mask' },
    ]);
    assert.deepEqual(given(scenes, 'Confirmed storyline: ').characters.supporting, [
      { name: 'Bix', role: 'ally' },
      { name: 'Nia', role: 'ally' },
      { name: 'Rex', role: 'villain', description: 'silver mask' },
    ]);
    for (const prompt of [storyline, scenes]) {
      assert.ok(!prompt.includes('brown spotted terrier'));
      assert.ok(!prompt.includes('long black braid'));
      assert.match(prompt, RULE);
      assert.match(prompt, /whose look comes from a picture: Bix, Nia\./);
    }

    const kept = await app.page.evaluate(() => ({
      cast: window.state.cast.find((c) => c.id === 'm-bix').description,
      row: window.state.draftScript.characters.supporting.find((c) => c.id === 'm-bix').description,
    }));
    assert.deepEqual(kept, { cast: 'brown spotted terrier', row: 'brown spotted terrier' });
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the scene request asks who is visible in each panel, and the answer is kept', async () => {
  const { app, storyline, scenes } = await written([]);
  try {
    assert.match(scenes, /"dialogue": "\.\.\.", "characters": \["\.\.\."\]\}/);
    assert.match(scenes, /In each panel's "characters", list the exact names of the supporting characters visible in it/);
    assert.match(scenes, /"the dog" or "she"/);
    // With nobody in the cast, only the hero's look is ruled out, and descriptions go as before.
    for (const prompt of [storyline, scenes]) {
      assert.match(prompt, RULE);
      assert.doesNotMatch(prompt, /whose look comes from a picture:/);
    }
    assert.equal(given(scenes, 'Confirmed storyline: ').characters.supporting[0].description, 'made up');
    assert.deepEqual(await app.page.evaluate(() => window.state.draftScript.pages[0].panels[0].characters), ['Bix']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
