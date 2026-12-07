import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { firefoxManifest, zip, GECKO } from '../../scripts/package.js';

const manifest = JSON.parse(readFileSync(new URL('../../extension/manifest.json', import.meta.url), 'utf8'));

test('Firefox manifest adds Gecko settings and drops Chrome-only keys, nothing else', () => {
  const ff = firefoxManifest(manifest);
  assert.deepEqual(ff.browser_specific_settings, { gecko: GECKO });
  assert.equal(ff.minimum_chrome_version, undefined);
  assert.deepEqual(ff.permissions, manifest.permissions);
  assert.deepEqual(ff.action, manifest.action);
  assert.equal(ff.host_permissions, undefined);
  assert.ok(manifest.minimum_chrome_version, 'source manifest untouched');
  assert.match(GECKO.id, /^[a-z0-9._-]+@[a-z0-9._-]+$/i);
});

test('zip writer produces a readable archive with manifest at the root', () => {
  const files = [
    { name: 'manifest.json', data: Buffer.from('{"a":1}') },
    { name: 'popup/popup.js', data: Buffer.from('console.log(1)'.repeat(50)) }
  ];
  const buf = zip(files);
  // Walk local headers and inflate each entry back.
  let off = 0;
  const seen = [];
  while (buf.readUInt32LE(off) === 0x04034b50) {
    const compSize = buf.readUInt32LE(off + 18);
    const nameLen = buf.readUInt16LE(off + 26);
    const name = buf.subarray(off + 30, off + 30 + nameLen).toString();
    const data = inflateRawSync(buf.subarray(off + 30 + nameLen, off + 30 + nameLen + compSize));
    seen.push({ name, data: data.toString() });
    off += 30 + nameLen + compSize;
  }
  assert.deepEqual(seen.map((s) => s.name), ['manifest.json', 'popup/popup.js']);
  assert.equal(seen[0].data, '{"a":1}');
  assert.equal(buf.readUInt32LE(buf.length - 22), 0x06054b50);
});
