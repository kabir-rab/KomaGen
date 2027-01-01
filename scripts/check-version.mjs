// The version must be the same everywhere it is written.
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const problems = [];

if (lock.version !== version || lock.packages[''].version !== version) problems.push('package-lock.json does not match package.json');
for (const doc of ['README.md', 'README_DEVELOPER.md', 'SPEC.md']) {
  if (!read(doc).includes(`**Version ${version}.**`)) problems.push(`${doc} does not say **Version ${version}.**`);
}

const branch = process.env.BRANCH || '';
if (branch.startsWith('v') && branch !== `v${version}`) problems.push(`Branch ${branch} should carry version ${branch.slice(1)}, not ${version}`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`ok version ${version}`);
