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
  await page.click('#castModePicture');
  await page.click('#castChooseBtn');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'I agree, continue' }).click();
  await (await chooser).setFiles({ ...PICTURE, buffer: Buffer.from(url.split(',')[1], 'base64') });
  await page.waitForSelector('#castPhoto');
}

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
    assert.equal(await page.isDisabled('#castDrawBtn'), true);
    await page.fill('#castName', 'Biscuit the dog');
    await page.selectOption('#castRole', 'ally');
    await picture(page);
    assert.equal(await page.getAttribute('#castLikeness', 'aria-checked'), 'true');
    assert.equal(await page.evaluate(() => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.width);
      img.src = window.state.cast[0].photo;
    })), 1024);

    let request = await draw(app);
    assert.ok(JSON.parse(request).contents[0].parts[0].inlineData);
    assert.match(textOf(request), /Character reference portrait.*Redraw exactly this subject/s);
    // The picture decides their look, so a description changes nothing.
    await page.fill('#castDesc', 'one floppy ear');
    await page.waitForSelector('#castDescLocked');
    assert.equal(await page.locator('#castOutdated').count(), 0);
    await page.click('#castLikeness');
    await page.waitForSelector('#castOutdated');
    assert.equal(await page.locator('#castDescLocked').count(), 0);
    assert.equal(app.gemini.requests.filter((r) => r.includes('Character reference portrait')).length, 1);
    request = await draw(app);
    assert.match(textOf(request), /stylise them freely.*one floppy ear/s);
    assert.doesNotMatch(textOf(request), /Redraw exactly/);
    assert.equal(await page.locator('#castOutdated').count(), 0);

    await page.click('#castPortrait');
    await page.waitForSelector('#lightboxModal:not(.hidden)');
    await page.evaluate(() => window.closeLightbox());

    await page.click('#castDoneBtn');
    assert.match(await page.textContent('#castList'), /Biscuit the dog.*Ally.*uploaded picture/s);
    await wait(1500);
    const [project] = await savedProjects(page);
    assert.equal(project.data.cast[0].photo.blob.startsWith('image/'), true);

    await edit(page, 'Biscuit');
    await page.click('#castRemovePhoto');
    assert.equal((await cast(page))[0].photo, null);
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
    await page.click('#castAddBtn');
    await page.fill('#castName', 'Lord Vex');
    await page.selectOption('#castRole', 'villain');
    await page.fill('#castDesc', 'silver mask');
    await page.click('#castDoneBtn');
    await draftScenes(page);
    const request = app.gemini.requests.at(-1);
    assert.match(textOf(request), /Use these characters, with these exact names/);
    assert.match(textOf(request), /"name":"Lord Vex","role":"villain","description":"silver mask"/);
    let list = await draft(page);
    assert.deepEqual(list.map((c) => c.name), ['Mika', 'Lord Vex']);
    const id = (await cast(page))[0].id;
    assert.equal(list[1].id, id);
    await createScenes(page);

    // A portrait alone leaves the scenes as they are.
    await edit(page, 'Lord Vex');
    await draw(app);
    assert.equal(await fresh(page), true);

    // Renaming in the storyline keeps the portrait.
    await page.evaluate(() => { window.switchTab('create'); window.setStoryStep(2); });
    const row = page.locator('#draftCharacterList [data-character]').nth(1);
    await row.locator('[data-field="name"]').fill('Lady Vex');
    await edit(page, 'Lady Vex');
    assert.equal((await cast(page))[0].id, id);
    assert.ok((await cast(page))[0].portrait);
    assert.equal(await fresh(page), false);

    // And editing on the cast screen shows in the storyline.
    await page.fill('#castDesc', 'gold mask');
    assert.equal((await draft(page))[1].description, 'gold mask');
    assert.equal(await row.locator('[data-field="description"]').inputValue(), 'gold mask');
    await page.click('#castDoneBtn');

    // A storyline character joins the cast only with a picture.
    assert.equal(await page.locator('#castList li').count(), 2);
    await edit(page, 'Mika');
    await page.fill('#castDesc', 'blue hair');
    assert.equal((await cast(page)).length, 1);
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
    await page.click('#castAddBtn');
    await page.fill('#castName', 'Biscuit');
    await page.fill('#castDesc', 'purple spots');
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
    assert.equal(await page.locator('#castUndoBtn').count(), 0);
    assert.equal(app.gemini.requests.length, requests);

    // With likeness off the portrait is outdated: no changes until it is redrawn, and the redraw keeps them.
    await page.click('#castLikeness');
    await page.fill('#castChange', 'a hat');
    assert.equal(await page.isDisabled('#castChangeBtn'), true);
    request = await draw(app);
    await idle(page);
    assert.match(textOf(request), /stylise them freely.*"remove the pet"/s);
    assert.equal(await page.isDisabled('#castChangeBtn'), false);

    // A new picture, or none, starts again.
    await page.click('#castRemovePhoto');
    assert.deepEqual((await cast(page))[0].changes, []);
    assert.equal(await page.locator('#castChanges').count(), 0);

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
