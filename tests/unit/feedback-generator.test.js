import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateFeedback, FEEDBACK_MODES, AUDIENCES } from '../../extension/lib/feedback-generator.js';
import { TEMPLATES } from '../../extension/lib/templates.js';
import { seededRng } from '../../extension/lib/rng.js';

const TONES = FEEDBACK_MODES.filter((m) => m !== 'custom');
const allSentences = Object.values(TEMPLATES).flatMap((t) => [...t.openers, ...t.bodies, ...t.closers]);

test('every mode and audience produces non-empty text from its pool', () => {
  for (const mode of TONES) {
    for (const audience of AUDIENCES) {
      for (let seed = 0; seed < 50; seed++) {
        const r = generateFeedback({ mode, audience }, seededRng(seed));
        assert.ok(r.ok, `${mode}/${audience}: ${r.error}`);
        assert.ok(r.text.length > 20);
        assert.match(r.text, /^[A-Z]/);
        assert.match(r.text, /[.!]$/);
      }
    }
  }
});

test('general audience uses only audience-neutral sentences', () => {
  const specific = new Set(allSentences.filter(([a]) => a !== 'any').map(([, t]) => t));
  for (let seed = 0; seed < 100; seed++) {
    const { text } = generateFeedback({ mode: 'positive', audience: 'general' }, seededRng(seed));
    for (const s of specific) assert.ok(!text.includes(s), `general text used "${s}"`);
  }
});

test('faculty text never uses subject-only sentences and vice versa', () => {
  const only = (aud) => allSentences.filter(([a]) => a === aud).map(([, t]) => t);
  for (let seed = 0; seed < 100; seed++) {
    const f = generateFeedback({ mode: 'balanced', audience: 'faculty' }, seededRng(seed)).text;
    const s = generateFeedback({ mode: 'balanced', audience: 'subject' }, seededRng(seed)).text;
    for (const t of only('subject')) assert.ok(!f.includes(t));
    for (const t of only('faculty')) assert.ok(!s.includes(t));
  }
});

test('output varies across seeds', () => {
  const texts = new Set();
  for (let seed = 0; seed < 30; seed++) texts.add(generateFeedback({ mode: 'positive', audience: 'faculty' }, seededRng(seed)).text);
  assert.ok(texts.size >= 15, `only ${texts.size} distinct texts`);
});

test('no sentence repeats within one text', () => {
  for (let seed = 0; seed < 200; seed++) {
    const { text } = generateFeedback({ mode: 'constructive', audience: 'subject', minLength: 200 }, seededRng(seed));
    const sentences = text.match(/[^.!]+[.!]/g).map((s) => s.trim());
    assert.equal(new Set(sentences).size, sentences.length);
  }
});

test('a shared "used" set avoids reusing sentences across boxes when possible', () => {
  const used = new Set();
  const a = generateFeedback({ mode: 'positive', audience: 'faculty', used }, seededRng(1)).text;
  const b = generateFeedback({ mode: 'positive', audience: 'faculty', used }, seededRng(1)).text;
  const sa = new Set(a.match(/[^.!]+[.!]/g).map((s) => s.trim()));
  for (const s of b.match(/[^.!]+[.!]/g).map((x) => x.trim())) assert.ok(!sa.has(s), `reused "${s}"`);
});

test('maxLength is respected and text is cut only at sentence boundaries', () => {
  for (const maxLength of [40, 60, 90, 150]) {
    for (let seed = 0; seed < 100; seed++) {
      const r = generateFeedback({ mode: 'positive', audience: 'faculty', maxLength }, seededRng(seed));
      if (!r.ok) continue;
      assert.ok(r.text.length <= maxLength, `${r.text.length} > ${maxLength}`);
      assert.match(r.text, /[.!]$/);
    }
  }
});

test('too-small maxLength returns an error instead of a broken sentence', () => {
  const r = generateFeedback({ mode: 'positive', audience: 'faculty', maxLength: 10 }, seededRng(1));
  assert.equal(r.ok, false);
});

test('minLength is met when possible', () => {
  for (let seed = 0; seed < 100; seed++) {
    const r = generateFeedback({ mode: 'general', audience: 'subject', minLength: 120, maxLength: 500 }, seededRng(seed));
    assert.ok(r.ok, r.error);
    assert.ok(r.text.length >= 120);
  }
});

test('custom mode returns trimmed user text and validates limits', () => {
  assert.deepEqual(generateFeedback({ mode: 'custom', customText: '  Great class.  ' }, seededRng(1)), { ok: true, text: 'Great class.' });
  assert.equal(generateFeedback({ mode: 'custom', customText: '   ' }, seededRng(1)).ok, false);
  assert.equal(generateFeedback({ mode: 'custom', customText: 'x'.repeat(20), maxLength: 10 }, seededRng(1)).ok, false);
  assert.equal(generateFeedback({ mode: 'custom', customText: 'short', minLength: 20 }, seededRng(1)).ok, false);
});

test('unknown mode is an error', () => {
  assert.equal(generateFeedback({ mode: 'angry' }, seededRng(1)).ok, false);
});

test('critical style exists, has enough variety for each audience and stays polite', () => {
  assert.ok(FEEDBACK_MODES.includes('critical'));
  for (const audience of AUDIENCES) {
    const texts = new Set();
    for (let seed = 0; seed < 40; seed++) {
      const r = generateFeedback({ mode: 'critical', audience }, seededRng(seed));
      assert.ok(r.ok, r.error);
      texts.add(r.text);
    }
    assert.ok(texts.size >= 10, `${audience}: only ${texts.size} variants`);
  }
});

test('no template is rude, insulting or exaggerated', () => {
  for (const [, t] of allSentences) {
    assert.doesNotMatch(t, /\b(stupid|useless|worst|terrible|awful|lazy|incompetent|pathetic|waste|horrible|never|always late|hate)\b/i, t);
  }
});

test('templates never mention AI and contain no names, numbers or gendered pronouns', () => {
  for (const [, t] of allSentences) {
    assert.doesNotMatch(t, /\b(AI|artificial|generated|GPT|model)\b/i, t);
    assert.doesNotMatch(t, /\b(he|she|him|her|his|hers|sir|madam|mr|ms|dr)\b/i, t);
    assert.doesNotMatch(t, /\d/, t);
  }
});
