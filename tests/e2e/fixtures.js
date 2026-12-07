// Shared Playwright fixtures and helpers for the SIMULATED mock-portal tests.
import { test as base, chromium, expect } from '@playwright/test';
import { buildTestExtension } from '../support/build-test-extension.js';

export const BASE = 'http://127.0.0.1:8765';
export { expect };

export const test = base.extend({
  ext: [async ({}, use) => { await use(buildTestExtension()); }, { scope: 'worker' }],

  extContext: [async ({ ext }, use) => {
    const ctx = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      args: [`--disable-extensions-except=${ext.dir}`, `--load-extension=${ext.dir}`]
    });
    await use(ctx);
    await ctx.close();
  }, { scope: 'worker' }],

  /** An extension page used to call chrome.* APIs (tabs, storage) from tests. */
  control: [async ({ extContext, ext }, use) => {
    const page = await extContext.newPage();
    await page.goto(`chrome-extension://${ext.id}/manifest.json`);
    await use(page);
    await page.close();
  }, { scope: 'worker' }]
});

/** Opens a mock page and waits for its load. */
export async function openPortal(extContext, path) {
  const page = await extContext.newPage();
  page.on('dialog', (d) => d.dismiss());
  await page.goto(BASE + path);
  return page;
}

export async function tabIdFor(control, page) {
  const url = page.url();
  return control.evaluate(async (u) => {
    const tabs = await chrome.tabs.query({});
    const t = tabs.find((x) => x.url === u);
    return t ? t.id : null;
  }, url);
}

export async function setSettings(control, patch) {
  await control.evaluate(async (p) => {
    const defaults = { ratingMode: 'high', low: { min: 2, max: 3 }, custom: { min: 3, max: 5 }, feedbackMode: 'positive', customText: '', overwrite: false };
    await chrome.storage.session.set({ settings: { ...defaults, ...p } });
    await chrome.storage.local.set({ tour: { done: true, step: 0 } }); // tour has its own tests
  }, patch);
}

/** Sets the first-run guide state (null = never seen). */
export async function setTour(control, tour) {
  await control.evaluate(async (t) => {
    if (t === null) await chrome.storage.local.remove('tour');
    else await chrome.storage.local.set({ tour: t });
  }, tour);
}

export async function getTour(control) {
  return control.evaluate(async () => (await chrome.storage.local.get('tour')).tour ?? null);
}

/** Opens the real popup UI in a tab, targeting the portal tab. Resolves once its scan finished. */
export async function openPopup(extContext, ext, tabId) {
  const popup = await extContext.newPage();
  await popup.goto(`chrome-extension://${ext.id}/popup/popup.html?tab=${tabId}`);
  await expect(popup.locator('#page-status')).not.toHaveText(/Checking this page/, { timeout: 15_000 });
  return popup;
}

/** Clicks Populate Feedback and waits for the outcome. Returns { kind, text }. */
export async function populate(popup) {
  await expect(popup.locator('#populate')).toBeEnabled();
  await popup.click('#populate');
  const result = popup.locator('#result');
  await expect(result).toHaveClass(/\b(ok|partial|bad)\b/, { timeout: 30_000 });
  const cls = await result.getAttribute('class');
  return { kind: /\bok\b/.test(cls) ? 'ok' : /\bpartial\b/.test(cls) ? 'partial' : 'bad', text: await result.innerText() };
}

/** The mock portal's own truth (page world). */
export async function portal(page) {
  return page.evaluate(() => ({
    state: window.__mockPortal.config ? window.__mockPortal.config.getState() : null,
    submitAttempts: window.__mockPortal.submitAttempts,
    automatedClicks: window.__mockPortal.automatedClicks,
    unrelatedChanges: window.__mockPortal.unrelatedChanges || []
  }));
}

/** Every form control's value/checked state, keyed stably (survives re-renders). */
export async function snapshot(page) {
  return page.evaluate(() => {
    const out = {};
    document.querySelectorAll('input, select, textarea').forEach((el, i) => {
      const base = el.name || el.id || `#${i}`;
      const key = el.type === 'radio' || el.type === 'checkbox' ? `${base}=${el.value}` : base;
      out[key] = el.type === 'radio' || el.type === 'checkbox' ? String(el.checked) : el.value;
    });
    return out;
  });
}

/** Keys whose value differs between two snapshots. */
export function changedKeys(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter((k) => before[k] !== after[k]);
}

/** Asserts the harness saw no submit, no automated button/link click, no unrelated change. */
export function expectNoHarm(p) {
  expect(p.submitAttempts, 'submit attempts').toBe(0);
  expect(p.automatedClicks, 'automated clicks on buttons/links').toBe(0);
  expect(p.unrelatedChanges, 'unrelated fields changed').toEqual([]);
}
