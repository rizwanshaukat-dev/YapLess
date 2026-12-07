// Builds store uploads from the COMMITTED extension/ folder (reproducible, no dependencies):
//   dist/yapless-<v>-chromium.zip   Chrome, Edge, Opera (manifest unchanged)
//   dist/yapless-<v>-firefox.zip    Firefox (adds the Gecko settings Firefox's store requires)
// plus unpacked copies in dist/chromium/ and dist/firefox/ for loading by hand.
// Refuses to run if extension/ has uncommitted changes.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const git = (args, opts = {}) => execFileSync('git', args, { cwd: root, ...opts });
const gitText = (...args) => git(args, { encoding: 'utf8' }).trim();

// Firefox-only manifest additions. The id must stay the same for every Firefox release.
export const GECKO = {
  id: 'yapless@yapless',
  strict_min_version: '140.0',
  data_collection_permissions: { required: ['none'] }
};

export function firefoxManifest(manifest) {
  const m = structuredClone(manifest);
  delete m.minimum_chrome_version;
  m.browser_specific_settings = { gecko: GECKO };
  return m;
}

// ---- minimal ZIP writer (deflate) ----
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const dosTime = (0 << 11) | (0 << 5); // fixed timestamp: reproducible archives
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const comp = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8); local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(8, 10); central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14); central.writeUInt32LE(crc, 16); central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, comp);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

function main() {
  const dirty = gitText('status', '--porcelain', '--', 'extension');
  if (dirty) {
    console.error('extension/ has uncommitted changes. Commit them first:\n' + dirty);
    process.exit(1);
  }
  const names = gitText('ls-tree', '-r', '--name-only', 'HEAD:extension').split('\n').sort();
  const files = names.map((name) => ({ name, data: git(['show', `HEAD:extension/${name}`]) }));
  const manifest = JSON.parse(files.find((f) => f.name === 'manifest.json').data.toString('utf8'));
  const commit = gitText('rev-parse', '--short', 'HEAD');

  const targets = {
    chromium: manifest,
    firefox: firefoxManifest(manifest)
  };
  for (const [target, m] of Object.entries(targets)) {
    // Chromium ships the committed manifest byte-for-byte; only Firefox gets a rewritten one.
    const entries = files.map((f) => (f.name === 'manifest.json' && m !== manifest
      ? { name: f.name, data: Buffer.from(JSON.stringify(m, null, 2) + '\n') } : f));
    const dir = join(root, 'dist', target);
    rmSync(dir, { recursive: true, force: true });
    for (const e of entries) {
      mkdirSync(dirname(join(dir, e.name)), { recursive: true });
      writeFileSync(join(dir, e.name), e.data);
    }
    const out = join('dist', `yapless-${manifest.version}-${target}.zip`);
    const buf = zip(entries);
    writeFileSync(join(root, out), buf);
    console.log(`Built ${out} (${(buf.length / 1024).toFixed(1)} KB, ${entries.length} files, commit ${commit})`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
