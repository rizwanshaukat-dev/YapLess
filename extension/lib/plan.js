// Turns a page report + settings into a fill plan. Pure: no DOM, no chrome.* APIs.
import { resolveRange, validateRange, generateRating } from './rating-generator.js';
import { generateFeedback } from './feedback-generator.js';

const fmtScale = (s) => `${s.min}–${s.max}`;

/**
 * report: the content script's scan result.
 * selected: ids of textareas the student ticked.
 * Returns { ok, error?, plan: { ratings, texts, overwrite }, skipped: [{label, reason}] }.
 */
export function buildPlan(report, settings, selected, rng) {
  const skipped = [];
  const range = resolveRange(settings);
  const scale = report.scale || { min: 1, max: 5 };
  const check = validateRange(range, scale);
  if (!check.ok) return { ok: false, error: check.error, plan: null, skipped };

  const ratings = [];
  report.groups.forEach((g, i) => {
    const label = g.question || `Question ${i + 1}`;
    switch (g.state) {
      case 'disabled': skipped.push({ label, reason: 'locked by the portal' }); return;
      case 'otherScale': skipped.push({ label, reason: `uses a ${fmtScale(g.scale)} scale, please answer it yourself` }); return;
      case 'postback': skipped.push({ label, reason: 'clicking it would send the form to the server, please answer it yourself' }); return;
      case 'answered':
        if (!settings.overwrite) { skipped.push({ label, reason: 'already answered' }); return; }
        break;
      default: break;
    }
    ratings.push({ id: g.id, question: label, value: generateRating(range, rng, scale) });
  });

  const texts = [];
  const used = new Set();
  const wanted = new Set(selected);
  for (const ta of report.textareas) {
    if (!wanted.has(ta.id)) continue;
    if (!ta.offered) { skipped.push({ label: ta.label, reason: ta.notes.join(', ') || 'can’t be filled' }); continue; }
    const r = generateFeedback({
      mode: settings.feedbackMode,
      audience: report.audience,
      customText: settings.customText,
      maxLength: ta.maxLength ?? undefined,
      minLength: ta.minLength ?? undefined,
      used
    }, rng);
    if (!r.ok) { skipped.push({ label: ta.label, reason: r.error }); continue; }
    texts.push({ id: ta.id, label: ta.label, text: r.text });
  }

  return { ok: true, plan: { ratings, texts, overwrite: settings.overwrite }, skipped };
}

/**
 * Summarises fill results for the status area.
 * Returns { kind: 'ok'|'partial'|'bad', message, details: string[] }.
 */
export function summarize(fillResult, skipped) {
  const results = fillResult.results || [];
  const filled = results.filter((r) => r.status === 'filled');
  const problems = results.filter((r) => r.status !== 'filled');
  const ratingsDone = filled.filter((r) => r.type === 'rating').length;
  const textsDone = filled.filter((r) => r.type === 'text').length;
  const ratingsTotal = results.filter((r) => r.type === 'rating').length;
  const textsTotal = results.filter((r) => r.type === 'text').length;
  const name = (s) => String(s || '').replace(/[\s.:;,]+$/, '');
  const details = [
    ...problems.map((r) => `${name(r.label || r.id)}: ${r.reason}`),
    ...skipped.map((s) => `${name(s.label)}: ${s.reason}`)
  ];
  const parts = [];
  if (ratingsTotal) parts.push(`${ratingsDone}/${ratingsTotal} ratings`);
  if (textsTotal) parts.push(`${textsDone}/${textsTotal} comment box${textsTotal > 1 ? 'es' : ''}`);
  const what = parts.length ? `Filled ${parts.join(' and ')}.` : 'Nothing was filled.';

  if (fillResult.aborted) {
    return { kind: 'bad', message: `Stopped: ${fillResult.aborted}. ${what} Check the form before doing anything else.`, details };
  }
  if (!filled.length) return { kind: 'bad', message: what, details };
  if (problems.length || skipped.length) {
    return { kind: 'partial', message: `${what} Some items need your attention. Review and submit yourself.`, details };
  }
  return { kind: 'ok', message: `${what} Review every answer, then submit the form yourself.`, details };
}
