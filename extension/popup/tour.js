// First-run guided tour for the popup: highlights one control at a time with a tooltip.
// Back / Next / Skip, keyboard support (Esc skips, arrow keys move), focus kept inside the tooltip,
// and it resumes where it stopped if the popup closed mid-tour.
import { loadTour, saveTour } from '../lib/tour-state.js';

export const TOUR_STEPS = [
  { target: '.brand', title: 'Welcome to YapLess',
    text: 'Here’s a quick tour of the controls. It takes about 30 seconds, and you can skip it any time.' },
  { target: '#page-status', title: 'Page check',
    text: 'YapLess checks the page you’re on and tells you whether it found a feedback form, and how many questions it has.' },
  { target: '.modes', title: 'Rating style',
    text: 'High gives 4–5 stars. Low gives lower ratings. Custom lets you choose your own range.' },
  { target: '.range', title: 'Your range',
    text: 'Every question gets its own random rating, always between Min and Max. Never outside.' },
  { target: '.check', title: 'Already-answered questions',
    text: 'Off by default, so questions you’ve already answered are left alone. Turn it on to re-roll them.' },
  { target: '#feedbackMode', title: 'Feedback style',
    text: 'Choose the tone of the written comment, from positive to critical but respectful, or write your own.' },
  { target: '#boxes-wrap', title: 'Comment boxes',
    text: 'Tick the boxes YapLess should fill. Sensitive or unclear boxes are never ticked for you.' },
  { target: '#populate', title: 'Populate Feedback',
    text: 'Fills the form and checks every answer. YapLess never submits, so review everything and submit it yourself.' },
  { target: '#reset', title: 'Reset',
    text: 'Restores YapLess’s settings to the defaults. It doesn’t change anything on the form.' },
  { target: '#help', title: 'See this again',
    text: 'Click ? any time to replay this guide.' }
];

const visible = (el) => !!el && el.getClientRects().length > 0 && !el.closest('[hidden]');

/** Shows the tour if it hasn't been finished yet. Returns a promise that resolves when it closes. */
export async function maybeStartTour(area) {
  const state = await loadTour(area);
  if (state.done) return;
  return runTour(area, state.step);
}

/** Runs the tour from `startAt` (0-based). Resolves when it is finished or skipped. */
export function runTour(area, startAt = 0) {
  return new Promise((resolve) => {
    const background = [...document.body.children];
    const previousFocus = document.activeElement;

    const root = document.createElement('div');
    root.className = 'tour';
    root.innerHTML = `
      <div class="tour-backdrop"></div>
      <div class="tour-spot" aria-hidden="true"></div>
      <div class="tour-tip" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
        <div class="tour-arrow" aria-hidden="true"></div>
        <p class="tour-count" id="tour-count"></p>
        <h2 id="tour-title"></h2>
        <p id="tour-text"></p>
        <div class="tour-buttons">
          <button type="button" class="tour-skip">Skip tour</button>
          <span class="tour-spacer"></span>
          <button type="button" class="tour-back">Back</button>
          <button type="button" class="tour-next primary">Next</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    background.forEach((el) => { el.inert = true; });

    const spot = root.querySelector('.tour-spot');
    const tip = root.querySelector('.tour-tip');
    const arrow = root.querySelector('.tour-arrow');
    const btnBack = root.querySelector('.tour-back');
    const btnNext = root.querySelector('.tour-next');
    const btnSkip = root.querySelector('.tour-skip');

    // Only steps whose target is currently shown (e.g. comment boxes appear only on supported pages).
    const steps = TOUR_STEPS.filter((s) => visible(document.querySelector(s.target)));
    let index = Math.min(Math.max(0, startAt), steps.length - 1);

    function place() {
      const step = steps[index];
      const target = document.querySelector(step.target);
      if (!visible(target)) return;
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = target.getBoundingClientRect();
      const pad = 4;
      Object.assign(spot.style, {
        top: `${r.top - pad}px`, left: `${r.left - pad}px`,
        width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px`
      });
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      const gap = 12;
      const below = r.bottom + pad + gap + th <= vh || r.top - pad - gap - th < 0;
      const top = below ? r.bottom + pad + gap : r.top - pad - gap - th;
      const left = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), vw - tw - 8);
      tip.style.top = `${Math.max(8, top)}px`;
      tip.style.left = `${left}px`;
      tip.dataset.side = below ? 'below' : 'above';
      const ax = Math.min(Math.max(14, r.left + r.width / 2 - left), tw - 14);
      arrow.style.left = `${ax}px`;
    }

    function render() {
      const step = steps[index];
      root.querySelector('#tour-count').textContent = `${index + 1} of ${steps.length}`;
      root.querySelector('#tour-title').textContent = step.title;
      root.querySelector('#tour-text').textContent = step.text;
      btnBack.hidden = index === 0;
      const last = index === steps.length - 1;
      btnNext.textContent = last ? 'Done' : 'Next';
      btnSkip.hidden = last;
      place();
      btnNext.focus();
      // Remember the position (by its place in the full list) in case the popup closes mid-tour.
      saveTour(area, { done: false, step: TOUR_STEPS.indexOf(step) });
    }

    function close() {
      window.removeEventListener('resize', place);
      root.removeEventListener('keydown', onKey);
      background.forEach((el) => { el.inert = false; });
      root.remove();
      saveTour(area, { done: true }).then(() => {
        if (previousFocus && previousFocus.focus && previousFocus !== document.body) previousFocus.focus();
        resolve();
      });
    }

    function go(delta) {
      const next = index + delta;
      if (next < 0) return;
      if (next >= steps.length) { close(); return; }
      index = next;
      render();
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Tab') {
        // Keep focus on the tooltip's own buttons.
        const buttons = [...tip.querySelectorAll('button')].filter((b) => !b.hidden);
        const i = buttons.indexOf(document.activeElement);
        e.preventDefault();
        const n = (i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[n].focus();
      }
    }

    btnNext.addEventListener('click', () => go(1));
    btnBack.addEventListener('click', () => go(-1));
    btnSkip.addEventListener('click', close);
    root.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);

    if (!steps.length) { close(); return; }
    // Map a saved step (index in TOUR_STEPS) back onto the visible steps.
    const saved = TOUR_STEPS[startAt];
    const pos = saved ? steps.indexOf(saved) : -1;
    index = pos >= 0 ? pos : Math.min(index, steps.length - 1);
    render();
  });
}
