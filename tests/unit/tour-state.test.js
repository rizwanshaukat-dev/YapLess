import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTour, saveTour, normalizeTour } from '../../extension/lib/tour-state.js';

function fakeArea() {
  const data = new Map();
  return {
    async get(k) { return data.has(k) ? { [k]: structuredClone(data.get(k)) } : {}; },
    async set(o) { for (const [k, v] of Object.entries(o)) data.set(k, structuredClone(v)); }
  };
}

test('a new install has not seen the tour', async () => {
  assert.deepEqual(await loadTour(fakeArea()), { done: false, step: 0 });
});

test('progress and completion are remembered', async () => {
  const area = fakeArea();
  await saveTour(area, { done: false, step: 4 });
  assert.deepEqual(await loadTour(area), { done: false, step: 4 });
  await saveTour(area, { done: true });
  assert.deepEqual(await loadTour(area), { done: true, step: 0 });
});

test('junk values are ignored', () => {
  assert.deepEqual(normalizeTour({ done: 'yes', step: -2 }), { done: false, step: 0 });
  assert.deepEqual(normalizeTour(null), { done: false, step: 0 });
});
