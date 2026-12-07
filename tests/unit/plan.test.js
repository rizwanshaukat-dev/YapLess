import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, summarize } from '../../extension/lib/plan.js';
import { DEFAULT_SETTINGS } from '../../extension/lib/settings.js';
import { seededRng } from '../../extension/lib/rng.js';

const S5 = { min: 1, max: 5 };
const report = {
  supported: true, audience: 'faculty', scale: S5,
  groups: [
    { id: 'radio:a', question: 'Q1.', scale: S5, state: 'empty' },
    { id: 'radio:b', question: 'Q2', scale: S5, state: 'disabled' },
    { id: 'radio:c', question: 'Q3', scale: S5, state: 'answered', value: 3 },
    { id: 'radio:d', question: 'Q4', scale: { min: 1, max: 10 }, state: 'otherScale' },
    { id: 'toolkit:e', question: 'Q5', scale: S5, state: 'postback' },
    { id: 'aria:f', question: '', scale: S5, state: 'empty' }
  ],
  textareas: [
    { id: 'ta:c1', label: 'Comments', offered: true, notes: [], maxLength: 300, minLength: null },
    { id: 'ta:ro', label: 'Old', offered: false, notes: ['read-only'], maxLength: null, minLength: null },
    { id: 'ta:c2', label: 'Suggestions', offered: true, notes: [], maxLength: null, minLength: null }
  ]
};
const settings = (p = {}) => ({ ...structuredClone(DEFAULT_SETTINGS), ...p });

test('plans only fillable groups and reports every skip with a reason', () => {
  const r = buildPlan(report, settings(), ['ta:c1'], seededRng(1));
  assert.ok(r.ok);
  assert.deepEqual(r.plan.ratings.map((x) => x.id), ['radio:a', 'aria:f']);
  assert.ok(r.plan.ratings.every((x) => x.value >= 4 && x.value <= 5));
  assert.equal(r.plan.ratings[1].question, 'Question 6');
  const reasons = Object.fromEntries(r.skipped.map((s) => [s.label, s.reason]));
  assert.match(reasons.Q2, /locked/);
  assert.match(reasons.Q3, /already answered/);
  assert.match(reasons.Q4, /1–10 scale/);
  assert.match(reasons.Q5, /send the form/);
});

test('overwrite includes answered questions but never disabled/other-scale/postback ones', () => {
  const r = buildPlan(report, settings({ overwrite: true }), [], seededRng(1));
  assert.deepEqual(r.plan.ratings.map((x) => x.id), ['radio:a', 'radio:c', 'aria:f']);
  assert.equal(r.plan.overwrite, true);
});

test('only ticked, offered textareas get text, respecting maxLength, without repeats', () => {
  const r = buildPlan(report, settings(), ['ta:c1', 'ta:c2', 'ta:ro'], seededRng(3));
  assert.deepEqual(r.plan.texts.map((t) => t.id), ['ta:c1', 'ta:c2']);
  assert.ok(r.plan.texts[0].text.length <= 300);
  assert.notEqual(r.plan.texts[0].text, r.plan.texts[1].text);
  assert.ok(r.skipped.some((s) => s.label === 'Old' && /read-only/.test(s.reason)));
});

test('invalid range for the page scale is refused before anything is planned', () => {
  const r = buildPlan({ ...report, scale: { min: 1, max: 3 } }, settings({ ratingMode: 'high' }), [], seededRng(1));
  assert.equal(r.ok, false);
  assert.match(r.error, /between 1 and 3/);
});

test('custom mode with empty text skips the box with a reason', () => {
  const r = buildPlan(report, settings({ feedbackMode: 'custom', customText: '' }), ['ta:c1'], seededRng(1));
  assert.equal(r.plan.texts.length, 0);
  assert.match(r.skipped.find((s) => s.label === 'Comments').reason, /empty/);
});

test('summarize: ok, partial, bad and aborted', () => {
  const filled = { type: 'rating', id: 'a', label: 'Q1.', status: 'filled' };
  assert.equal(summarize({ results: [filled] }, []).kind, 'ok');
  const partial = summarize({ results: [filled, { type: 'text', id: 't', label: 'Box:', status: 'failed', reason: 'wiped' }] }, []);
  assert.equal(partial.kind, 'partial');
  assert.deepEqual(partial.details, ['Box: wiped']);
  assert.equal(summarize({ results: [] }, []).kind, 'bad');
  const aborted = summarize({ aborted: 'the page started to reload', results: [filled] }, []);
  assert.equal(aborted.kind, 'bad');
  assert.match(aborted.message, /Stopped/);
});
