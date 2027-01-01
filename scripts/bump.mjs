// Moves to the next version everywhere: `npm run bump` (next beta) or `npm run bump -- 1.0.0`.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);
const current = JSON.parse(readFileSync('package.json', 'utf8')).version;
const next = process.argv[2] || current.replace(/(-beta\.)(\d+)$/, (_, tag, n) => tag + (Number(n) + 1));
if (next === current || !/^\d+\.\d+\.\d+(-beta\.\d+)?$/.test(next)) {
  console.error(`Give the new version, for example: npm run bump -- 1.0.1 (now ${current})`);
  process.exit(1);
}

execFileSync('npm', ['version', next, '--no-git-tag-version'], { stdio: 'ignore' });
const edit = (file, pattern, value) => writeFileSync(file, readFileSync(file, 'utf8').replace(pattern, value));
for (const doc of ['README.md', 'README_DEVELOPER.md', 'SPEC.md']) edit(doc, `**Version ${current}.**`, `**Version ${next}.**`);
const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
edit('src/appInfo.js', /RELEASE_DATE = '[^']*'/, `RELEASE_DATE = '${date}'`);
console.log(`${current} -> ${next} (${date}). Commit on a branch named v${next}.`);
