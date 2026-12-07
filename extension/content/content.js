// YapLess content entry point. Injected on demand (popup click) via chrome.scripting; exposes
// scan() and fill() for the popup to call with executeScript. Holds no listeners between calls.
(() => {
  const Y = (globalThis.YapLess = globalThis.YapLess || {});
  if (Y.scan) return;

  /**
   * Detects a supported feedback form. With wait > 0 and nothing found yet, keeps watching
   * the DOM (for late-loading pages) until a form appears or `wait` ms pass.
   */
  Y.scan = async function scan({ wait = 0 } = {}) {
    const adapter = Y.registry.pick();
    if (!adapter) return { supported: false, reasons: ['no adapter available'], groups: [], textareas: [] };
    let report = adapter.detect();
    const deadline = Date.now() + wait;
    while (!report.supported && Date.now() < deadline) {
      const changed = await Y.dom.nextMutation(deadline - Date.now());
      if (!changed) break;
      await Y.dom.settle({ quietMs: 150, maxMs: 1000 });
      report = adapter.detect();
    }
    return { ...report, url: location.origin + location.pathname };
  };

  /** Fills and verifies a plan built by the popup. Never submits or navigates. */
  Y.fill = async function fill(plan) {
    const adapter = Y.registry.pick();
    if (!adapter) return { aborted: 'no adapter available', results: [] };
    return Y.safety.withNavigationGuard(async (guard) => {
      const results = await adapter.fill(plan, guard);
      return { aborted: guard.tripped, results };
    });
  };
})();
