// Takes the pictures used by "How it works" and the README: `npm run screenshots`.
import { openApp, unlock, wait } from '../tests/helpers/app.mjs';

const app = await openApp({ viewport: { width: 390, height: 720 }, deviceScaleFactor: 1.5 });
const { page } = app;
const shot = async (name) => {
  await wait(700);
  await page.screenshot({ path: `public/guide/${name}.jpg`, type: 'jpeg', quality: 70 });
};
const tab = (name) => page.evaluate((n) => { window.switchTab(n); }, name);

try {
  await shot('1-key');
  await unlock(page);
  await page.fill('#heroName', 'Kira');
  await shot('2-name');
  await page.click('#step1NextBtn');
  await shot('3-mode');
  await tab('create');
  await shot('4-story');
  // The sample art has no pixel size of its own, so draw it at page size first.
  await page.evaluate(async () => {
    const pages = await Promise.all(window.MOCK_COMIC_PAGES.map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 600, height: 800 });
      canvas.getContext('2d').drawImage(img, 0, 0, 600, 800);
      return canvas.toDataURL('image/png');
    }));
    window.state.stories = [{ title: 'Neon Seed (Sample)', isRTL: false, pages, pageLayouts: [] }];
    window.renderLibrary();
    window.switchTab('library');
  });
  await shot('5-library');
  await page.evaluate(() => { window.openStory(0); });
  await wait(500);
  await page.evaluate(() => { window.readerNext(); });
  await shot('6-reader');
} finally {
  await app.close();
}
