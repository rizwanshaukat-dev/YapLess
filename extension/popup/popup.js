// Popup controller: settings UI, validation, and (later) scan/populate.
import { loadSettings, saveSettings, resetSettings } from '../lib/settings.js';
import { resolveRange, validateRange, DEFAULT_SCALE } from '../lib/rating-generator.js';

const $ = (id) => document.getElementById(id);
const area = chrome.storage.session;

const ui = {
  modeRadios: [...document.querySelectorAll('input[name="ratingMode"]')],
  min: $('min'), max: $('max'),
  rangeHint: $('range-hint'), rangeError: $('range-error'),
  overwrite: $('overwrite'),
  feedbackMode: $('feedbackMode'),
  customWrap: $('custom-wrap'), customText: $('customText'),
  populate: $('populate'), reset: $('reset'),
  pageStatus: $('page-status'), result: $('result')
};

const state = {
  settings: null,
  scale: { ...DEFAULT_SCALE },
  pageReady: false // set once a supported form is detected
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
  ui.populate.disabled = !!error || !state.pageReady;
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
  ui.pageStatus.textContent = 'Page detection isn’t available in this build yet.';
}

init();
