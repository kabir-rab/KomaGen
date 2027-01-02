// Takes the pictures used by "How it works" and the README: `npm run screenshots`.
// Google is replaced by a stand-in that answers with the made-up characters in sample-art.mjs.
import { chromium } from 'playwright';
import { openApp, unlock, wait } from '../tests/helpers/app.mjs';
import { cover, pages, portraits } from './sample-art.mjs';

// The app expects bitmaps, so draw each picture once.
const browser = await chromium.launch();
const drawing = await browser.newPage();
const png = async (svg) => {
  const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
  await drawing.setViewportSize({ width, height });
  await drawing.setContent(`<body style="margin:0">${svg}</body>`);
  return (await drawing.screenshot()).toString('base64');
};
const art = { cover: await png(cover), pages: [await png(pages[0]), await png(pages[1])] };
for (const [name, svg] of Object.entries(portraits)) art[name] = await png(svg);
await browser.close();

const characters = {
  hero: { name: 'Kira', description: 'violet hair, teal jacket' },
  supporting: [
    { name: 'Pip', role: 'ally', description: 'a round ginger cat' },
    { name: 'Vex', role: 'villain', description: 'silver mask, long grey cloak' },
  ],
};
const story = { title: 'The Lost Lantern', synopsis: 'Kira and her cat Pip chase a masked thief across the hills.', characters };
const panels = (...list) => list.map(([action, dialogue, who], i) => ({ panel: i + 1, action, dialogue, characters: who }));
const scenes = { pages: [
  { page_number: 1, panels: panels(['Kira and Pip walk in the hills.', 'Come on, Pip!', ['Kira', 'Pip']], ['Vex appears with the lantern.', 'That is mine.', ['Vex']]) },
  { page_number: 2, panels: panels(['Kira faces Vex.', 'Give it back!', ['Kira', 'Vex']], ['Kira and Pip celebrate.', 'We did it, Pip!', ['Kira', 'Pip']]) },
] };

const app = await openApp({ viewport: { width: 390, height: 720 }, deviceScaleFactor: 1.5 });
const { page, context } = app;
let drawn = 0;
await context.route('https://generativelanguage.googleapis.com/**', (route) => {
  const body = route.request().postData() || '';
  if (!route.request().url().includes(':generateContent')) return route.fallback();
  const reply = (part) => route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify({ candidates: [{ content: { parts: [part] } }] }) });
  const image = (data) => reply({ inlineData: { mimeType: 'image/png', data } });
  if (body.includes('responseMimeType')) return reply({ text: JSON.stringify(body.includes('page_number') ? scenes : story) });
  if (body.includes('Manga Page')) return image(art.pages[drawn++ % 2]);
  if (body.includes('cover illustration')) return image(art.cover);
  // The last part of a request is its instruction, which names who is to be drawn.
  const prompt = JSON.parse(body).contents[0].parts.at(-1).text;
  return image(prompt.includes('Pip') ? art.pip : prompt.includes('Vex') ? art.vex : art.kira);
});

const shot = async (name, selector) => {
  await wait(900);
  await page.evaluate((s) => {
    if (s) {
      const el = document.querySelector(s);
      el.style.scrollMarginTop = '70px';
      el.scrollIntoView({ block: 'start' });
    }
    else document.querySelectorAll('main, [id^="tab-"]').forEach((el) => { el.scrollTop = 0; });
    if (!s) window.scrollTo(0, 0);
  }, selector || null);
  // Notices about what has just happened are not part of the guide.
  await wait(200);
  await page.screenshot({ path: `public/guide/${name}.jpg`, type: 'jpeg', quality: 70 });
};
const tab = (name) => page.evaluate((n) => { window.switchTab(n); }, name);
const idle = () => page.waitForSelector('#loaderOverlay', { state: 'hidden' });

try {
  await shot('1-key');
  await unlock(page);

  await tab('hero');
  await page.fill('#heroName', 'Kira');
  await page.click('#step1NextBtn');
  await page.click('#modeOptB');
  await page.fill('#heroDesc', 'violet hair, teal jacket');
  await page.click('#genHeroBtn');
  await page.waitForFunction(() => document.getElementById('heroFlowSubtitle').textContent.includes('Step 4'));
  await idle();
  await shot('3-hero');

  await tab('create');
  await page.fill('#storyPrompt', 'Kira and her cat Pip chase a masked thief who stole a lantern.');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
  await idle();
  await shot('5-story', '#draftCharacterList');
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
  await page.click('#genComicBtn');
  await page.waitForSelector('#tab-read:not(.hidden)');
  await idle();
  await wait(2500);
  await shot('8-reader');

  await tab('cast');
  await page.waitForSelector('#castList');
  await shot('4-cast');
  await tab('create');
  await shot('6-pages', '#scenePreviewList [data-title-card]');
  await tab('library');
  await shot('7-library');
  await tab('projects');
  if (await page.isVisible('#closeProjectBtn')) await page.click('#closeProjectBtn');
  await shot('2-project');
} finally {
  await app.close();
}
