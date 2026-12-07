// Talks to the page: injects YapLess's bundled content scripts on demand (activeTab + scripting)
// and calls scan() / fill() in the extension's isolated world. Only the top frame is used.

import { ext } from '../lib/browser-api.js';

const CONTENT_FILES = [
  'content/dom-utils.js',
  'content/safety.js',
  'adapters/generic.js',
  'adapters/registry.js',
  'content/content.js'
];

function friendlyError(err) {
  const msg = String(err && err.message || err);
  if (/Cannot access|cannot be scripted|chrome:\/\/|edge:\/\/|extensions gallery|webstore|Missing host permission/i.test(msg)) {
    return 'YapLess can’t work on this page (browser or store pages are off-limits). Open your portal’s feedback form and try again.';
  }
  if (/Frame with ID 0 was removed|No tab with id|was removed|navigat/i.test(msg)) {
    return 'The page reloaded or changed while YapLess was working. Check the form before doing anything else.';
  }
  return `Something went wrong: ${msg}`;
}

async function run(tabId, func, args) {
  await ext.scripting.executeScript({ target: { tabId }, files: CONTENT_FILES });
  const [res] = await ext.scripting.executeScript({ target: { tabId }, func, args });
  return res ? res.result : undefined;
}

export async function activeTabId() {
  const [tab] = await ext.tabs.query({ active: true, currentWindow: true });
  return tab ? tab.id : null;
}

/** Returns { report } or { error }. */
export async function scanTab(tabId, { wait = 5000 } = {}) {
  try {
    const report = await run(tabId, (opts) => globalThis.YapLess.scan(opts), [{ wait }]);
    return report ? { report } : { error: 'The page didn’t answer. Reload it and try again.' };
  } catch (err) {
    return { error: friendlyError(err) };
  }
}

/** Returns { result } or { error }. */
export async function fillTab(tabId, plan) {
  try {
    const result = await run(tabId, (p) => globalThis.YapLess.fill(p), [plan]);
    return result ? { result } : { error: 'The page didn’t answer. Check the form before doing anything else.' };
  } catch (err) {
    return { error: friendlyError(err) };
  }
}
