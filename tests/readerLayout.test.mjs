import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStory, makeHero, openApp, unlock, wait } from './helpers/app.mjs';

const SIZES = [[320, 568], [375, 667], [390, 844], [430, 932], [844, 390], [820, 1180], [1280, 800]];

/** What is out of place in the reader on the slide now shown. */
const problems = (page) => page.evaluate(() => {
  const box = (el) => el.getBoundingClientRect();
  const found = [];
  const shell = box(document.getElementById('readerViewport'));
  const header = box(document.querySelector('header'));
  const nav = box(document.querySelector('nav'));
  const bar = box(document.getElementById('readerBottomBar'));
  const top = box(document.getElementById('readerTopBar'));
  if (document.documentElement.scrollHeight > window.innerHeight) found.push(`page scrolls by ${document.documentElement.scrollHeight - window.innerHeight}px`);
  if (shell.top < header.bottom) found.push('reader under the header');
  if (shell.bottom > nav.top) found.push('reader under the tabs');
  if (bar.bottom > nav.top) found.push('controls under the tabs');
  const slide = document.querySelector(`.reader-slide[data-slide="${window.slideShown}"]`);
  for (const button of slide.querySelectorAll('button')) {
    const b = box(button);
    if (b.top < top.bottom || b.bottom > bar.top) found.push(`"${button.innerText.trim()}" is behind a reader bar`);
  }
  const picture = slide.querySelector('img[data-cover]');
  if (picture && box(picture).height < 100) found.push(`title page only ${box(picture).height}px tall`);
  return found;
});

const show = async (page, slide) => {
  await page.evaluate((i) => { window.slideShown = i; window.goToReaderSlide(i, false); }, slide);
  await wait(500);
};

test('the reader fits between the header and the tabs on every screen', async () => {
  const app = await openApp();
  const { page } = app;
  try {
    await unlock(page);
    await page.evaluate(() => window.switchTab('read'));
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      const empty = await page.evaluate(() => ({
        scroll: document.documentElement.scrollHeight - window.innerHeight,
        clear: document.querySelector('#readerEmpty button').getBoundingClientRect().bottom <= document.querySelector('nav').getBoundingClientRect().top,
      }));
      assert.deepEqual(empty, { scroll: 0, clear: true }, `empty reader at ${width}x${height}`);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await makeHero(page);
    await draftStory(page);
    await page.click('#genComicBtn');
    await page.waitForSelector('#readerTrack img[data-cover]:not(.hidden)', { state: 'attached' });

    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const slide of [0, 1, 2]) {
        await show(page, slide);
        assert.deepEqual(await problems(page), [], `slide ${slide} at ${width}x${height}`);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}x${height}-${slide}.png` });
      }
      await page.click('#readerFullscreenBtn');
      await wait(400);
      const full = await page.evaluate(() => {
        const r = document.getElementById('readerViewport').getBoundingClientRect();
        return [r.left, r.top, r.width, r.height, window.innerWidth, window.innerHeight];
      });
      assert.deepEqual(full.slice(0, 4), [0, 0, full[4], full[5]], `fullscreen at ${width}x${height}`);
      await page.click('#readerFullscreenBtn');
      await wait(400);
    }

    for (const id of ['#readerTitleBadge', '#readerPageLabel']) {
      const size = await page.locator(id).evaluate((el) => [el.parentElement.offsetWidth, el.parentElement.offsetHeight]);
      assert.deepEqual(size, [1, 1], `${id} is for screen readers only`);
    }
    await page.evaluate(() => window.switchTab('library'));
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('main')).paddingBottom), '96px');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
