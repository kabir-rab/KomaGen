import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the page title carries no version number', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  assert.equal(html.match(/<title>(.*?)<\/title>/)[1], 'KomaGen — AI Manga Studio');
});
