// One extension API handle for every supported browser.
// Firefox exposes the promise-based `browser` namespace; Chrome, Edge and Opera expose `chrome`
// (promise-based in Manifest V3). Only APIs that exist in all of them are used.
export const ext = globalThis.browser ?? globalThis.chrome;
