import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, resetSettings, normalizeSettings } from '../../extension/lib/settings.js';

/** Minimal stand-in for chrome.storage.session (get/set/remove, promise-based). */
function fakeArea() {
  const data = new Map();
  return {
    data,
    async get(key) { return data.has(key) ? { [key]: structuredClone(data.get(key)) } : {}; },
    async set(obj) { for (const [k, v] of Object.entries(obj)) data.set(k, structuredClone(v)); },
    async remove(key) { data.delete(key); }
  };
}

test('empty storage loads defaults', async () => {
  assert.deepEqual(await loadSettings(fakeArea()), DEFAULT_SETTINGS);
});

test('saved settings persist across loads (e.g. page navigation)', async () => {
  const area = fakeArea();
  await saveSettings(area, { ratingMode: 'custom', custom: { min: 2, max: 4 }, feedbackMode: 'balanced' });
  const loaded = await loadSettings(area);
  assert.equal(loaded.ratingMode, 'custom');
  assert.deepEqual(loaded.custom, { min: 2, max: 4 });
  assert.equal(loaded.feedbackMode, 'balanced');
});

test('partial saves merge with existing settings', async () => {
  const area = fakeArea();
  await saveSettings(area, { feedbackMode: 'constructive' });
  await saveSettings(area, { overwrite: true });
  const s = await loadSettings(area);
  assert.equal(s.feedbackMode, 'constructive');
  assert.equal(s.overwrite, true);
});

test('reset restores defaults and clears custom text', async () => {
  const area = fakeArea();
  await saveSettings(area, { feedbackMode: 'custom', customText: 'my words', ratingMode: 'low' });
  const after = await resetSettings(area);
  assert.deepEqual(after, DEFAULT_SETTINGS);
  assert.deepEqual(await loadSettings(area), DEFAULT_SETTINGS);
  assert.equal(area.data.size, 0);
});

test('corrupt or foreign values are replaced by defaults', () => {
  const s = normalizeSettings({ ratingMode: 'max', low: { min: 'a', max: 3 }, feedbackMode: 1, customText: 5, overwrite: 'yes', extra: 'x' });
  assert.deepEqual(s, DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
});

test('custom text is capped in length', () => {
  assert.equal(normalizeSettings({ customText: 'x'.repeat(5000) }).customText.length, 2000);
});

test('defaults object is not mutated by loads', async () => {
  const s = await loadSettings(fakeArea());
  s.low.min = 1;
  assert.equal(DEFAULT_SETTINGS.low.min, 2);
});
