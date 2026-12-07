// SIMULATED: the first-run guided tour in the popup.
import { test, expect, BASE, tabIdFor, setSettings, setTour, getTour, openPopup } from './fixtures.js';

async function openFresh({ extContext, ext, control }, tour = null, path = '/cui-style/evaluation.html?type=teacher&id=1') {
  await setSettings(control, {});
  await setTour(control, tour);
  const page = await extContext.newPage();
  await page.goto(BASE + path);
  const popup = await openPopup(extContext, ext, await tabIdFor(control, page));
  return { page, popup };
}

test('shows on first open, walks every step, and is not shown again', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control });
  const tip = popup.getByRole('dialog');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Welcome to YapLess');
  await expect(tip).toContainText('1 of 10'); // supported page: comment-box step included

  const titles = [];
  for (let i = 0; i < 10; i++) {
    titles.push(await tip.locator('h2').innerText());
    const label = i === 9 ? 'Done' : 'Next';
    await expect(popup.getByRole('button', { name: label, exact: true })).toBeFocused();
    await popup.getByRole('button', { name: label, exact: true }).click();
  }
  expect(titles).toEqual(['Welcome to YapLess', 'Page check', 'Rating style', 'Your range', 'Already-answered questions',
    'Feedback style', 'Comment boxes', 'Populate Feedback', 'Reset', 'See this again']);
  await expect(tip).toHaveCount(0);
  expect(await getTour(control)).toEqual({ done: true, step: 0 });

  await popup.reload();
  await expect(popup.locator('#page-status')).not.toHaveText(/Checking/);
  await popup.waitForTimeout(1700); // longer than the tour's start delay
  await expect(popup.getByRole('dialog')).toHaveCount(0);
  await page.close(); await popup.close();
});

test('Back moves to the previous step and the spotlight follows the target', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control });
  const tip = popup.getByRole('dialog');
  await expect(popup.getByRole('button', { name: 'Back', exact: true })).toBeHidden();
  await popup.getByRole('button', { name: 'Next', exact: true }).click();
  await popup.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(tip.locator('h2')).toHaveText('Rating style');
  // The spotlight slides to its target (short transition), so wait for it to settle.
  await expect.poll(async () => {
    const spot = await popup.locator('.tour-spot').boundingBox();
    const target = await popup.locator('.modes').boundingBox();
    return Math.max(Math.abs(spot.x + 4 - target.x), Math.abs(spot.y + 4 - target.y));
  }).toBeLessThan(2);
  await popup.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(tip.locator('h2')).toHaveText('Page check');
  await page.close(); await popup.close();
});

test('Skip ends the tour; Esc does too; ? replays it', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control });
  await popup.getByRole('button', { name: 'Skip tour', exact: true }).click();
  await expect(popup.getByRole('dialog')).toHaveCount(0);
  expect((await getTour(control)).done).toBe(true);
  // Controls usable again after the tour.
  await expect(popup.locator('#populate')).toBeEnabled();

  await popup.getByRole('button', { name: 'Show the guide', exact: true }).click();
  await expect(popup.getByRole('dialog')).toContainText('Welcome to YapLess');
  await popup.keyboard.press('ArrowRight');
  await expect(popup.getByRole('dialog').locator('h2')).toHaveText('Page check');
  await popup.keyboard.press('Escape');
  await expect(popup.getByRole('dialog')).toHaveCount(0);
  await page.close(); await popup.close();
});

test('resumes where it stopped if the popup closed mid-tour', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control }, { done: false, step: 5 });
  await expect(popup.getByRole('dialog').locator('h2')).toHaveText('Feedback style');
  await page.close(); await popup.close();
});

test('on an unsupported page the comment-box step is left out', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control }, null, '/unsupported.html');
  const tip = popup.getByRole('dialog');
  await expect(tip).toContainText('of 9');
  await page.close(); await popup.close();
});

test('focus stays inside the tooltip while the tour is open', async ({ extContext, ext, control }) => {
  const { page, popup } = await openFresh({ extContext, ext, control });
  for (let i = 0; i < 5; i++) {
    await popup.keyboard.press('Tab');
    const inTip = await popup.evaluate(() => !!document.activeElement.closest('.tour-tip'));
    expect(inTip).toBe(true);
  }
  await page.close(); await popup.close();
});
