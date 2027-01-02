import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHero, openApp, savedProjects, unlock, wait } from './helpers/app.mjs';

const PICTURE = { name: 'biscuit.png', mimeType: 'image/png' };
const textOf = (body) => JSON.parse(body).contents[0].parts.map((p) => p.text || '').join('\n');
const cast = (page) => page.evaluate(() => window.state.cast);
const draft = (page) => page.evaluate(() => window.state.draftScript.characters.supporting);
const fresh = (page) => page.evaluate(() => window.hasStoryDraft());

async function ready() {
  const app = await openApp();
  await unlock(app.page);
  await makeHero(app.page);
  await app.page.evaluate(() => window.switchTab('cast'));
  return app;
}

async function picture(page) {
  // A real picture, so that it can be resized.
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2000; canvas.height = 1000;
    canvas.getContext('2d').fillRect(0, 0, 500, 500);
    return canvas.toDataURL('image/png');
  });
  await page.click('#castChooseBtn');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'I agree, continue' }).click();
  await (await chooser).setFiles({ ...PICTURE, buffer: Buffer.from(url.split(',')[1], 'base64') });
  await page.waitForSelector('#castPhoto');
}

/** A new character, through the name step. */
async function add(page, name, { role, pet = false } = {}) {
  await page.click('#castAddBtn');
  await page.fill('#castName', name);
  if (role) await page.selectOption('#castRole', role);
  if (pet) await page.click('#castKindPet');
  await page.click('#castNextBtn');
}

async function describeThem(page, text) {
  await page.click('#castModeText');
  await page.fill('#castDesc', text);
}

const step = (page) => page.textContent('#castFlowSubtitle');
const toStep = (page, n) => page.click(`#castDot${n}`);

async function draw(app) {
  const before = app.gemini.requests.length;
  await app.page.click('#castDrawBtn');
  await app.page.waitForSelector('#castPortrait');
  await app.page.waitForSelector('#loaderOverlay', { state: 'hidden' });
  const sent = app.gemini.requests.slice(before);
  assert.equal(sent.length, 1);
  return sent[0];
}

async function draftScenes(page) {
  await page.click('#castContinueBtn');
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
}

async function createScenes(page) {
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

const edit = async (page, name) => {
  await page.evaluate(() => window.switchTab('cast'));
  await page.locator('#castList [data-edit]', { hasText: name }).click();
};

test('a character with a picture: consent, likeness, outdated portraits, saving and deleting', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await page.click('#castAddBtn');
    assert.match(await step(page), /Step 1 of 4 · Choose a Name/);
    assert.equal(await page.isDisabled('#castNextBtn'), true);
    assert.equal(await page.isDisabled('#castDot2'), true);
    assert.equal(await page.locator('#castDesc').count(), 0);
    await page.fill('#castName', 'Ren');
    assert.match(await page.textContent('#castEditor'), /That is your hero’s name/);
    await page.fill('#castName', 'Biscuit the dog');
    await page.selectOption('#castRole', 'ally');
    await page.click('#castKindPet');
    await page.click('#castNextBtn');
    assert.match(await step(page), /Step 2 of 4 · Creation Mode/);
    await page.click('#castModePicture');
    assert.match(await step(page), /Step 3 of 4 · Upload Image/);
    assert.equal(await page.isDisabled('#castDrawBtn'), true);
    assert.equal(await page.locator('#castDesc').count(), 0);
    await picture(page);
    assert.equal(await page.getAttribute('#castLikeness', 'aria-checked'), 'true');
    assert.equal(await page.evaluate(() => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.width);
      img.src = window.state.cast[0].photo;
    })), 1024);
    // No description box, with the toggle on or off.
    assert.equal(await page.locator('#castDesc').count(), 0);
    await page.click('#castLikeness');
    assert.equal(await page.locator('#castDesc').count(), 0);
    await page.click('#castLikeness');

    let request = await draw(app);
    assert.ok(JSON.parse(request).contents[0].parts[0].inlineData);
    assert.match(textOf(request), /Character reference portrait.*Redraw exactly this subject/s);
    assert.match(await step(page), /Step 4 of 4 · Customize & Iterate/);
    // A pet has no hairstyle or skin tone.
    assert.equal(await page.locator('#castHairStyle, #castSkinSwatches').count(), 0);
    assert.equal(await page.locator('#castDesc').count(), 0);
    assert.match(await page.textContent('#castDrawBtn'), /Redraw from picture/);

    await toStep(page, 3);
    await page.click('#castLikeness');
    await page.waitForSelector('#castOutdated');
    assert.equal(app.gemini.requests.filter((r) => r.includes('Character reference portrait')).length, 1);
    request = await draw(app);
    assert.match(textOf(request), /stylise them freely/);
    assert.doesNotMatch(textOf(request), /Redraw exactly/);
    await page.waitForSelector('#castOutdated', { state: 'detached' });

    await page.click('#castPortrait');
    await page.waitForSelector('#lightboxModal:not(.hidden)');
    await page.evaluate(() => window.closeLightbox());

    await page.click('#castDoneBtn');
    assert.match(await page.textContent('#castList'), /Biscuit the dog.*Ally.*uploaded picture/s);
    await wait(1500);
    const [project] = await savedProjects(page);
    assert.equal(project.data.cast[0].photo.blob.startsWith('image/'), true);
    assert.deepEqual([project.data.cast[0].kind, project.data.cast[0].mode, project.data.cast[0].keepLikeness], ['pet', 'upload', false]);

    // A named character opens on Mode, their picture highlighted. Text mode asks before removing the picture.
    await edit(page, 'Biscuit');
    assert.match(await step(page), /Step 2 of 4/);
    assert.equal(await page.getAttribute('#castModePicture', 'aria-pressed'), 'true');
    await page.click('#castModeText');
    await page.click('#confirmCancelBtn');
    assert.ok((await cast(page))[0].photo);
    assert.match(await step(page), /Step 2 of 4/);
    await page.click('#castModeText');
    await page.click('#confirmOkBtn');
    await page.waitForSelector('#castDesc');
    assert.equal((await cast(page))[0].photo, null);
    assert.equal((await cast(page))[0].mode, 'text');
    await page.waitForSelector('#castOutdated');
    await page.click('#castDeleteBtn');
    await page.click('#confirmOkBtn');
    await page.waitForSelector('#castAddBtn');
    assert.deepEqual(await cast(page), []);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the cast reaches the storyline, and stays linked through edits on either screen', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await add(page, 'Lord Vex', { role: 'villain' });
    await describeThem(page, 'silver mask');
    await page.click('#castBackBtn');
    await draftScenes(page);
    const request = app.gemini.requests.at(-1);
    assert.match(textOf(request), /Use these characters, with these exact names/);
    assert.match(textOf(request), /"name":"Lord Vex","role":"villain","description":"silver mask"/);
    let list = await draft(page);
    assert.deepEqual(list.map((c) => c.name), ['Mika', 'Lord Vex']);
    const id = (await cast(page))[0].id;
    assert.equal(list[1].id, id);
    // A character the story made up joins the cast at once, with its row linked to it.
    assert.deepEqual((await cast(page)).map((c) => c.name), ['Lord Vex', 'Mika']);
    assert.equal((await cast(page))[1].id, list[0].id);
    const card = page.locator(`#draftCharacterList [data-cast-id="${id}"]`);
    await createScenes(page);

    // A portrait alone leaves the scenes as they are.
    await edit(page, 'Lord Vex');
    await page.click('#castModeText');
    await draw(app);
    assert.equal(await fresh(page), true);

    // Renaming keeps the link and the portrait. The new name follows into the story, so the scenes stay current.
    await toStep(page, 1);
    await page.fill('#castName', 'Lady Vex');
    await page.evaluate(() => { window.switchTab('create'); window.setStoryStep(2); });
    assert.equal((await cast(page))[0].id, id);
    assert.ok((await cast(page))[0].portrait);
    assert.equal((await draft(page))[1].id, id);
    assert.equal(await card.locator('[data-name]').textContent(), 'Lady Vex');
    assert.equal(await fresh(page), true);

    // And editing on the cast screen shows in the storyline.
    await edit(page, 'Lady Vex');
    await toStep(page, 3);
    await page.fill('#castDesc', 'gold mask');
    assert.equal((await draft(page))[1].description, 'gold mask');
    assert.equal(await card.locator('[data-look]').textContent(), 'Your description: gold mask');
    await page.click('#castBackBtn');

    // A story character is edited and drawn like any other, and stays the same one.
    assert.equal(await page.locator('#castList li').count(), 2);
    await edit(page, 'Mika');
    await page.click('#castModeText');
    await page.fill('#castDesc', 'blue hair');
    await draw(app);
    assert.deepEqual((await cast(page)).map((c) => [c.name, c.description]), [['Lady Vex', 'gold mask'], ['Mika', 'blue hair']]);
    assert.equal((await cast(page))[1].id, (await draft(page))[0].id);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

const partsOf = (body) => JSON.parse(body).contents[0].parts;
const urlOf = (part) => `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
const idle = (page) => page.waitForSelector('#loaderOverlay', { state: 'hidden' });

/** Answers change requests with a picture of another size, so that the old and new portraits differ. */
async function answerChanges(app) {
  const control = { fail: false, before: null };
  const data = await app.page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 30; canvas.height = 20;
    canvas.getContext('2d').fillRect(0, 0, 10, 10);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await app.page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const body = route.request().postData() || '';
    if (!body.includes('Change ONLY this')) return route.fallback();
    app.gemini.requests.push(body);
    if (control.before) await control.before();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    const reply = { candidates: [{ content: { parts: control.fail ? [{ text: 'no' }] : [{ inlineData: { mimeType: 'image/png', data } }] } }] };
    return route.fulfill({ status: 200, headers, body: JSON.stringify(reply) });
  });
  return control;
}

async function change(app, text) {
  const before = app.gemini.requests.length;
  await app.page.fill('#castChange', text);
  await app.page.click('#castChangeBtn');
  await idle(app.page);
  const sent = app.gemini.requests.slice(before);
  assert.equal(sent.length, 1);
  return sent[0];
}

test('likeness is kept: a locked drawing, described changes, redraw, undo and a new picture', async () => {
  const app = await ready();
  const { page } = app;
  try {
    const control = await answerChanges(app);
    await add(page, 'Biscuit');
    await describeThem(page, 'purple spots');
    await page.click('#castChangeModeBtn');
    await page.click('#castModePicture');
    await picture(page);
    assert.equal(await page.locator('#castChange').count(), 0);

    // The picture is sent, the description is not, and no page shape is asked for.
    let request = await draw(app);
    const [{ photo, portrait: first }] = await cast(page);
    assert.equal(partsOf(request).length, 2);
    assert.equal(urlOf(partsOf(request)[0]), photo);
    assert.match(textOf(request), /Redraw exactly this subject/);
    assert.doesNotMatch(textOf(request), /purple spots/);
    assert.deepEqual(JSON.parse(request).generationConfig, { responseModalities: ['TEXT', 'IMAGE'] });
    assert.equal(await page.isDisabled('#castChangeBtn'), true);
    assert.equal(await page.locator('#castUndoBtn').count(), 0);

    // A change sends the portrait, then the picture.
    request = await change(app, 'remove the pet');
    assert.deepEqual(partsOf(request).slice(0, 2).map(urlOf), [first, photo]);
    assert.match(textOf(request), /Change ONLY this: "remove the pet"/);
    assert.doesNotMatch(textOf(request), /purple spots/);
    assert.deepEqual(JSON.parse(request).generationConfig, { responseModalities: ['TEXT', 'IMAGE'] });
    const [edited] = await cast(page);
    assert.notEqual(edited.portrait, first);
    assert.deepEqual(edited.changes, ['remove the pet']);
    assert.equal(await page.inputValue('#castChange'), '');
    assert.match(await page.textContent('#castChanges'), /remove the pet/);

    // A failed change keeps the portrait and what was typed.
    control.fail = true;
    await change(app, 'blue hair');
    await page.waitForSelector('#castEditor [role="alert"]');
    assert.deepEqual((await cast(page))[0].changes, ['remove the pet']);
    assert.equal((await cast(page))[0].portrait, edited.portrait);
    assert.equal(await page.inputValue('#castChange'), 'blue hair');
    control.fail = false;

    // Changes are saved with the project.
    await wait(1500);
    const [project] = await savedProjects(page);
    assert.deepEqual(project.data.cast[0].changes, ['remove the pet']);
    assert.equal(project.data.cast[0].history[0].portrait.blob.startsWith('image/'), true);

    // Redrawing keeps the changes.
    request = await draw(app);
    await idle(page);
    assert.match(textOf(request), /Apply these changes the user asked for.*"remove the pet"/s);
    assert.deepEqual((await cast(page))[0].changes, ['remove the pet']);

    await change(app, 'chubbier');
    assert.deepEqual((await cast(page))[0].changes, ['remove the pet', 'chubbier']);
    const requests = app.gemini.requests.length;
    await page.click('#castUndoBtn');
    assert.deepEqual((await cast(page))[0].changes, ['remove the pet']);
    // The redraw and the change before it can still be undone.
    assert.equal((await cast(page))[0].history.length, 2);
    assert.equal(app.gemini.requests.length, requests);

    // With likeness off the portrait is outdated: no changes until it is redrawn, and the redraw keeps them.
    await toStep(page, 3);
    await page.click('#castLikeness');
    await toStep(page, 4);
    await page.fill('#castChange', 'a hat');
    assert.equal(await page.isDisabled('#castChangeBtn'), true);
    request = await draw(app);
    await idle(page);
    assert.match(textOf(request), /stylise them freely.*"remove the pet"/s);
    assert.equal(await page.isDisabled('#castChangeBtn'), false);

    // A new picture, or none, starts again.
    await toStep(page, 3);
    await page.click('#castRemovePhoto');
    assert.deepEqual((await cast(page))[0].changes, []);
    await toStep(page, 4);
    assert.equal(await page.locator('#castChanges').count(), 0);
    await toStep(page, 2);
    await page.click('#castModeText');

    // Without a picture, only the portrait is sent with a change, and a redraw keeps it.
    await draw(app);
    await idle(page);
    request = await change(app, 'a red collar');
    assert.equal(partsOf(request).length, 2);
    request = await draw(app);
    await idle(page);
    assert.match(textOf(request), /purple spots.*"a red collar"/s);

    // A character who has gone while the change was being made stays gone.
    control.before = () => page.evaluate(() => { window.state.cast = []; });
    await change(app, 'a scarf');
    assert.deepEqual(await cast(page), []);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

/** A drawn character from a description, left on their portrait. */
async function drawn(app, name, options) {
  await add(app.page, name, options);
  await describeThem(app.page, 'plain');
  await draw(app);
  await idle(app.page);
}

async function apply(app) {
  const before = app.gemini.requests.length;
  await app.page.click('#castChangeBtn');
  await idle(app.page);
  return textOf(app.gemini.requests.slice(before)[0]);
}

test('picked presets become the same words as for the hero; a pet has fur', async () => {
  const app = await ready();
  const { page } = app;
  try {
    await answerChanges(app);
    await drawn(app, 'Mika');
    assert.equal(await page.isDisabled('#castChangeBtn'), true);
    await page.selectOption('#castHairStyle', 'bob');
    await page.selectOption('#castOutfit', 'armor');
    await page.click('#castHairSwatches [aria-label="Hair Color: Silver"]');
    await page.click('#castSkinSwatches [aria-label="Skin Tone: Tan"]');
    await page.fill('#castChange', 'a scar');
    let request = await apply(app);
    assert.match(request, /change the hairstyle to bob-cut hair and the hair colour to silver; change the skin tone to tan skin; change the outfit to: neon armor; a scar/);
    assert.deepEqual((await cast(page))[0].changes, ['hairstyle: bob-cut hair; hair colour: silver; skin: tan skin; outfit: neon armor; a scar']);
    // The picks are forgotten once used.
    assert.equal(await page.inputValue('#castHairStyle'), '');
    assert.equal(await page.isDisabled('#castChangeBtn'), true);
    await page.click('#castDoneBtn');

    await drawn(app, 'Pip', { pet: true });
    await page.selectOption('#castOutfit', 'cloak');
    await page.click('#castHairSwatches [aria-label="Fur Color: Amber"]');
    request = await apply(app);
    assert.match(request, /change only the fur colour to amber gold; keep the same coat length, pattern, markings and shape; dress them in: wanderer cloak/);
    assert.deepEqual((await cast(page))[1].changes, ['fur colour: amber gold; outfit: wanderer cloak']);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the description of a character with a picture is kept, but not shown on the story screen or sent', async () => {
  const app = await ready();
  const { page, gemini } = app;
  try {
    await add(page, 'Biscuit');
    await describeThem(page, 'purple spots');
    await page.click('#castBackBtn');
    await draftScenes(page);
    const look = page.locator('#draftCharacterList [data-character]', { hasText: 'Biscuit' }).locator('[data-look]');
    assert.equal(await look.textContent(), 'Your description: purple spots');

    await edit(page, 'Biscuit');
    await page.click('#castModePicture');
    await picture(page);
    await page.evaluate(() => window.switchTab('create'));
    assert.equal(await look.textContent(), 'Real likeness from picture');

    // Neither the portrait (likeness off), the scenes, the pages nor a new storyline is told of it.
    await edit(page, 'Biscuit');
    await toStep(page, 3);
    await page.click('#castLikeness');
    const portrait = await draw(app);
    assert.doesNotMatch(textOf(portrait), /purple spots/);
    const before = gemini.requests.length;
    await page.evaluate(() => { window.switchTab('create'); window.setStoryStep(2); });
    await createScenes(page);
    await page.click('#genComicBtn');
    await idle(page);
    await page.waitForFunction(() => window.state.stories.length === 1);
    await page.evaluate(() => { window.switchTab('create'); window.setStoryStep(1); });
    await page.click('#draftStoryBtn');
    await page.waitForSelector('#story-step-2:not(.hidden)');
    const sent = gemini.requests.slice(before);
    assert.ok(sent.length >= 3);
    for (const request of sent) assert.doesNotMatch(textOf(request), /purple spots/);
    assert.equal((await cast(page))[0].description, 'purple spots');

    // Without the picture the description is shown again.
    await edit(page, 'Biscuit');
    await toStep(page, 3);
    await page.click('#castRemovePhoto');
    await page.evaluate(() => { window.switchTab('create'); window.setStoryStep(2); });
    assert.equal(await look.textContent(), 'Your description: purple spots');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
