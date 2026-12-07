// Builds a TEST-ONLY copy of extension/ for the simulated browser tests.
// Differences from the shipped extension, and why:
//   - host_permissions for localhost: automation can't produce the toolbar click that grants
//     activeTab, so the tests need explicit access to the mock portal.
//   - a fixed "key": gives the copy a predictable extension id.
// The shipped extension/ folder is never modified.
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const TEST_EXT_DIR = join(root, '.test-extension');
const KEY_FILE = join(root, '.test-extension-key.json');

function extensionIdFromKey(derBase64) {
  const hash = createHash('sha256').update(Buffer.from(derBase64, 'base64')).digest('hex').slice(0, 32);
  return [...hash].map((c) => String.fromCharCode('a'.charCodeAt(0) + parseInt(c, 16))).join('');
}

function testKey() {
  if (existsSync(KEY_FILE)) return JSON.parse(readFileSync(KEY_FILE, 'utf8')).key;
  const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  writeFileSync(KEY_FILE, JSON.stringify({ key }));
  return key;
}

export function buildTestExtension() {
  rmSync(TEST_EXT_DIR, { recursive: true, force: true });
  mkdirSync(TEST_EXT_DIR, { recursive: true });
  cpSync(join(root, 'extension'), TEST_EXT_DIR, { recursive: true });
  const manifestPath = join(TEST_EXT_DIR, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const key = testKey();
  manifest.key = key;
  manifest.host_permissions = ['http://127.0.0.1:8765/*'];
  manifest.name += ' (TEST BUILD)';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return { dir: TEST_EXT_DIR, id: extensionIdFromKey(key) };
}
