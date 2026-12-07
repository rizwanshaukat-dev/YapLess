// Captures popup screenshots on mock pages for manual visual review (SIMULATED, not asserted).
import { test, BASE, tabIdFor, setSettings, setTour, openPopup, populate } from './fixtures.js';

test('popup screenshots', async ({ extContext, ext, control }) => {
  await setSettings(control, { ratingMode: 'high' });
  const page = await extContext.newPage();
  await page.goto(`${BASE}/subject-edge.html`);
  const popup = await openPopup(extContext, ext, await tabIdFor(control, page));
  await popup.setViewportSize({ width: 340, height: 760 });
  await popup.screenshot({ path: 'test-results/popup-before.png', fullPage: true });
  await populate(popup);
  await popup.screenshot({ path: 'test-results/popup-after.png', fullPage: true });
  await page.close(); await popup.close();
});

test('tour screenshots', async ({ extContext, ext, control }) => {
  await setSettings(control, {});
  await setTour(control, null);
  const page = await extContext.newPage();
  await page.goto(`${BASE}/cui-style/evaluation.html?type=teacher&id=1`);
  const popup = await extContext.newPage();
  await popup.setViewportSize({ width: 340, height: 600 });
  await popup.goto(`chrome-extension://${ext.id}/popup/popup.html?tab=${await tabIdFor(control, page)}`);
  const tip = popup.getByRole('dialog');
  await tip.waitFor();
  for (let i = 1; i <= 10; i++) {
    await popup.waitForTimeout(250);
    if ([1, 3, 7, 8].includes(i)) await popup.screenshot({ path: `test-results/tour-${i}.png` });
    await popup.keyboard.press('ArrowRight');
  }
  await page.close(); await popup.close();
});
