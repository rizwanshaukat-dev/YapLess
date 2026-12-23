// SIMULATED: the real extension (test build) driven through its real popup UI against the
// fictional mock portal. Passing here does NOT show that any real portal works.
import {
  test, expect, openPortal, tabIdFor, setSettings, openPopup, populate, portal, snapshot, changedKeys, expectNoHarm
} from './fixtures.js';

const inRange = (min, max) => (v) => typeof v === 'number' && v >= min && v <= max;

/** Open page + popup with the given settings, snapshot, populate. */
async function run({ extContext, ext, control }, path, settings = {}, { tick = [], untick = [] } = {}) {
  await setSettings(control, settings);
  const page = await openPortal(extContext, path);
  const tabId = await tabIdFor(control, page);
  const popup = await openPopup(extContext, ext, tabId);
  for (const label of tick) await popup.getByLabel(label, { exact: false }).check();
  for (const label of untick) await popup.getByLabel(label, { exact: false }).uncheck();
  const before = await snapshot(page);
  const outcome = await populate(popup);
  const after = await snapshot(page);
  return { page, popup, outcome, changed: changedKeys(before, after), p: await portal(page) };
}

async function closeAll(...pages) { for (const p of pages) await p.close(); }

test.describe('cui-style (primary target, markup guessed)', () => {
  test('teacher form, AJAX Toolkit stars, High mode', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, changed, p } = await run(f, '/cui-style/evaluation.html?type=teacher&id=1', { ratingMode: 'high' });
    await expect(popup.locator('#page-status')).toContainText('Teacher feedback form · 10 rating questions (scale 1–5) · 1 text box');
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings).toHaveLength(10);
    expect(p.state.ratings.every(inRange(4, 5)), JSON.stringify(p.state.ratings)).toBe(true);
    expect(p.state.answered).toBe('10/10');
    expect(p.state.comments.length).toBeGreaterThan(20);
    expect(changed.every((k) => /_RatingExtender_ClientState$|txtComments$/.test(k)), changed.join(', ')).toBe(true);
    await closeAll(page, popup);
  });

  test('course form, AJAX Toolkit stars, Low mode', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, p } = await run(f, '/cui-style/evaluation.html?type=course&id=2', { ratingMode: 'low', feedbackMode: 'constructive' });
    await expect(popup.locator('#page-status')).toContainText('Course feedback form · 8 rating questions');
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings.every(inRange(2, 3)), JSON.stringify(p.state.ratings)).toBe(true);
    expect(p.state.answered).toBe('8/8');
    await closeAll(page, popup);
  });

  test('teacher form, hidden radios in reverse DOM order, Custom 3–3', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, changed, p } = await run(f, '/cui-style/evaluation.html?type=teacher&id=4&stars=radio',
      { ratingMode: 'custom', custom: { min: 3, max: 3 } });
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings).toEqual(Array(10).fill(3));
    expect(changed.every((k) => /rblRating=|txtComments$/.test(k)), changed.join(', ')).toBe(true);
    await closeAll(page, popup);
  });

  test('Low ratings with the critical-but-respectful style', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, p } = await run(f, '/cui-style/evaluation.html?type=teacher&id=6',
      { ratingMode: 'low', feedbackMode: 'critical' });
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings.every(inRange(2, 3)), JSON.stringify(p.state.ratings)).toBe(true);
    expect(p.state.comments).toMatch(/not|concern|difficult|too|little|slow/i);
    await closeAll(page, popup);
  });

  test('survey list page is refused and nothing is clicked', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    await setSettings(f.control, {});
    const page = await openPortal(f.extContext, '/cui-style/survey.html');
    const popup = await openPopup(f.extContext, f.ext, await tabIdFor(f.control, page));
    await expect(popup.locator('#page-status')).toContainText('isn’t a supported feedback form');
    await expect(popup.locator('#populate')).toBeDisabled();
    expectNoHarm(await portal(page));
    expect(page.url()).toContain('/cui-style/survey.html');
    await closeAll(page, popup);
  });
});

test.describe('robustness variants', () => {
  test('A: classic radio table, both comment boxes preselected', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, changed, p } = await run(f, '/faculty-radio.html', { ratingMode: 'high', feedbackMode: 'balanced' });
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings.every(inRange(4, 5))).toBe(true);
    expect(p.state.comments).not.toBe('');
    expect(p.state.suggestions).not.toBe('');
    expect(p.state.comments).not.toBe(p.state.suggestions);
    expect(changed.every((k) => /rblAnswer=|txtComments|txtSuggestions/.test(k)), changed.join(', ')).toBe(true);
    await closeAll(page, popup);
  });

  test('B: ARIA SVG stars, counter sees the input event', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, p } = await run(f, '/subject-stars.html', { ratingMode: 'custom', custom: { min: 1, max: 5 } });
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings.every(inRange(1, 5))).toBe(true);
    expect(p.state.answered).toBe('6/6');
    expect(p.state.feedback.length).toBeGreaterThanOrEqual(20);
    expect(p.state.feedback.length).toBeLessThanOrEqual(500);
    expect(p.state.counterSawInputEvent).toBe('yes');
    await closeAll(page, popup);
  });

  test('C: late-loading SPA with re-renders; complaint box left alone', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, p } = await run(f, '/faculty-spa.html', { ratingMode: 'high' });
    expect(outcome.kind, outcome.text).toBe('ok');
    expectNoHarm(p);
    expect(p.state.ratings.every(inRange(4, 5)), JSON.stringify(p.state.ratings)).toBe(true);
    expect(p.state.strengths).not.toBe('');
    expect(p.state.improve).not.toBe('');
    expect(p.state.complaint).toMatch(/^\(empty/);
    await expect(popup.getByLabel('Complaint', { exact: false })).not.toBeChecked();
    await closeAll(page, popup);
  });

  test('D: edge cases are skipped and reported', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, outcome, changed, p } = await run(f, '/subject-edge.html', { ratingMode: 'high' });
    expect(outcome.kind, outcome.text).toBe('partial');
    expectNoHarm(p);
    for (const q of ['q1', 'q3', 'q7']) expect(inRange(4, 5)(p.state[q]), `${q}=${p.state[q]}`).toBe(true);
    expect(['4', '5']).toContain(p.state.q5_select);
    expect(p.state.q2_disabled).toBeNull();
    expect(p.state.q4_prefilled).toBe('3 (unchanged)');
    expect(p.state.q6_scale10).toBeNull();
    expect(p.state.remarks).toBe(''); // unlabelled box isn't preselected
    expect(outcome.text).toMatch(/already answered/);
    expect(outcome.text).toMatch(/1–10 scale/);
    expect(outcome.text).toMatch(/locked/);
    expect(changed.every((k) => /^q[1357]=|^q5$/.test(k)), changed.join(', ')).toBe(true);
    await closeAll(page, popup);
  });

  test('D: the student can opt in to the unlabelled box and to overwriting', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const { page, popup, p } = await run(f, '/subject-edge.html', { ratingMode: 'custom', custom: { min: 5, max: 5 }, overwrite: true },
      { tick: ['Additional comments'] });
    expectNoHarm(p);
    expect(p.state.q4_prefilled).toMatch(/changed to 5/);
    expect(p.state.q2_disabled).toBeNull();
    expect(p.state.q6_scale10).toBeNull();
    expect(p.state.remarks).not.toBe('');
    await closeAll(page, popup);
  });

  test('E: dashboard with a poll and a ticket box is refused', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    await setSettings(f.control, {});
    const page = await openPortal(f.extContext, '/unsupported.html');
    const popup = await openPopup(f.extContext, f.ext, await tabIdFor(f.control, page));
    await expect(popup.locator('#page-status')).toContainText('isn’t a supported feedback form');
    await expect(popup.locator('#populate')).toBeDisabled();
    expectNoHarm(await portal(page));
    await closeAll(page, popup);
  });
});

test.describe('screen order vs value order (real-portal bug: High showed 1-2 stars)', () => {
  for (const [mode, settings, min, max] of [['High', { ratingMode: 'high' }, 4, 5], ['Low', { ratingMode: 'low' }, 2, 3], ['Custom 5-5', { ratingMode: 'custom', custom: { min: 5, max: 5 } }, 5, 5]]) {
    test(`F: reverse-value star radios, ${mode} shows the right number of stars`, async ({ extContext, ext, control }) => {
      const f = { extContext, ext, control };
      // The page's hover styling would otherwise light stars under the mouse.
      const { page, popup, outcome, p } = await run(f, '/survey-reverse-stars.html', settings);
      expect(outcome.kind, outcome.text).toBe('ok');
      expectNoHarm(p);
      await page.mouse.move(0, 0);
      const shown = (await portal(page)).state.starsShown;
      expect(shown.every(inRange(min, max)), JSON.stringify(shown)).toBe(true);
      await closeAll(page, popup);
    });
  }
});

test.describe('repeat runs', () => {
  test('second Populate skips answered questions unless overwrite is on', async ({ extContext, ext, control }) => {
    const f = { extContext, ext, control };
    const first = await run(f, '/faculty-radio.html', { ratingMode: 'high' });
    const ratings1 = first.p.state.ratings;
    const again = await populate(first.popup);
    const p2 = await portal(first.page);
    expectNoHarm(p2);
    expect(p2.state.ratings).toEqual(ratings1);
    expect(again.text).toMatch(/already answered/);
    await closeAll(first.page, first.popup);
  });
});
