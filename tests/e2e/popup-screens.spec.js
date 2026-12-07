// Captures popup screenshots on mock pages for manual visual review (SIMULATED, not asserted).
import { test, BASE, tabIdFor, setSettings, openPopup, populate } from './fixtures.js';

test('popup screenshots', async ({ extContext, ext, control }) => {
  await setSettings(control, { ratingMode: 'high' });
  const page = await extContext.newPage();
  await page.goto(`${BASE}/subject-edge.html`);
  const popup = await openPopup(extContext, ext, await tabIdFor(control, page));
  await popup.setViewportSize({ width: 340, height: 760 });
  await popup.screenshot({ path: 'test-results/popup-before.png', fullPage: true });
  await populate(popup);
  await popup.screenshot({ path: 'test-results/popup-after.png', fullPage: true });
  await page.screenshot({ path: 'test-results/page-after.png', fullPage: true });
});
