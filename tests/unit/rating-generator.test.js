import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveRange, validateRange, generateRating, generateRatings, HIGH_RANGE
} from '../../extension/lib/rating-generator.js';
import { seededRng, cryptoRng, randomInt } from '../../extension/lib/rng.js';

test('high mode is always 4-5', () => {
  assert.deepEqual(resolveRange({ ratingMode: 'high', custom: { min: 1, max: 1 } }), HIGH_RANGE);
});

test('low and custom modes use their own ranges', () => {
  const s = { low: { min: 2, max: 3 }, custom: { min: 1, max: 4 } };
  assert.deepEqual(resolveRange({ ...s, ratingMode: 'low' }), { min: 2, max: 3 });
  assert.deepEqual(resolveRange({ ...s, ratingMode: 'custom' }), { min: 1, max: 4 });
});

test('unknown mode resolves to an invalid range', () => {
  assert.equal(validateRange(resolveRange({ ratingMode: 'nope' })).ok, false);
});

test('validateRange rejects min > max, non-integers and out-of-scale values', () => {
  assert.equal(validateRange({ min: 4, max: 3 }).ok, false);
  assert.equal(validateRange({ min: 1.5, max: 3 }).ok, false);
  assert.equal(validateRange({ min: '1', max: 3 }).ok, false);
  assert.equal(validateRange({ min: 0, max: 3 }).ok, false);
  assert.equal(validateRange({ min: 1, max: 6 }).ok, false);
  assert.equal(validateRange({ min: 6, max: 10 }, { min: 1, max: 10 }).ok, true);
});

test('validateRange accepts equal min and max and full scale', () => {
  assert.equal(validateRange({ min: 3, max: 3 }).ok, true);
  assert.equal(validateRange({ min: 1, max: 5 }).ok, true);
});

test('generation throws instead of clamping an invalid range', () => {
  assert.throws(() => generateRating({ min: 5, max: 1 }, seededRng(1)), RangeError);
  assert.throws(() => generateRatings(3, { min: 0, max: 5 }, seededRng(1)), RangeError);
});

test('every generated rating stays in range over many seeds', () => {
  for (const range of [{ min: 4, max: 5 }, { min: 2, max: 3 }, { min: 1, max: 5 }, { min: 3, max: 3 }]) {
    for (let seed = 0; seed < 200; seed++) {
      for (const r of generateRatings(10, range, seededRng(seed))) {
        assert.ok(Number.isInteger(r) && r >= range.min && r <= range.max, `${r} outside ${range.min}-${range.max}`);
      }
    }
  }
});

test('ratings are independent: both ends of the range appear', () => {
  const seen = new Set(generateRatings(500, { min: 1, max: 5 }, seededRng(42)));
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5]);
});

test('crypto rng produces values in [0,1) and in-range ints', () => {
  const rng = cryptoRng();
  for (let i = 0; i < 1000; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1);
    const n = randomInt(rng, 2, 3);
    assert.ok(n === 2 || n === 3);
  }
});

test('seeded rng is reproducible', () => {
  assert.deepEqual(generateRatings(10, { min: 1, max: 5 }, seededRng(7)),
    generateRatings(10, { min: 1, max: 5 }, seededRng(7)));
});
