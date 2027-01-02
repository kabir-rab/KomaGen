import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';
import { draftStory, makeHero, openApp, saved, unlock, wait } from './helpers/app.mjs';

/** Notes every state the loader goes through, as it can be gone again before a test looks. */
const watch = (page) => page.evaluate(() => {
  const overlay = document.getElementById('loaderOverlay');
  window.seen = [];
  const note = () => {
    if (overlay.classList.contains('hidden')) return;
    const ring = overlay.querySelector('.kg-ring');
    window.seen.push({
      title: document.getElementById('loaderTitle').textContent,
      line: document.getElementById('loaderMessage').textContent,
      count: document.getElementById('loaderCount').textContent,
      filled: ring.classList.contains('kg-known') ? Number(ring.style.getPropertyValue('--p')) : null,
      modal: !document.getElementById('extractModal').classList.contains('hidden'),
    });
  };
  new MutationObserver(note).observe(overlay, { subtree: true, childList: true, attributes: true, characterData: true });
});
const seen = (page) => page.evaluate(() => window.seen);
const overlayHidden = (page) => page.waitForSelector('#loaderOverlay.hidden', { state: 'attached' });
const fills = (states) => [...new Set(states.map((s) => s.filled).filter((f) => f !== null))];

const chooseFile = async (page, buffer) => {
  await page.evaluate(() => window.switchTab('library'));
  await page.locator('#tab-library input[type=file]').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer });
};

function threePagePdf() {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  for (let n = 1; n <= 3; n++) {
    if (n > 1) doc.addPage();
    doc.text(`Page ${n}`, 100, 100);
  }
  return Buffer.from(doc.output('arraybuffer'));
}

test('the AI wait shows the pencil ring, one line and the count', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    const first = await page.evaluate(() => {
      window.showLoaderOverlay('Drawing Manga Pages');
      window.setLoaderProgress(1, 2, 'Page 2 of 2');
      window.hideLoaderOverlay();
      window.showLoaderOverlay('Drafting Storyline');
      const overlay = document.getElementById('loaderOverlay');
      const title = document.getElementById('loaderTitle');
      return {
        rings: overlay.querySelectorAll('.kg-ring .kg-pen').length,
        emoji: overlay.querySelector('.kg-ring-center #loaderEmoji').textContent,
        bouncing: overlay.querySelectorAll('.animate-bounce, .loader-ring').length,
        title: title.textContent,
        titleWidth: title.getBoundingClientRect().width,
        line: document.getElementById('loaderMessage').textContent,
        count: document.getElementById('loaderCount').textContent,
        known: overlay.querySelector('.kg-ring').classList.contains('kg-known'),
      };
    });
    assert.equal(first.rings, 1);
    assert.equal(first.bouncing, 0);
    assert.equal(first.title, 'Drafting Storyline');
    assert.ok(first.titleWidth <= 1, 'the title is for screen readers only');
    assert.equal(first.line, 'Charging anime aura & dramatic rim lighting...');
    assert.equal(first.emoji, '⚡');
    assert.equal(first.count, '', 'an earlier count is cleared');
    assert.equal(first.known, false, 'an earlier fill is cleared');
    await page.waitForFunction(() => document.getElementById('loaderEmoji').textContent !== '⚡');
    assert.equal(await page.$('#avatarGenSpinner'), null);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('importing and building a PDF fill the ring page by page', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await watch(page);
    await chooseFile(page, threePagePdf());
    await page.getByText(/to your library/).waitFor();
    await overlayHidden(page);
    let states = await seen(page);
    assert.ok(states.some((s) => s.count === 'Importing page 2 of 3' && s.line === 'Importing PDF'));
    assert.deepEqual(fills(states), [0, 1 / 3, 2 / 3, 1]);

    for (const [from, action] of [['Library', () => { window.exportStoryPDFByIndex(0); }], ['reader', () => { window.openStory(0); window.openExtractModal(); window.exportComicPDF(); }]]) {
      await page.evaluate(() => { window.seen = []; });
      await Promise.all([page.waitForEvent('download'), page.evaluate(action)]);
      await overlayHidden(page);
      states = await seen(page);
      // An imported comic has three pages and no title page.
      assert.ok(states.some((s) => s.count === 'Page 2 of 3'), from);
      assert.ok(!states.some((s) => s.count.endsWith('of 4')), from);
      assert.ok(states.every((s) => s.title === 'Building PDF' && s.line === 'Building PDF' && !s.modal), `${from}: no art lines, nothing on top`);
      assert.deepEqual(fills(states), [0, 1 / 3, 2 / 3, 1], from);
    }
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('the loader goes away when a PDF cannot be imported or built', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await watch(page);
    await chooseFile(page, Buffer.from('not a pdf'));
    await page.getByText('That PDF couldn’t be opened.').waitFor();
    await overlayHidden(page);

    await page.evaluate(async () => {
      window.state.stories.unshift({ title: 'Broken', pages: ['data:image/png;base64,AAAA'], pageLayouts: [] });
      await window.exportStoryPDFByIndex(0);
    });
    await overlayHidden(page);
    assert.equal(await page.isVisible('#consoleDrawer'), true);
    assert.ok((await seen(page)).some((s) => s.title === 'Building PDF'));
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('short checks and the title page wait use small rings', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
      await wait(800);
      await route.fallback();
    });
    await page.fill('#gateKey', 'TEST-KEY');
    await page.click('button[type=submit]');
    await page.waitForSelector('button[type=submit] .kg-mini', { state: 'attached' });
    assert.equal((await page.innerText('button[type=submit]')).trim(), 'Checking…');
    await page.waitForSelector('#gateTitle', { state: 'detached' });
    await page.unroute('https://generativelanguage.googleapis.com/**');

    await page.evaluate(() => {
      window.rings = { title: 0, about: 0 };
      new MutationObserver(() => {
        if (document.querySelector('[data-cover-wait] .kg-ring')) window.rings.title++;
        if (document.querySelector('[role="status"] .kg-mini')?.parentElement.parentElement.textContent === 'Checking…') window.rings.about++;
      }).observe(document.body, { subtree: true, childList: true });
    });
    await makeHero(page);
    await draftStory(page);
    await page.click('#genComicBtn');
    await page.waitForSelector('#readerTrack img[data-cover]:not(.hidden)', { state: 'attached' });
    assert.ok(await page.evaluate(() => window.rings.title > 0), 'a ring while the title page is drawn');
    assert.equal(await page.$('[data-cover-wait]'), null);
    assert.equal(((await saved(page, 'stories')) || []).length, 1);

    // A comic with a title page: one story page makes a two-page PDF.
    await watch(page);
    await Promise.all([page.waitForEvent('download'), page.evaluate(() => { window.exportStoryPDFByIndex(0); })]);
    await overlayHidden(page);
    const states = await seen(page);
    assert.ok(states.some((s) => s.count === 'Page 2 of 2'));
    assert.deepEqual(fills(states), [0, 0.5, 1]);

    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'About' }).click();
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await page.waitForFunction(() => window.rings.about > 0);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
