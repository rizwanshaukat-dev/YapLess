// YapLess content-side DOM helpers. Classic script (injected with chrome.scripting), shares the
// globalThis.YapLess namespace inside the extension's isolated world. Generic: no portal selectors.
(() => {
  const Y = (globalThis.YapLess = globalThis.YapLess || {});
  if (Y.dom) return; // already injected into this page

  const clean = (s) => (s || '').replace(/[\s ]+/g, ' ').trim();
  const FORM_CONTROLS = 'input:not([type=hidden]), select, textarea, button';

  /** Text of an element, ignoring scripts/styles. */
  function textOf(el) {
    return el ? clean(el.textContent) : '';
  }

  /** True when the element (or a disabled fieldset around it) is disabled. */
  function isDisabled(el) {
    return !!el && (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true' ||
      !!el.closest('[aria-disabled="true"]'));
  }

  /** Rendered at all (not display:none / hidden). Visually hidden 1px inputs still count. */
  function isRendered(el) {
    return !!el && el.getClientRects().length > 0;
  }

  /** Lowest element containing every node in the list. */
  function commonAncestor(nodes) {
    if (!nodes.length) return null;
    let anc = nodes[0].parentElement;
    while (anc && !nodes.every((n) => anc.contains(n))) anc = anc.parentElement;
    return anc;
  }

  /** Parses a list of strings as a contiguous integer scale (3-10 options, starting at 0 or 1). */
  function parseScale(values) {
    if (values.length < 3 || values.length > 10) return null;
    const nums = values.map((v) => (/^\s*\d{1,2}\s*$/.test(v) ? Number(v) : NaN));
    if (nums.some(Number.isNaN)) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    if (new Set(sorted).size !== sorted.length) return null;
    if (sorted[0] !== 0 && sorted[0] !== 1) return null;
    for (let i = 1; i < sorted.length; i++) if (sorted[i] !== sorted[i - 1] + 1) return null;
    return { min: sorted[0], max: sorted[sorted.length - 1] };
  }

  /** First whole number appearing in a string, or NaN. */
  function firstInt(s) {
    const m = /\b(\d{1,2})\b/.exec(s || '');
    return m ? Number(m[1]) : NaN;
  }

  /** Text from aria-labelledby / aria-label on an element, if any. */
  function ariaName(el) {
    const ids = el.getAttribute && el.getAttribute('aria-labelledby');
    if (ids) {
      const t = clean(ids.split(/\s+/).map((id) => textOf(el.ownerDocument.getElementById(id))).join(' '));
      if (t) return t;
    }
    return clean(el.getAttribute && el.getAttribute('aria-label'));
  }

  /**
   * Finds the question/label text for a control group.
   * controls: the elements making up the group; container: their common ancestor.
   */
  function questionText(controls, container) {
    const owns = (el) => controls.some((c) => el.contains(c));
    // 1. <legend> of the closest fieldset.
    const fs = container.closest('fieldset');
    const legend = fs && fs.querySelector(':scope > legend');
    if (legend && textOf(legend)) return textOf(legend);
    // 2. ARIA naming on the container or a nearby radiogroup.
    for (let el = container, i = 0; el && i < 3; el = el.parentElement, i++) {
      const n = ariaName(el);
      if (n) return n;
    }
    // 3. Table row: the longest cell that doesn't hold the controls and isn't just a number.
    const tr = container.closest('tr');
    if (tr) {
      const cells = [...tr.cells].filter((c) => !owns(c)).map(textOf).filter((t) => t && !/^\d+\.?$/.test(t));
      if (cells.length) return cells.sort((a, b) => b.length - a.length)[0];
    }
    // 4. Nearest preceding sibling with text (walking up a few levels).
    for (let el = container, depth = 0; el && depth < 3; el = el.parentElement, depth++) {
      for (let sib = el.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.matches(FORM_CONTROLS) || sib.querySelector(FORM_CONTROLS)) break;
        const t = textOf(sib);
        if (t && t.length >= 3) return t;
      }
    }
    return '';
  }

  /**
   * Resolves once the page's DOM has been quiet for `quietMs`, or after `maxMs` at most.
   * Used after each change so re-rendering pages finish before we verify.
   */
  function settle({ quietMs = 60, maxMs = 1000 } = {}) {
    return new Promise((resolve) => {
      let quietTimer;
      const done = () => { clearTimeout(quietTimer); clearTimeout(capTimer); obs.disconnect(); resolve(); };
      const obs = new MutationObserver(() => { clearTimeout(quietTimer); quietTimer = setTimeout(done, quietMs); });
      obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      quietTimer = setTimeout(done, quietMs);
      const capTimer = setTimeout(done, maxMs);
    });
  }

  /** Waits for any DOM mutation, up to timeoutMs. Resolves true if something changed. */
  function nextMutation(timeoutMs) {
    return new Promise((resolve) => {
      const obs = new MutationObserver(() => { obs.disconnect(); clearTimeout(t); resolve(true); });
      obs.observe(document.documentElement, { subtree: true, childList: true });
      const t = setTimeout(() => { obs.disconnect(); resolve(false); }, timeoutMs);
    });
  }

  Y.dom = { clean, textOf, isDisabled, isRendered, commonAncestor, parseScale, firstInt, ariaName, questionText, settle, nextMutation };
})();
