// SIMULATED: hand-written fixture pages for hazards the mock portal doesn't cover.
import { test, expect, BASE, tabIdFor, setSettings, openPopup, populate } from './fixtures.js';

test('Toolkit stars: AutoPostBack and navigating links are refused, the rest filled', async ({ extContext, ext, control }) => {
  await setSettings(control, { ratingMode: 'high' });
  const page = await extContext.newPage();
  await page.goto(`${BASE}/__fixtures/toolkit-hazards.html`);
  const popup = await openPopup(extContext, ext, await tabIdFor(control, page));
  await expect(popup.locator('#page-status')).toContainText('4 rating questions');

  const outcome = await populate(popup);
  expect(outcome.kind, outcome.text).toBe('partial');
  expect(outcome.text).toMatch(/send the form to the server/);
  expect(outcome.text).toMatch(/left alone for safety: control sits inside a link that would navigate/);

  const values = await page.evaluate(() =>
    [...document.querySelectorAll('[id$="_RatingExtender_ClientState"]')].map((h) => Number(h.value)));
  expect(values[0]).toBeGreaterThanOrEqual(4);
  expect(values[1]).toBeGreaterThanOrEqual(4);
  expect(values[2]).toBe(0);
  expect(values[3]).toBe(0);
  const fx = await page.evaluate(() => window.__fx);
  expect(fx).toEqual({ submits: 0, navigations: 0 });
  expect(page.url()).toContain('toolkit-hazards.html');
  await page.close();
  await popup.close();
});

test('pages YapLess may not script get a clear error, not a crash', async ({ extContext, ext, control }) => {
  // The control tab shows an extension page, which content scripts can't run on.
  const tabId = await control.evaluate(async () => (await chrome.tabs.getCurrent()).id);
  const popup = await openPopup(extContext, ext, tabId);
  await expect(popup.locator('#page-status')).toHaveClass(/bad/);
  await expect(popup.locator('#populate')).toBeDisabled();
  await expect(popup.locator('#page-status')).toContainText('can’t work on this page');
  await popup.close();
});
