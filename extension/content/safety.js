// YapLess safety layer. Every synthetic click goes through assertClickable(), and fills run
// inside a navigation guard that stops work the moment a submit or page unload starts.
// YapLess never submits, saves or navigates: there is no form submission code anywhere.
(() => {
  const Y = (globalThis.YapLess = globalThis.YapLess || {});
  if (Y.safety) return;

  const FORBIDDEN_WORDS = /\b(submit|save|next|finish|send|clear|reset|back|previous|continue|done|logout|log out|delete|vote)\b/i;
  const BUTTONISH = 'button, [role="button"], input[type="submit"], input[type="button"], input[type="reset"], input[type="image"], summary';
  const SAFE_HREF = /^(#|javascript:\s*(void\s*\(\s*0\s*\)|;)?\s*;?)$/i;

  class SafetyError extends Error {}

  /** True if a link would not navigate when activated. */
  function isInertLink(a) {
    const href = (a.getAttribute('href') || '').trim();
    return href === '' || SAFE_HREF.test(href);
  }

  /**
   * Throws unless `el` is a rating option we may click: a radio input, an ARIA radio, or a star
   * item inside an inert link. Refuses anything that is, or sits inside, a button or a real link,
   * or carries submit/next/save-style wording.
   */
  function assertClickable(el, kind) {
    if (!el || !el.isConnected) throw new SafetyError('control is no longer on the page');
    if (el.closest(BUTTONISH)) throw new SafetyError('control sits inside a button');
    const link = el.closest('a[href]');
    if (link && !isInertLink(link)) throw new SafetyError('control sits inside a link that would navigate');
    const onclick = [el, link, el.parentElement].filter(Boolean).map((n) => n.getAttribute('onclick') || '').join(' ');
    if (/__doPostBack|submit\s*\(|location\s*[.=]/i.test(onclick)) throw new SafetyError('control posts the page back');
    const words = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''} ${el.getAttribute('value') || ''}`;
    if (FORBIDDEN_WORDS.test(words)) throw new SafetyError('control looks like a navigation or submit control');
    if (kind === 'radio' && !(el.matches('input[type="radio"]'))) throw new SafetyError('not a radio input');
    if (kind === 'aria' && el.getAttribute('role') !== 'radio') throw new SafetyError('not an ARIA radio');
  }

  /**
   * Runs `work(guard)` while watching for submit / unload. guard.tripped becomes a reason string
   * as soon as the page starts leaving; work must check it between steps and stop.
   */
  async function withNavigationGuard(work) {
    const guard = { tripped: null };
    const onSubmit = () => { guard.tripped = guard.tripped || 'the form started submitting'; };
    const onLeave = () => { guard.tripped = guard.tripped || 'the page started to reload or navigate'; };
    document.addEventListener('submit', onSubmit, true);
    window.addEventListener('beforeunload', onLeave, true);
    window.addEventListener('pagehide', onLeave, true);
    try {
      return await work(guard);
    } finally {
      document.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('beforeunload', onLeave, true);
      window.removeEventListener('pagehide', onLeave, true);
    }
  }

  Y.safety = { assertClickable, withNavigationGuard, isInertLink, SafetyError };
})();
