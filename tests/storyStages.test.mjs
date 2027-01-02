import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock } from './helpers/app.mjs';

const texts = (app) => app.gemini.requests.filter((r) => r.includes('responseMimeType')).map((r) => JSON.parse(r).contents[0].parts[0].text);
const isScenes = (t) => t.includes('page_number');
const shown = (page, id) => page.isVisible(`#${id}`);

async function ready(app) {
  await unlock(app.page);
  await makeHero(app.page);
  await draftStory(app.page);
}

const names = (page) => page.locator('#draftCharacterList [data-name]').allTextContents();
const looks = (page) => page.locator('#draftCharacterList [data-look]').allTextContents();
const newTags = (page) => page.locator('#draftCharacterList [data-new]').count();

// Stands in for the Cast screen, which is where a character is changed.
const edit = (page, name, fields) => page.evaluate(([who, next]) => {
  window.state.cast = window.state.cast.map((c) => (c.name === who ? { ...c, ...next } : c));
  window.updateComicGate();
}, [name, fields]);

async function storyline(page) {
  await page.evaluate(() => window.switchTab('create'));
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
}

async function recreate(page) {
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

test('scenes come from a second request made from the confirmed storyline', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await page.evaluate(() => window.switchTab('create'));
    await page.fill('#storyPrompt', 'a walk');
    await page.click('#draftStoryBtn');
    await page.waitForSelector('#story-step-2:not(.hidden)');
    assert.equal(texts(app).length, 1);
    assert.equal(isScenes(texts(app)[0]), false, 'the first request asks for no pages');
    assert.equal(await page.textContent('#draftHeroName'), 'Ren');
    assert.deepEqual(await names(page), ['Mika']);
    assert.deepEqual(await looks(page), ['From the story: a friend']);
    assert.equal(await newTags(page), 1);
    assert.equal(await page.locator('#draftCharacterList input, #draftCharacterList textarea, #draftCharacterList select').count(), 0);
    assert.equal(await page.textContent('#draftHeroDesc'), 'Your description: red coat');
    for (const target of ['[data-edit-hero]', '[data-edit-member]', '[data-remove-member]', '#addFromCastBtn', '#newStoryCharacterBtn']) {
      assert.ok((await page.locator(target).boundingBox()).height >= 44, target);
    }

    await page.evaluate(() => window.setStoryStep(3));
    assert.equal(await shown(page, 'story-step-2'), true, 'step 3 needs scenes');

    await page.fill('#draftSynopsisInput', 'Ren and Mika find a bloody map.');
    await edit(page, 'Mika', { name: 'Juno' });
    assert.equal(await page.inputValue('#draftSynopsisInput'), 'Ren and Juno find a bloody map.', 'the new name follows');
    await page.evaluate(() => {
      window.state.cast = [...window.state.cast, { id: 'bo', name: '"><img src=x> Bo', role: 'other', description: '<b>tall</b>', photo: null, portrait: null }];
      window.updateComicGate();
    });
    await page.click('#addFromCastBtn');
    await page.click('[data-add-member="bo"]');
    assert.deepEqual(await looks(page), ['From the story: a friend', 'Your description: <b>tall</b>']);
    assert.equal(await page.locator('#draftCharacterList img, #draftCharacterList b').count(), 0);
    await recreate(page);
    const scenes = texts(app)[1];
    assert.ok(isScenes(scenes));
    assert.match(scenes, /Juno/);
    assert.doesNotMatch(scenes, /Mika/);
    assert.match(scenes, /Use exactly these character names/);
    assert.match(scenes, /\[filtered\]/, 'edited text is cleaned');

    // Going back and forth without changes asks for nothing more.
    await page.evaluate(() => window.setStoryStep(2));
    assert.equal(await shown(page, 'sceneStaleNote'), false);
    await recreate(page);
    assert.equal(texts(app).length, 2);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('changing anything the scenes were written from makes them stale', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    const changes = {
      synopsis: () => page.fill('#draftSynopsisInput', 'Something else.'),
      role: () => edit(page, 'Mika', { role: 'villain' }),
      removed: () => page.click('#draftCharacterList [data-remove-member]'),
      pages: () => page.evaluate(() => { window.state.pageCount = 3; }),
      genre: () => page.evaluate(() => { window.state.genreId = 'none-of-these'; }),
      style: () => page.evaluate(() => { window.state.styleId = 'none-of-these'; }),
      direction: () => page.evaluate(() => window.toggleRTL()),
      hero: () => page.evaluate(() => { window.state.hero.name = 'Kai'; }),
    };
    // A new title, name or look keeps the scenes, and any edits made to them.
    await page.evaluate(() => window.setStoryStep(2));
    await page.fill('#draftTitleInput', 'Another Tale');
    await edit(page, 'Mika', { description: 'a rival' });
    await edit(page, 'Mika', { name: 'Juno' });
    await edit(page, 'Juno', { name: 'Mika' });
    await page.evaluate(() => { window.state.hero.description = 'blue coat'; });
    await page.evaluate(() => window.setStoryStep(3));
    assert.equal(await shown(page, 'story-step-3'), true);
    for (const [what, change] of Object.entries(changes)) {
      await page.evaluate(() => window.setStoryStep(2));
      await change();
      await page.evaluate(() => window.setStoryStep(3));
      assert.equal(await shown(page, 'story-step-2'), true, `${what}: kept off step 3`);
      assert.equal(await shown(page, 'sceneStaleNote'), true, `${what}: says so`);
      assert.equal(await page.isDisabled('#genComicBtn'), true, `${what}: cannot generate`);
      const before = app.gemini.requests.length;
      await page.evaluate(() => window.renderComicPages());
      assert.equal(app.gemini.requests.length, before, `${what}: nothing drawn from old scenes`);
      await recreate(page);
      assert.equal(await page.isDisabled('#genComicBtn'), false, `${what}: current again`);
    }
  } finally {
    await app.close();
  }
});

test('a character already in the Cast keeps their own details, and the New tag goes once edited', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await page.evaluate(() => {
      window.state.cast = [{ id: 'mika', name: 'Mika', role: 'villain', description: '', photo: 'data:image/png;base64,iVBORw0KGgo=', portrait: null, keepLikeness: true, changes: ['a bit chubbier'] }];
    });
    await storyline(page);
    assert.deepEqual(await names(page), ['Mika']);
    assert.deepEqual(await looks(page), ['Real likeness from picture · a bit chubbier']);
    assert.equal(await page.textContent('#draftCharacterList [data-role]'), 'Villain');
    assert.equal(await newTags(page), 0);
    assert.equal(await page.evaluate(() => window.state.cast[0].description), '', 'the story writer changes nothing');
    await edit(page, 'Mika', { keepLikeness: false });
    assert.deepEqual(await looks(page), ['From picture · a bit chubbier']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('removing, adding and drafting again keeps one of each character', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await makeHero(page);
    await storyline(page);
    const cast = () => page.evaluate(() => window.state.cast.map((c) => c.name));
    const redraft = async () => {
      await page.evaluate(() => window.setStoryStep(1));
      await storyline(page);
    };
    assert.deepEqual(await cast(), ['Mika']);
    // An untouched character of the last draft is replaced, not piled up.
    await redraft();
    assert.deepEqual([await cast(), await names(page), await newTags(page)], [['Mika'], ['Mika'], 1]);

    await edit(page, 'Mika', { description: 'a tall friend' });
    assert.deepEqual([await looks(page), await newTags(page)], [['Your description: a tall friend'], 0]);

    // Removed from the story: still in the Cast, and a new draft is not told of them.
    await page.click('#draftCharacterList [data-remove-member]');
    assert.deepEqual([await names(page), await cast()], [[], ['Mika']]);
    await page.click('#addFromCastBtn');
    await page.click('[data-add-member]');
    assert.deepEqual(await names(page), ['Mika']);

    // A deleted character leaves the story.
    await page.evaluate(() => { window.state.cast = []; window.updateComicGate(); });
    assert.deepEqual([await names(page), await cast()], [[], []]);

    // One made with “+ New character” is in the story on the way back.
    await page.click('#newStoryCharacterBtn');
    await page.evaluate(() => {
      window.state.cast = [...window.state.cast, { id: 'pip', name: 'Pip', role: 'ally', description: 'red cap', photo: null, portrait: null }];
      window.switchTab('create');
    });
    await page.waitForSelector('#draftCharacterList [data-cast-id="pip"]');
    assert.deepEqual(await names(page), ['Pip']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a rename follows into the scenes, and half-typed names do not', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    await page.evaluate(() => {
      const draft = window.state.draftScript;
      draft.title = 'Mika and the map';
      document.getElementById('draftTitleInput').value = draft.title;
      draft.pages[0].panels[0] = { panel: 1, action: 'Mika waves. Mikado clock.', dialogue: 'MIKA!', characters: ['Mika'] };
      window.switchTab('cast');
    });
    // As typed on the Cast screen, one letter at a time.
    for (const name of ['Mik', 'M', '', 'J', 'Ju']) await edit(page, await page.evaluate(() => window.state.cast[0].name), { name });
    await edit(page, 'Ju', { name: 'Juno' });
    await page.evaluate(() => window.switchTab('create'));
    await page.waitForFunction(() => window.state.draftScript.title === 'Juno and the map');
    assert.deepEqual(await page.evaluate(() => window.state.draftScript.pages[0].panels[0]),
      { panel: 1, action: 'Juno waves. Mikado clock.', dialogue: 'JUNO!', characters: ['Juno'] });
    assert.equal(await page.evaluate(() => window.hasStoryDraft()), true);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('a storyline saved before characters had their own cards opens as it was', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    // As an earlier version saved it: no members, and the hero's description in the scenes' key.
    await page.evaluate(() => {
      const draft = window.state.draftScript;
      const key = JSON.parse(draft.scenesKey);
      key[1].hero.description = 'red coat';
      draft.scenesKey = JSON.stringify(key);
      draft.characters.supporting = [{ name: 'Mika', role: 'other', description: 'a friend' }, { name: '', role: 'other', description: '' }];
      window.state.cast = [];
      window.setStoryStep(2);
    });
    assert.deepEqual([await names(page), await newTags(page)], [['Mika'], 0]);
    assert.equal(await page.evaluate(() => window.hasStoryDraft()), true);
    assert.deepEqual(await page.evaluate(() => window.state.cast.map((c) => [c.name, c.description])), [['Mika', 'a friend']]);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('reset and starting fresh clear the characters', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await ready(app);
    await page.evaluate(() => window.clearStory());
    assert.equal(await page.evaluate(() => window.state.draftScript), null);
    assert.equal(await page.locator('#draftCharacterList [data-character]').count(), 0);
    assert.equal(await page.textContent('#draftHeroName'), '');
  } finally {
    await app.close();
  }
});
