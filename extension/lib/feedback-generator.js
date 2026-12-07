// Builds written feedback from local sentence pools. Pure functions; no DOM, no network.
import { TEMPLATES, TONES } from './templates.js';
import { shuffle } from './rng.js';

export const FEEDBACK_MODES = Object.freeze([...TONES, 'custom']);
export const AUDIENCES = Object.freeze(['faculty', 'subject', 'general']);

const pool = (entries, audience) =>
  entries.filter(([a]) => a === 'any' || (audience !== 'general' && a === audience)).map(([, t]) => t);

/** Prefer sentences not used yet in this Populate run; fall back to reuse when the pool runs dry. */
function pickOrder(rng, items, used) {
  const fresh = items.filter((t) => !used.has(t));
  const stale = items.filter((t) => used.has(t));
  return [...shuffle(rng, fresh), ...shuffle(rng, stale)];
}

/**
 * Generates one feedback text.
 * opts: {
 *   mode: 'general'|'positive'|'balanced'|'constructive'|'custom',
 *   audience: 'faculty'|'subject'|'general',
 *   customText?: string,
 *   maxLength?: number   // the textarea's maxlength, if any
 *   minLength?: number   // a minimum the page asks for, if known
 *   used?: Set<string>   // sentences already used in this run (shared across boxes)
 * }
 * Returns { ok: true, text } or { ok: false, error }.
 */
export function generateFeedback(opts, rng) {
  const { mode, audience = 'general', customText = '', used = new Set() } = opts;
  const maxLength = Number.isInteger(opts.maxLength) && opts.maxLength > 0 ? opts.maxLength : Infinity;
  const minLength = Number.isInteger(opts.minLength) && opts.minLength > 0 ? opts.minLength : 0;

  if (mode === 'custom') {
    const text = customText.trim();
    if (!text) return { ok: false, error: 'Custom feedback is empty.' };
    if (text.length > maxLength) {
      return { ok: false, error: `Custom feedback is ${text.length} characters; this box allows ${maxLength}.` };
    }
    if (text.length < minLength) {
      return { ok: false, error: `Custom feedback is shorter than the ${minLength} characters this box needs.` };
    }
    return { ok: true, text };
  }

  const tpl = TEMPLATES[mode];
  if (!tpl) return { ok: false, error: `Unknown feedback mode "${mode}".` };
  const aud = AUDIENCES.includes(audience) ? audience : 'general';

  const openers = pickOrder(rng, pool(tpl.openers, aud), used);
  const bodies = pickOrder(rng, pool(tpl.bodies, aud), used);
  const closers = pickOrder(rng, pool(tpl.closers, aud), used);

  const wantBodies = 1 + Math.floor(rng() * 2); // 1 or 2
  const wantCloser = rng() < 0.6;

  const parts = [openers[0]];
  const len = (arr) => arr.join(' ').length;
  let b = 0;
  // Add body sentences: the planned number, then more if the minimum isn't met yet.
  while (b < bodies.length && (b < wantBodies || len(parts) < minLength)) {
    if (len([...parts, bodies[b]]) > maxLength) break;
    parts.push(bodies[b++]);
  }
  if ((wantCloser || len(parts) < minLength) && closers.length && len([...parts, closers[0]]) <= maxLength) {
    parts.push(closers[0]);
  }
  // Too long even with one sentence: drop to whatever fits, never cut mid-sentence.
  while (parts.length && len(parts) > maxLength) parts.pop();

  const text = parts.join(' ');
  if (!text) return { ok: false, error: `This box allows only ${maxLength} characters, too few for a full sentence.` };
  if (text.length < minLength) {
    return { ok: false, error: `Couldn’t write ${minLength}+ characters within the box’s ${maxLength}-character limit.` };
  }
  parts.forEach((p) => used.add(p));
  return { ok: true, text };
}
