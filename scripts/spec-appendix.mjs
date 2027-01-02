// Copies the app's data and prompts into SPEC.md, so the spec cannot drift from the code.
// `node scripts/spec-appendix.mjs` rewrites it; `--check` fails if it is out of date.
import { readFileSync, writeFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);
const read = (file) => readFileSync(file, 'utf8');
const between = (file, from, to) => {
  const text = read(file);
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`Cannot find "${from}" in ${file}`);
  return text.slice(start, end).trimEnd();
};
const whole = (file) => read(file).replace(/^import .*\n/gm, '').trim();
const block = (title, file, code) => `### ${title}\nFrom \`${file}\`.\n\n\`\`\`js\n${code}\n\`\`\`\n`;

const appendix = [
  block('Models, art styles and genres', 'src/features/config.js', whole('src/features/config.js')),
  block('Page layouts and how one is picked', 'src/features/comic.js', between('src/features/comic.js', 'export const PAGE_LAYOUT_ARCHETYPES', 'export function renderScenePreview')),
  block('Safety guards added to prompts', 'src/features/safety.js', read('src/features/safety.js').split('\n').filter((l) => /^export const (IMAGE|TEXT)_SAFETY_GUARD/.test(l)).join('\n')),
  block('Likeness prompts', 'src/features/likeness.js', whole('src/features/likeness.js')),
  block('Hero and edit requests', 'src/features/generate.js', whole('src/features/generate.js')),
  block('Storyline requests', 'src/features/storyDraft.js', whole('src/features/storyDraft.js')),
  block('Page rendering request', 'src/features/comic.js', between('src/features/comic.js', '// The shapes of request', '\n    const newStory')),
  block('Supporting characters: portraits and page wording', 'src/features/castArt.js', whole('src/features/castArt.js')),
  block('Supporting characters: the cast and the storyline', 'src/features/castStore.js', whole('src/features/castStore.js')),
  block('Supporting characters: the Cast screen', 'src/features/castStudio.js', whole('src/features/castStudio.js')),
  block('Cover art request', 'src/features/coverArt.js', whole('src/features/coverArt.js')),
  block('Page shape and print quality', 'src/features/pageFormat.js', whole('src/features/pageFormat.js')),
].join('\n');

const START = '<!-- appendix:start -->';
const END = '<!-- appendix:end -->';
const spec = read('SPEC.md');
const updated = spec.slice(0, spec.indexOf(START) + START.length) + `\n\n${appendix}\n` + spec.slice(spec.indexOf(END));
if (process.argv.includes('--check')) {
  if (updated !== spec) {
    console.error('SPEC.md appendix is out of date. Run: npm run spec');
    process.exit(1);
  }
  console.log('ok spec appendix');
} else {
  writeFileSync('SPEC.md', updated);
}
