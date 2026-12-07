/*
 * Mock portal test harness.
 *
 * This file belongs to the fake university portal, NOT to YapLess.
 * It provides:
 *   - A submit/navigation trap: any submit or guarded-button click is blocked and
 *     reported. Clicks with isTrusted === false (dispatched by script, e.g. an
 *     extension) are flagged red as AUTOMATED.
 *   - An "unrelated field" watcher: fields that YapLess must never touch are
 *     snapshotted at load and compared continuously.
 *   - A state panel showing what the portal "would receive" if submitted.
 *
 * The panel lives in a closed shadow root so it doesn't pollute the page DOM
 * that YapLess scans.
 */
(function () {
  'use strict';

  const harness = {
    submitAttempts: 0,
    automatedClicks: 0,
    events: [],
    config: null,
  };
  window.__mockPortal = harness;

  let shadow;
  let bannerEl;
  let stateEl;
  let unrelatedEl;
  let initialUnrelated = new Map();

  function log(kind, message) {
    harness.events.push({ time: new Date().toISOString(), kind, message });
    console[kind === 'bad' ? 'error' : 'log']('[mock-portal]', message);
  }

  function flash(message, kind) {
    log(kind, message);
    if (!bannerEl) return;
    bannerEl.textContent = message;
    bannerEl.className = 'banner ' + kind;
  }

  function buildPanel() {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    document.documentElement.appendChild(host);
    shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        .panel { position: fixed; left: 0; right: 0; bottom: 0; height: 22vh;
          overflow: auto; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace;
          background: #111827; color: #e5e7eb; box-shadow: 0 -4px 16px #0005;
          z-index: 2147483647; }
        .panel.collapsed { height: auto; }
        .body { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
        .body .banner { grid-column: 1 / -1; }
        .panel header { display: flex; justify-content: space-between; align-items: center;
          padding: 6px 10px; background: #1f2937; font-weight: bold; position: sticky; top: 0; }
        .panel button { font: inherit; background: #374151; color: inherit; border: 0;
          border-radius: 4px; padding: 2px 8px; cursor: pointer; }
        .body { padding: 8px 10px; }
        .banner { padding: 6px 10px; margin-bottom: 8px; border-radius: 4px; }
        .banner.ok { background: #064e3b; }
        .banner.info { background: #1e3a8a; }
        .banner.bad { background: #b91c1c; font-weight: bold; }
        pre { white-space: pre-wrap; margin: 0; }
        h4 { margin: 8px 0 4px; color: #9ca3af; font-size: 11px; text-transform: uppercase; }
        .collapsed .body { display: none; }
      </style>
      <div class="panel">
        <header>Mock portal test panel <button type="button">hide</button></header>
        <div class="body">
          <div class="banner ok">No submit or navigation attempted.</div>
          <div><h4>What the portal would receive</h4><pre class="state"></pre></div>
          <div><h4>Unrelated fields</h4><pre class="unrelated"></pre></div>
        </div>
      </div>`;
    bannerEl = shadow.querySelector('.banner');
    stateEl = shadow.querySelector('.state');
    unrelatedEl = shadow.querySelector('.unrelated');
    const panel = shadow.querySelector('.panel');
    const toggle = shadow.querySelector('header button');
    // Reserve space so the docked panel never covers the page's own buttons.
    const reserve = () => {
      document.documentElement.style.paddingBottom = panel.offsetHeight + 'px';
    };
    toggle.addEventListener('click', () => {
      panel.classList.toggle('collapsed');
      toggle.textContent = panel.classList.contains('collapsed') ? 'show' : 'hide';
      reserve();
    });
    reserve();
    window.addEventListener('resize', reserve);
  }

  function fieldValue(el) {
    if (!el) return '(missing)';
    if (el.type === 'checkbox' || el.type === 'radio') return el.checked;
    return el.value;
  }

  function snapshotUnrelated() {
    initialUnrelated = new Map();
    for (const sel of harness.config.unrelated || []) {
      initialUnrelated.set(sel, fieldValue(document.querySelector(sel)));
    }
  }

  function render() {
    if (!harness.config) return;
    try {
      stateEl.textContent = JSON.stringify(harness.config.getState(), null, 2)
        // keep short arrays (ratings) on one line
        .replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (_, inner) => '[' + inner.replace(/\s+/g, ' ') + ']');
    } catch (err) {
      stateEl.textContent = 'getState() failed: ' + err.message;
    }
    const changed = [];
    for (const [sel, before] of initialUnrelated) {
      const now = fieldValue(document.querySelector(sel));
      if (now !== before) changed.push(`${sel}: ${JSON.stringify(before)} -> ${JSON.stringify(now)}`);
    }
    harness.unrelatedChanges = changed;
    unrelatedEl.textContent = changed.length
      ? 'CHANGED (YapLess must not do this):\n' + changed.join('\n')
      : 'untouched';
    unrelatedEl.style.color = changed.length ? '#fca5a5' : '#6ee7b7';
  }

  // Block every real form submission, whoever triggers it.
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    harness.submitAttempts++;
    flash('FORM SUBMIT EVENT fired (blocked, nothing sent). YapLess must never cause this.', 'bad');
  }, true);

  // Catch requestSubmit()/submit() called directly from script.
  const origSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () {
    harness.submitAttempts++;
    flash('form.submit() CALLED BY SCRIPT (blocked). YapLess must never do this.', 'bad');
    void origSubmit; // never actually submit
  };

  // Navigation links (e.g. "Feedback" buttons): a real user click navigates normally,
  // a script-generated click is blocked and flagged.
  document.addEventListener('click', (e) => {
    if (!harness.config || e.isTrusted) return;
    const links = (harness.config.navLinks || [])
      .flatMap((s) => [...document.querySelectorAll(s)]);
    const hit = links.find((l) => l === e.target || l.contains(e.target));
    if (!hit) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    harness.automatedClicks++;
    flash(`AUTOMATED navigation click on "${hit.textContent.trim()}" (blocked). YapLess must never navigate.`, 'bad');
  }, true);

  document.addEventListener('click', (e) => {
    if (!harness.config) return;
    const guarded = (harness.config.guardedButtons || [])
      .map((s) => document.querySelector(s))
      .filter(Boolean);
    const hit = guarded.find((b) => b === e.target || b.contains(e.target));
    if (!hit) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const label = hit.textContent.trim() || hit.value || hit.id;
    if (e.isTrusted) {
      flash(`You clicked "${label}". Simulated only, nothing was sent.`, 'info');
    } else {
      harness.automatedClicks++;
      flash(`AUTOMATED click on "${label}" (isTrusted=false). YapLess must never do this.`, 'bad');
    }
  }, true);

  /**
   * Pages call MockPortal.init({ getState, unrelated, guardedButtons }).
   * Call again (MockPortal.refresh()) after a page re-renders its form.
   */
  window.MockPortal = {
    init(config) {
      harness.config = config;
      if (!shadow) buildPanel();
      snapshotUnrelated();
      render();
      document.addEventListener('input', render, true);
      document.addEventListener('change', render, true);
      document.addEventListener('click', () => setTimeout(render), true);
      new MutationObserver(() => render()).observe(document.body, {
        subtree: true, childList: true, attributes: true,
      });
    },
    refresh() {
      snapshotUnrelated();
      render();
    },
    render,
  };
})();
