// Builds the store upload: dist/yapless-<version>.zip with manifest.json at the zip root.
// Uses `git archive` on the committed extension/ folder (no dependencies, reproducible).
// Refuses to run if extension/ has uncommitted changes, so the zip always matches a commit.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

const dirty = git('status', '--porcelain', '--', 'extension');
if (dirty) {
  console.error('extension/ has uncommitted changes. Commit them first:\n' + dirty);
  process.exit(1);
}

const { version } = JSON.parse(readFileSync(join(root, 'extension', 'manifest.json'), 'utf8'));
mkdirSync(join(root, 'dist'), { recursive: true });
const out = join('dist', `yapless-${version}.zip`);
git('archive', '--format=zip', '-o', out, 'HEAD:extension');

const files = git('ls-tree', '-r', '--name-only', 'HEAD:extension').split('\n');
console.log(`Built ${out} (${(statSync(join(root, out)).size / 1024).toFixed(1)} KB, ${files.length} files, commit ${git('rev-parse', '--short', 'HEAD')})`);
for (const f of files) console.log('  ' + f);
