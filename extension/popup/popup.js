// Popup controller: settings UI, validation, and (later) scan/populate.
import { loadSettings, saveSettings, resetSettings } from '../lib/settings.js';
import { resolveRange, validateRange, DEFAULT_SCALE } from '../lib/rating-generator.js';
import { buildPlan, summarize } from '../lib/plan.js';
import { cryptoRng } from '../lib/rng.js';
import { activeTabId, scanTab, fillTab } from './orchestrator.js';
import { ext } from '../lib/browser-api.js';
import { maybeStartTour, runTour } from './tour.js';

const $ = (id) => document.getElementById(id);
const area = ext.storage.session;

const ui = {
  modeRadios: [...document.querySelectorAll('input[name="ratingMode"]')],
  min: $('min'), max: $('max'),
  rangeHint: $('range-hint'), rangeError: $('range-error'),
  overwrite: $('overwrite'),
  feedbackMode: $('feedbackMode'),
  customWrap: $('custom-wrap'), customText: $('customText'),
  populate: $('populate'), reset: $('reset'),
  pageStatus: $('page-status'), result: $('result'),
  boxesWrap: $('boxes-wrap'), boxes: $('boxes')
};

const state = {
  settings: null,
  scale: { ...DEFAULT_SCALE },
  pageReady: false, // set once a supported form is detected
  tabId: null,
  report: null,
  selected: new Set(), // textarea ids the student ticked (not stored)
  busy: false
};

function renderSettings() {
  const s = state.settings;
  ui.modeRadios.forEach((r) => { r.checked = r.value === s.ratingMode; });
  const range = resolveRange(s);
  ui.min.value = range.min;
  ui.max.value = range.max;
  const editable = s.ratingMode !== 'high';
  ui.min.disabled = !editable;
  ui.max.disabled = !editable;
  for (const el of [ui.min, ui.max]) { el.min = state.scale.min; el.max = state.scale.max; }
  ui.rangeHint.textContent = `Scale: ${state.scale.min}–${state.scale.max}`;
  ui.overwrite.checked = s.overwrite;
  ui.feedbackMode.value = s.feedbackMode;
  ui.customWrap.hidden = s.feedbackMode !== 'custom';
  if (ui.customText.value !== s.customText) ui.customText.value = s.customText;
  validate();
}

/** Returns true when settings can be used; shows the error inline otherwise. */
function validate() {
  const check = validateRange(resolveRange(state.settings), state.scale);
  let error = check.ok ? '' : check.error;
  if (!error && state.settings.feedbackMode === 'custom' && !state.settings.customText.trim()) {
    error = 'Type your own feedback, or pick another style.';
  }
  ui.rangeError.textContent = error;
  ui.rangeError.hidden = !error;
  const invalid = !check.ok;
  ui.min.setAttribute('aria-invalid', String(invalid));
  ui.max.setAttribute('aria-invalid', String(invalid));
  ui.populate.disabled = !!error || !state.pageReady || state.busy;
  return !error;
}

async function update(patch) {
  state.settings = await saveSettings(area, patch);
  renderSettings();
}

function readRangeInputs() {
  const min = ui.min.value === '' ? NaN : Number(ui.min.value);
  const max = ui.max.value === '' ? NaN : Number(ui.max.value);
  return { min, max };
}

function bind() {
  ui.modeRadios.forEach((r) => r.addEventListener('change', () => update({ ratingMode: r.value })));
  const onRange = () => {
    const key = state.settings.ratingMode;
    if (key === 'high') return;
    const r = readRangeInputs();
    // Keep invalid input visible (don't overwrite what the user typed), but only store whole numbers.
    if (Number.isInteger(r.min) && Number.isInteger(r.max)) {
      update({ [key]: r });
    } else {
      ui.rangeError.textContent = 'Minimum and maximum must be whole numbers.';
      ui.rangeError.hidden = false;
      ui.populate.disabled = true;
    }
  };
  ui.min.addEventListener('input', onRange);
  ui.max.addEventListener('input', onRange);
  ui.overwrite.addEventListener('change', () => update({ overwrite: ui.overwrite.checked }));
  ui.feedbackMode.addEventListener('change', () => update({ feedbackMode: ui.feedbackMode.value }));
  ui.customText.addEventListener('input', () => update({ customText: ui.customText.value }));
  ui.reset.addEventListener('click', onReset);
  ui.populate.addEventListener('click', onPopulate);
}

const AUDIENCE_LABEL = { faculty: 'Teacher feedback form', subject: 'Course feedback form', general: 'Feedback form' };

function setPageStatus(kind, text) {
  ui.pageStatus.className = 'page-status ' + kind;
  ui.pageStatus.textContent = text;
}

function renderReport(report) {
  state.report = report;
  state.pageReady = !!report.supported;
  if (!report.supported) {
    setPageStatus('bad', `This page isn’t a supported feedback form (${report.reasons[0] || 'nothing recognisable'}). Nothing was changed.`);
    ui.boxesWrap.hidden = true;
    validate();
    return;
  }
  state.scale = { ...report.scale };
  const n = report.groups.length;
  const offered = report.textareas.filter((t) => t.offered).length;
  setPageStatus('ok', `✔ ${AUDIENCE_LABEL[report.audience]} · ${n} rating question${n === 1 ? '' : 's'} ` +
    `(scale ${report.scale.min}–${report.scale.max}) · ${offered} text box${offered === 1 ? '' : 'es'}`);
  renderBoxes(report.textareas);
  renderSettings();
}

function renderBoxes(textareas) {
  ui.boxes.replaceChildren();
  state.selected = new Set(textareas.filter((t) => t.preselect).map((t) => t.id));
  ui.boxesWrap.hidden = textareas.length === 0;
  for (const t of textareas) {
    const li = document.createElement('li');
    if (!t.offered) {
      li.className = 'skipped';
      li.textContent = `${t.label} (skipped: ${t.notes.join(', ')})`;
    } else {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = state.selected.has(t.id);
      box.addEventListener('change', () => {
        if (box.checked) state.selected.add(t.id); else state.selected.delete(t.id);
      });
      const span = document.createElement('span');
      span.textContent = t.label;
      if (t.notes.length) {
        const note = document.createElement('span');
        note.className = 'note';
        note.textContent = `⚠ ${t.notes.join(', ')}. Not ticked by default.`;
        span.appendChild(note);
      }
      label.append(box, span);
      li.appendChild(label);
    }
    ui.boxes.appendChild(li);
  }
}

async function scan() {
  setPageStatus('', 'Checking this page…');
  const res = await scanTab(state.tabId, { wait: 5000 });
  if (res.error) {
    state.pageReady = false;
    setPageStatus('bad', res.error);
    validate();
    return;
  }
  renderReport(res.report);
}

async function onPopulate() {
  if (!validate() || !state.report) return;
  state.busy = true;
  validate();
  setResult('info', 'Filling…');
  try {
    // Re-scan first so the plan matches the page as it is now.
    const fresh = await scanTab(state.tabId, { wait: 0 });
    if (fresh.error || !fresh.report.supported) {
      setResult('bad', fresh.error || 'The form isn’t on the page any more. Nothing was changed.');
      return;
    }
    const keep = new Set([...state.selected].filter((id) => fresh.report.textareas.some((t) => t.id === id)));
    const built = buildPlan(fresh.report, state.settings, keep, cryptoRng());
    if (!built.ok) { setResult('bad', built.error); return; }
    const res = await fillTab(state.tabId, built.plan);
    if (res.error) { setResult('bad', res.error); return; }
    const s = summarize(res.result, built.skipped);
    setResult(s.kind, s.message, s.details);
  } finally {
    state.busy = false;
    validate();
  }
}

let resetArmed = false;
async function onReset() {
  // Confirm only when there's custom text to lose.
  if (state.settings.customText.trim() && !resetArmed) {
    resetArmed = true;
    ui.reset.textContent = 'Confirm reset';
    setResult('info', 'Reset will clear your custom feedback text. Click “Confirm reset” to continue.');
    setTimeout(() => { resetArmed = false; ui.reset.textContent = 'Reset'; }, 5000);
    return;
  }
  resetArmed = false;
  ui.reset.textContent = 'Reset';
  state.settings = await resetSettings(area);
  renderSettings();
  setResult('info', 'YapLess settings restored to defaults. The form on the page was not changed.');
}

/** kind: 'ok' | 'partial' | 'bad' | 'info'. details: optional list of strings. */
export function setResult(kind, message, details = []) {
  ui.result.className = 'result ' + (kind === 'info' ? '' : kind);
  ui.result.textContent = message;
  if (details.length) {
    const ul = document.createElement('ul');
    for (const d of details) {
      const li = document.createElement('li');
      li.textContent = d;
      ul.appendChild(li);
    }
    ui.result.appendChild(ul);
  }
}

async function init() {
  state.settings = await loadSettings(area);
  bind();
  renderSettings();
  // ?tab=<id> lets the automated tests open this page in a tab and target another tab.
  const forced = Number(new URLSearchParams(location.search).get('tab'));
  state.tabId = Number.isInteger(forced) && forced > 0 ? forced : await activeTabId();
  $('help').addEventListener('click', () => runTour(ext.storage.local, 0));
  if (state.tabId == null) { setPageStatus('bad', 'No active tab found.'); maybeStartTour(ext.storage.local); return; }
  const scanned = scan();
  // First-run guide: start once the page check finishes (so the comment-box step can be shown),
  // but don't keep a new user waiting more than ~1.5 s on slow pages.
  await Promise.race([scanned, new Promise((r) => setTimeout(r, 1500))]);
  maybeStartTour(ext.storage.local);
  await scanned;
}

init();
