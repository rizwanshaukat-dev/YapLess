// Rating range resolution, validation and generation. Pure functions; no DOM, no chrome.* APIs.
import { randomInt } from './rng.js';

export const DEFAULT_SCALE = Object.freeze({ min: 1, max: 5 });
export const HIGH_RANGE = Object.freeze({ min: 4, max: 5 });
export const DEFAULT_LOW_RANGE = Object.freeze({ min: 2, max: 3 });
export const RATING_MODES = Object.freeze(['high', 'low', 'custom']);

/**
 * Turns rating settings into the {min, max} range to generate from.
 * settings: { ratingMode, low: {min,max}, custom: {min,max} }
 */
export function resolveRange(settings) {
  switch (settings.ratingMode) {
    case 'high': return { ...HIGH_RANGE };
    case 'low': return { min: settings.low?.min, max: settings.low?.max };
    case 'custom': return { min: settings.custom?.min, max: settings.custom?.max };
    default: return { min: NaN, max: NaN };
  }
}

/**
 * Checks a range against a rating scale. Returns { ok: true } or { ok: false, error }.
 * The error text is shown to the user as-is.
 */
export function validateRange(range, scale = DEFAULT_SCALE) {
  const { min, max } = range;
  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    return { ok: false, error: 'Minimum and maximum must be whole numbers.' };
  }
  if (min > max) {
    return { ok: false, error: 'Minimum can’t be higher than maximum.' };
  }
  if (min < scale.min || max > scale.max) {
    return { ok: false, error: `Ratings must be between ${scale.min} and ${scale.max} on this form.` };
  }
  return { ok: true };
}

/** One independent rating in [min, max]. Throws on an invalid range (never clamps silently). */
export function generateRating(range, rng, scale = DEFAULT_SCALE) {
  const check = validateRange(range, scale);
  if (!check.ok) throw new RangeError(check.error);
  return randomInt(rng, range.min, range.max);
}

/** `count` independent ratings in [min, max]. */
export function generateRatings(count, range, rng, scale = DEFAULT_SCALE) {
  const check = validateRange(range, scale);
  if (!check.ok) throw new RangeError(check.error);
  return Array.from({ length: count }, () => randomInt(rng, range.min, range.max));
}
