// Settings persistence in chrome.storage.session: survives navigation and reloads,
// cleared when the browser closes. The storage area is passed in so tests can stub it.
import { RATING_MODES, DEFAULT_LOW_RANGE } from './rating-generator.js';
import { FEEDBACK_MODES } from './feedback-generator.js';

const KEY = 'settings';

export const DEFAULT_SETTINGS = Object.freeze({
  ratingMode: 'high',
  low: { ...DEFAULT_LOW_RANGE },
  custom: { min: 3, max: 5 },
  feedbackMode: 'positive',
  customText: '',
  overwrite: false
});

const CUSTOM_TEXT_LIMIT = 2000;

function cloneDefaults() {
  return structuredClone({ ...DEFAULT_SETTINGS, low: { ...DEFAULT_SETTINGS.low }, custom: { ...DEFAULT_SETTINGS.custom } });
}

function range(value, fallback) {
  const ok = value && Number.isInteger(value.min) && Number.isInteger(value.max);
  return ok ? { min: value.min, max: value.max } : { ...fallback };
}

/** Coerces anything read from storage into a well-formed settings object. */
export function normalizeSettings(raw) {
  const d = cloneDefaults();
  if (!raw || typeof raw !== 'object') return d;
  return {
    ratingMode: RATING_MODES.includes(raw.ratingMode) ? raw.ratingMode : d.ratingMode,
    low: range(raw.low, d.low),
    custom: range(raw.custom, d.custom),
    feedbackMode: FEEDBACK_MODES.includes(raw.feedbackMode) ? raw.feedbackMode : d.feedbackMode,
    customText: typeof raw.customText === 'string' ? raw.customText.slice(0, CUSTOM_TEXT_LIMIT) : d.customText,
    overwrite: raw.overwrite === true
  };
}

export async function loadSettings(area) {
  const got = await area.get(KEY);
  return normalizeSettings(got?.[KEY]);
}

/** Merges a partial update into the stored settings and returns the result. */
export async function saveSettings(area, patch) {
  const current = await loadSettings(area);
  const next = normalizeSettings({ ...current, ...patch });
  await area.set({ [KEY]: next });
  return next;
}

/** Restores defaults (this also clears custom feedback text). Never touches the page. */
export async function resetSettings(area) {
  await area.remove(KEY);
  return cloneDefaults();
}
