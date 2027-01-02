// Serves the built app under a sub-path, as GitHub Pages does, with Google's API replaced by a stand-in.
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

export const DIST = new URL('../../dist', import.meta.url).pathname;
export const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpW3wAAAABJRU5ErkJggg==';
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };

export function copyOfBuild() {
  const dir = mkdtempSync(join(tmpdir(), 'komagen-'));
  cpSync(DIST, dir, { recursive: true });
  return dir;
}

async function serve(site) {
  const server = createServer((req, res) => {
    const path = join(site.dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/KomaGen\//, '') || 'index.html');
    if (!existsSync(path) || statSync(path).isDirectory()) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(path));
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return server;
}

/**
 * Google's answer to `responseFormat`, whose aspect ratio and size are enums that refuse "2:3" and "2K".
 * Null for any other request. Page shapes belong in `generationConfig.imageConfig`.
 */
export function refusedShape(body) {
  const ratio = body && JSON.parse(body).generationConfig?.responseFormat?.image?.aspectRatio;
  return ratio ? `Invalid value at 'generation_config.response_format.image.aspect_ratio' (type.googleapis.com/google.ai.generativelanguage.v1beta.ImageResponseFormat.AspectRatio), "${ratio}"` : null;
}

async function fakeGemini(context, gemini) {
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  await context.route('https://generativelanguage.googleapis.com/**', (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    const request = route.request();
    const json = (body, status = 200) => route.fulfill({ status, headers, body: JSON.stringify(body) });
    if (!request.url().includes(':generateContent')) {
      return json({}, request.headers()['x-goog-api-key'] === 'BAD' ? 400 : 200);
    }
    const body = request.postData() || '';
    gemini.requests.push(body);
    const refused = refusedShape(body);
    if (refused) return json({ error: { code: 400, message: refused, status: 'INVALID_ARGUMENT' } }, 400);
    if (gemini.failPages && body.includes('Manga Page')) return json({ error: 'failed on purpose' }, 500);
    const reply = (part) => json({ candidates: [{ content: { parts: [part] } }] });
    if (body.includes('responseMimeType')) {
      // Only the scene request spells out the page schema.
      const script = body.includes('page_number')
        ? { pages: [{ page_number: 1, panels: [{ panel: 1, action: 'walks', dialogue: '' }] }] }
        : { title: 'Test Tale', synopsis: 'A test.', characters: { hero: { name: 'Ren', description: 'red coat' }, supporting: [{ name: 'Mika', description: 'a friend' }] } };
      return reply({ text: JSON.stringify(script) });
    }
    return reply({ inlineData: { mimeType: 'image/png', data: PNG } });
  });
}

/** Opens the app in a fresh browser. Always call `close()`. */
export async function openApp({ dir = DIST, serviceWorker = false, ...options } = {}) {
  if (!existsSync(dir)) throw new Error('Build first: npm run build');
  const site = { dir };
  const server = await serve(site);
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
    serviceWorkers: serviceWorker ? 'allow' : 'block',
    ...options,
  });
  const gemini = { requests: [], failPages: false };
  await fakeGemini(context, gemini);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = `http://localhost:${server.address().port}/KomaGen/`;
  await page.goto(url);
  if (serviceWorker) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
  }
  await page.waitForSelector('#gateTitle');
  await page.waitForFunction(() => !document.body.innerText.includes('Checking for updates'));
  const close = async () => {
    await browser.close();
    server.closeAllConnections();
    server.close();
  };
  return { browser, context, page, site, url, gemini, errors, close };
}

export async function unlock(page) {
  await page.fill('#gateKey', 'TEST-KEY');
  await page.click('button[type=submit]');
  await page.waitForSelector('#gateTitle', { state: 'detached' });
}

/** Reads the app's own database: 'hero' or 'stories'. */
export const saved = (page, key) => page.evaluate((k) => new Promise((resolve) => {
  const open = indexedDB.open('komagen_db_v6', 1);
  open.onsuccess = () => {
    const get = open.result.transaction('store').objectStore('store').get(k);
    get.onsuccess = () => resolve(get.result);
  };
}), key);

export async function makeHero(page, name = 'Ren') {
  await page.evaluate(() => window.switchTab('hero'));
  await page.fill('#heroName', name);
  await page.click('#step1NextBtn');
  await page.click('#modeOptB');
  await page.fill('#heroDesc', 'red coat');
  await page.click('#genHeroBtn');
  await page.waitForFunction(() => document.getElementById('heroFlowSubtitle').textContent.includes('Step 4'));
}

export async function draftStory(page, { rtl = false } = {}) {
  await page.evaluate(() => window.switchTab('create'));
  if (rtl) await page.click('#rtlToggleBtn');
  await page.fill('#storyPrompt', 'a walk');
  await page.click('#draftStoryBtn');
  await page.waitForSelector('#story-step-2:not(.hidden)');
  await page.click('#createScenesBtn');
  await page.waitForSelector('#story-step-3:not(.hidden)');
}

/** Every saved project, as stored (pictures are Blobs, reported here as {blob, size}). */
export const savedProjects = (page) => page.evaluate(() => new Promise((resolve) => {
  const open = indexedDB.open('komagen_projects', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('projects', { keyPath: 'id' });
  open.onsuccess = () => {
    const get = open.result.transaction('projects').objectStore('projects').getAll();
    get.onsuccess = () => {
      const plain = (v) => {
        if (v instanceof Blob) return { blob: v.type, size: v.size };
        if (Array.isArray(v)) return v.map(plain);
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
        return v;
      };
      open.result.close();
      resolve(plain(get.result));
    };
  };
}));

/** The hero of the project changed last, as stored. */
export const savedHero = async (page) => (await savedProjects(page)).sort((a, b) => b.updatedAt - a.updatedAt)[0]?.data?.hero;

/** Opens a project from the list, by its place in it (newest first). */
export async function openProjectCard(page, index = 0) {
  await page.locator('#tab-projects li[data-project] > button:first-child').nth(index).click();
  await page.waitForSelector('#closeProjectBtn');
}
