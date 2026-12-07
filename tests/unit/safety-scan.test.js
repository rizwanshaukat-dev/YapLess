// Static guard over the shipped code: no submission, network, or dynamic-code APIs anywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extDir = fileURLToPath(new URL('../../extension', import.meta.url));
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : [p];
});
const code = files(extDir).filter((f) => /\.(js|html|json)$/.test(f));

const FORBIDDEN = [
  [/\.submit\s*\(/, 'form.submit()'],
  [/requestSubmit/, 'requestSubmit()'],
  [/new\s+(Submit)?Event\s*\(\s*['"]submit/, 'dispatching a submit event'],
  [/\bfetch\s*\(/, 'fetch()'],
  [/XMLHttpRequest|WebSocket|EventSource|sendBeacon/, 'network API'],
  [/\beval\s*\(|new\s+Function\s*\(/, 'dynamic code'],
  [/https?:\/\/(?!www\.w3\.org)/, 'remote URL'],
  [/chrome\.debugger|"debugger"/, 'debugger API'],
  [/\.location\s*=|location\.(assign|replace|reload)\s*\(|history\.(back|forward|go|pushState)/, 'navigation']
];

test('shipped extension code contains no submit, network, navigation or eval calls', () => {
  assert.ok(code.length > 5, 'expected to scan extension files');
  for (const file of code) {
    const text = readFileSync(file, 'utf8');
    for (const [re, what] of FORBIDDEN) assert.doesNotMatch(text, re, `${what} found in ${file}`);
  }
});

test('manifest requests only activeTab, scripting and storage, with no host access', () => {
  const m = JSON.parse(readFileSync(join(extDir, 'manifest.json'), 'utf8'));
  assert.deepEqual([...m.permissions].sort(), ['activeTab', 'scripting', 'storage']);
  assert.equal(m.host_permissions, undefined);
  assert.equal(m.optional_host_permissions, undefined);
  assert.equal(m.content_scripts, undefined);
  assert.equal(m.background, undefined);
  assert.equal(m.web_accessible_resources, undefined);
  assert.equal(m.manifest_version, 3);
});
