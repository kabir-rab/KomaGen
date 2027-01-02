// Going back through the steps of both character editors, and doing them again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, makeHero, openApp, openProjectCard, savedHero, unlock, wait } from './helpers/app.mjs';

const idle = (page) => page.waitForSelector('#loaderOverlay', { state: 'hidden' });
const hero = (page) => page.evaluate(() => window.state.hero);
const member = (page) => page.evaluate(() => window.state.cast[0]);
const textOf = (body) => JSON.parse(body).contents[0].parts.map((p) => p.text || '').join('\n');

/** Every drawing asked for is a new size, so that one portrait can be told from another. */
async function distinctDrawings(app) {
  let size = 20;
  await app.page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const body = route.request().postData() || '';
    if (!route.request().url().includes(':generateContent') || body.includes('responseMimeType')) return route.fallback();
    app.gemini.requests.push(body);
    size += 5;
    const data = await app.page.evaluate((s) => {
      const canvas = document.createElement('canvas');
      canvas.width = s; canvas.height = s;
      canvas.getContext('2d').fillRect(0, 0, s / 2, s / 2);
      return canvas.toDataURL('image/png').split(',')[1];
    }, size);
    return route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      body: JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data } }] } }] }),
    });
  });
}

async function choosePicture(page, opener, colour) {
  const url = await page.evaluate((c) => {
    const canvas = document.createElement('canvas');
    canvas.width = 40; canvas.height = 40;
    const context = canvas.getContext('2d');
    context.fillStyle = c;
    context.fillRect(0, 0, 40, 40);
    return canvas.toDataURL('image/png');
  }, colour);
  await page.click(opener);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'I agree, continue' }).click()]);
  await chooser.setFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1] || PNG, 'base64') });
}

const current = (page, prefix) => page.evaluate((p) => [1, 2, 3, 4].find((n) => document.getElementById(p + n).getAttribute('aria-current') === 'step'), prefix);
const enabled = (page, prefix) => page.evaluate((p) => [1, 2, 3, 4].map((n) => !document.getElementById(p + n).disabled), prefix);
const backText = async (page, panel) => (await page.textContent(`${panel} [data-back]`)).trim();

test('hero: every step can be gone back to and redone, and nothing is lost until Generate', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await distinctDrawings(app);
    await page.evaluate(() => window.switchTab('hero'));
    assert.deepEqual(await enabled(page, 'heroDot'), [true, false, false, false]);
    await page.fill('#heroName', 'Ren');
    await page.waitForSelector('#heroDot3:not([disabled])');
    assert.deepEqual(await enabled(page, 'heroDot'), [true, true, true, false]);
    assert.ok((await page.locator('#heroDot1').boundingBox()).height >= 48);

    await page.click('#heroDot2');
    await page.click('#modeOptB');
    await page.fill('#heroDesc', 'red coat');
    await page.click('#genHeroBtn');
    await page.waitForSelector('#hero-step-4:not(.hidden)');
    await idle(page);
    const first = (await hero(page)).image;
    assert.equal(await current(page, 'heroDot'), 4);
    assert.equal(await backText(page, '#hero-step-4'), '← Back to Create');

    // Back all the way, and rename from step 1 without pressing Next.
    await page.click('#hero-step-4 [data-back]');
    assert.equal(await page.isVisible('#heroKeepBtn'), true);
    assert.equal((await page.textContent('#genHeroBtn')).trim(), 'Generate again (1 image)');
    assert.match(await page.textContent('#heroKeptWrap'), /Portrait kept.*Nothing changes until you tap Generate\. Undo brings the old portrait back\./s);
    await page.click('#hero-step-3 [data-back]');
    await page.click('#hero-step-2 [data-back]');
    await page.fill('#heroName', 'Rin');
    await page.click('#heroDot3');
    assert.equal((await hero(page)).name, 'Rin');

    // Switching mode removes nothing.
    await page.click('#heroDot2');
    await page.click('#modeOptA');
    assert.equal((await hero(page)).image, first);
    await choosePicture(page, '#heroDropzone', 'red');
    await page.waitForSelector('#removeOrigBtn:not(.hidden)');
    const photo = (await hero(page)).originalImage;
    assert.equal((await hero(page)).image, first);
    await page.click('#heroDot2');
    await page.click('#modeOptB');
    assert.deepEqual([(await hero(page)).image, (await hero(page)).originalImage], [first, photo]);
    await page.click('#heroKeepBtn');
    await page.waitForSelector('#hero-step-4:not(.hidden)');

    // Generate again, with a new description; Undo brings the old portrait back.
    await page.click('#heroDot3');
    await page.fill('#heroDesc', 'blue coat');
    await page.click('#genHeroBtn');
    await page.waitForSelector('#hero-step-4:not(.hidden)');
    await idle(page);
    assert.match(textOf(app.gemini.requests.at(-1)), /blue coat/);
    assert.notEqual((await hero(page)).image, first);
    // The button keeps its label and icon for next time.
    await page.click('#heroDot3');
    assert.equal(await page.locator('#genHeroBtn span').textContent(), 'Generate again (1 image)');

    // Undo still works after the project is opened again.
    await wait(1500);
    await page.reload();
    await page.waitForFunction(() => window.state?.ready);
    await openProjectCard(page);
    await page.evaluate(() => window.switchTab('hero'));
    await page.click('#heroDot4');
    await page.click('#undoEditBtn');
    assert.equal((await hero(page)).image, first);
    assert.equal((await hero(page)).name, 'Rin');
    assert.equal((await hero(page)).originalImage, photo);

    // A different photo drops what was asked against the old one, and Undo never brings a removed photo back.
    await page.fill('#heroEditPrompt', 'round glasses');
    await page.click('#applyEditBtn');
    await idle(page);
    await page.waitForFunction(() => window.state.hero.changes?.custom);
    await page.click('#heroDot2');
    await page.click('#modeOptA');
    await choosePicture(page, '#heroDropzone', 'blue');
    await page.waitForFunction((old) => window.state.hero.originalImage !== old, photo);
    assert.equal((await hero(page)).changes, undefined);
    await page.click('#removeOrigBtn');
    await page.click('#heroDot4');
    while (await page.isVisible('#undoEditBtn')) {
      await page.click('#undoEditBtn');
      assert.equal((await hero(page)).originalImage, null);
      assert.equal((await hero(page)).changes, undefined);
    }
    await wait(1500);
    assert.equal((await savedHero(page)).originalImage, null);

    // Finalize sits under Customise, and goes back to it.
    await page.getByRole('button', { name: 'Finalize Character' }).click();
    assert.equal(await current(page, 'heroDot'), 4);
    assert.equal(await backText(page, '#hero-step-5'), '← Back to Customise');
    await page.click('#hero-step-5 [data-back]');
    await page.waitForSelector('#hero-step-4:not(.hidden)');

    // Only so many drawings are kept.
    await page.click('#heroDot2');
    await page.click('#modeOptB');
    for (let i = 0; i < 7; i++) {
      await page.click('#heroDot3');
      await page.click('#genHeroBtn');
      await page.waitForSelector('#hero-step-4:not(.hidden)');
      await idle(page);
    }
    assert.equal(await page.evaluate(() => window.state.heroHistory.length), 5);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('supporting character: every step can be gone back to and redone, and a redraw can be undone', async () => {
  const app = await openApp();
  const { page } = app;
  const draw = async () => {
    const before = (await member(page))?.portrait;
    await page.click('#castDrawBtn');
    await page.waitForFunction((old) => window.state.cast[0]?.portrait && window.state.cast[0].portrait !== old, before);
    await idle(page);
    await page.waitForSelector('#cast-step-4');
  };
  try {
    await unlock(page);
    await makeHero(page);
    await distinctDrawings(app);
    await page.evaluate(() => window.switchTab('cast'));
    await page.click('#castAddBtn');
    assert.deepEqual(await enabled(page, 'castDot'), [true, false, false, false]);
    await page.fill('#castName', 'Mika');
    await page.click('#castNextBtn');
    assert.equal(await backText(page, '#cast-step-2'), '← Back to Name');
    await page.click('#castModeText');
    await page.fill('#castDesc', 'green hair');
    assert.equal(await page.locator('#castKeepBtn').count(), 0);
    await draw();
    const first = (await member(page)).portrait;
    await page.fill('#castChange', 'a hat');
    await page.click('#castChangeBtn');
    await page.waitForFunction(() => window.state.cast[0].changes?.length === 1);
    await idle(page);
    const changed = (await member(page)).portrait;
    assert.notEqual(changed, first);

    // Step 3 with a portrait keeps it until Generate.
    assert.equal(await backText(page, '#cast-step-4'), '← Back to Create');
    await page.click('#cast-step-4 [data-back]');
    assert.equal((await page.textContent('#castDrawBtn')).trim(), 'Generate again (1 image)');
    assert.match(await page.textContent('#castKeptWrap'), /Portrait kept.*Nothing changes until you tap Generate\. Undo brings the old portrait back\./s);
    await page.click('#castChangeModeBtn');
    await page.click('#cast-step-2 [data-back]');
    await page.fill('#castName', 'Miko');
    await page.click('#castDot2');
    await page.click('#castModeText');
    await page.fill('#castDesc', 'pink hair');
    assert.equal((await member(page)).portrait, changed);
    await page.click('#castKeepBtn');
    await page.waitForSelector('#cast-step-4');

    // A redraw can be undone, even after the project is opened again.
    await page.click('#castDot3');
    await draw();
    assert.match(textOf(app.gemini.requests.at(-1)), /Miko.*pink hair.*a hat/s);
    await wait(1500);
    await page.reload();
    await page.waitForFunction(() => window.state?.ready);
    await openProjectCard(page);
    await page.evaluate(() => window.switchTab('cast'));
    await page.click('#castList [data-edit]');
    await page.click('#castDot4');
    await page.click('#castUndoBtn');
    assert.equal((await member(page)).portrait, changed);
    assert.deepEqual((await member(page)).changes, ['a hat']);
    assert.equal((await member(page)).name, 'Miko');
    assert.equal((await member(page)).description, 'pink hair');

    // A new picture keeps the old portrait, without its changes; removing it is not undone.
    await page.click('#castDot2');
    await page.click('#castModePicture');
    await choosePicture(page, '#castChooseBtn', 'red');
    await page.waitForSelector('#castPhoto');
    assert.equal((await member(page)).portrait, changed);
    assert.deepEqual((await member(page)).changes, []);
    await draw();
    await page.click('#castDot3');
    await page.click('#castRemovePhoto');
    await page.click('#castDot4');
    await page.click('#castUndoBtn');
    assert.deepEqual([(await member(page)).portrait, (await member(page)).photo], [changed, null]);
    assert.deepEqual((await member(page)).changes, []);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
