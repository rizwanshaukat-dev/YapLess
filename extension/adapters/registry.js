// Chooses the adapter for the current page. Portal-specific adapters (built from real DOM
// evidence) go before the generic one and claim pages via matches(location).
(() => {
  const Y = (globalThis.YapLess = globalThis.YapLess || {});
  if (Y.registry) return;
  const ordered = () => [
    // e.g. Y.adapters.someUniversity (when it exists),
    Y.adapters.generic
  ].filter(Boolean);

  Y.registry = {
    pick() {
      return ordered().find((a) => !a.matches || a.matches(location)) || null;
    }
  };
})();
