// Generic, evidence-scoring feedback-form adapter.
// It recognises common rating-control patterns rather than any one portal's selectors:
//   - native radio groups with numeric values (scale read from each input's value, never DOM order)
//   - ARIA radiogroups whose radios carry numeric names
//   - ASP.NET AJAX Control Toolkit "Rating" controls (public client-side markup convention)
//   - <select> elements with numeric options
// and classifies textareas by their labels. Everything it changes, it verifies from the DOM.
(() => {
  const Y = (globalThis.YapLess = globalThis.YapLess || {});
  Y.adapters = Y.adapters || {};
  if (Y.adapters.generic) return;
  const { clean, textOf, isDisabled, isRendered, commonAncestor, parseScale, firstInt, ariaName, questionText, settle } = Y.dom;
  const { assertClickable, SafetyError } = Y.safety;

  const FEEDBACK_WORDS = /\b(evaluation|evaluate|feedback|survey|questionnaire|teacher|instructor|faculty|lecturer|professor|course|subject|module|rating|rate)\b/i;
  const FACULTY_WORDS = /\b(teacher|instructor|faculty|lecturer|professor|tutor)\b/i;
  const SUBJECT_WORDS = /\b(course|subject|module|syllabus)\b/i;
  const TA_POSITIVE = /(comment|feedback|remark|suggest|improv|\bwell\b|strength|opinion|review|experience)/i;
  const TA_NEGATIVE = /(complain|\bhod\b|confidential|\bit\b|technical|problem|issue|support|ticket|report a|\bbug\b|contact|help desk|helpdesk|email|address|phone)/i;
  const POSTBACK_TRUE = /AutoPostBack["']?\s*:\s*true/i;

  // ---------- helpers ----------

  const cssEscape = (s) => (globalThis.CSS && CSS.escape ? CSS.escape(s) : s.replace(/["\\]/g, '\\$&'));
  const radiosByName = (name) => [...document.querySelectorAll(`input[type="radio"][name="${cssEscape(name)}"]`)];

  function pageContextText() {
    const parts = [document.title];
    document.querySelectorAll('h1, h2, h3, h4, caption, legend, [role="heading"]').forEach((h) => parts.push(textOf(h)));
    return clean(parts.join(' \u2022 '));
  }

  function inlineScriptsText() {
    return [...document.scripts].filter((s) => !s.src).map((s) => s.textContent).join('\n');
  }

  // ---------- what the student sees ----------
  // Star widgets often lay radios out in a different order from their value attributes
  // (e.g. CSS row-reverse with "input:checked ~ label" highlighting). A student picks a rating
  // by where the star is on screen, so YapLess does the same: the leftmost option is the
  // lowest rating (rightmost on right-to-left pages). Falls back to value order when the
  // options aren't laid out in one horizontal row.

  /** The element the student actually sees for a radio: its label, else the input itself. */
  function radioFace(r) {
    const candidates = [...(r.labels || [])];
    const sib = r.nextElementSibling;
    if (sib && sib.tagName === 'LABEL' && !sib.htmlFor) candidates.push(sib);
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return rect;
    }
    const own = r.getBoundingClientRect();
    return own.width >= 4 && own.height >= 4 ? own : null;
  }

  /**
   * Returns a Map radio -> rating, by on-screen position, or null if the layout can't tell.
   */
  function visualRatings(radios, scale) {
    const faces = radios.map(radioFace);
    if (faces.some((f) => !f)) return null;
    const cx = faces.map((f) => f.left + f.width / 2);
    const cy = faces.map((f) => f.top + f.height / 2);
    const tallest = Math.max(...faces.map((f) => f.height));
    if (Math.max(...cy) - Math.min(...cy) > tallest) return null; // not one row
    const order = radios.map((_, i) => i).sort((a, b) => cx[a] - cx[b]);
    for (let i = 1; i < order.length; i++) if (cx[order[i]] - cx[order[i - 1]] < 2) return null; // overlapping
    const container = commonAncestor(radios) || radios[0].parentElement;
    if (getComputedStyle(container).direction === 'rtl') order.reverse();
    const map = new Map();
    order.forEach((idx, rank) => map.set(radios[idx], scale.min + rank));
    return map;
  }

  /** Function radio -> rating for a radio group (visual position when known, else value). */
  function radioRater(radios) {
    const scale = parseScale(radios.map((r) => r.value));
    const visual = scale && visualRatings(radios, scale);
    return {
      rate: (r) => (visual ? visual.get(r) : Number(r.value)),
      reversed: !!visual && radios.some((r) => visual.get(r) !== Number(r.value))
    };
  }

  // ---------- rating group discovery ----------
  // Each finder returns groups: { id, kind, scale, question, state, value, controls() }.

  function findRadioGroups(claimed, negatives) {
    const byName = new Map();
    for (const r of document.querySelectorAll('input[type="radio"][name]')) {
      if (claimed.has(r)) continue;
      const key = r.name;
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(r);
    }
    const groups = [];
    for (const [name, radios] of byName) {
      const scale = parseScale(radios.map((r) => r.value));
      if (!scale || radios.length !== scale.max - scale.min + 1) {
        negatives.push(`choice group "${name}" isn't a numeric rating`);
        continue;
      }
      radios.forEach((r) => claimed.add(r));
      const container = commonAncestor(radios) || radios[0].parentElement;
      const checked = radios.find((r) => r.checked);
      const rater = radioRater(radios);
      groups.push({
        id: `radio:${name}`,
        kind: 'radio',
        scale,
        question: questionText(radios, container),
        state: radios.every(isDisabled) ? 'disabled' : checked ? 'answered' : 'empty',
        value: checked ? rater.rate(checked) : null,
        orderedByScreen: rater.reversed
      });
    }
    return groups;
  }

  function ariaRadios(group) {
    return [...group.querySelectorAll('[role="radio"]')].filter((r) => r.closest('[role="radiogroup"]') === group && !r.matches('input'));
  }

  function ariaValue(r) {
    for (const attr of ['data-value', 'aria-valuetext', 'aria-label', 'title']) {
      const n = firstInt(r.getAttribute(attr));
      if (!Number.isNaN(n)) return n;
    }
    return firstInt(textOf(r));
  }

  function findAriaGroups(claimed, negatives) {
    const groups = [];
    [...document.querySelectorAll('[role="radiogroup"]')].forEach((g, index) => {
      const radios = ariaRadios(g);
      if (!radios.length || radios.some((r) => claimed.has(r))) return;
      const values = radios.map(ariaValue);
      const scale = values.some(Number.isNaN) ? null : parseScale(values.map(String));
      if (!scale) { negatives.push('an ARIA choice group without numeric ratings'); return; }
      radios.forEach((r) => claimed.add(r));
      const checked = radios.find((r) => r.getAttribute('aria-checked') === 'true');
      groups.push({
        id: `aria:${g.id || index}`,
        kind: 'aria',
        scale,
        question: ariaName(g) || questionText(radios, g),
        state: isDisabled(g) || radios.every(isDisabled) ? 'disabled' : checked ? 'answered' : 'empty',
        value: checked ? ariaValue(checked) : null
      });
    });
    return groups;
  }

  /** Locates the parts of an AJAX Control Toolkit Rating control from its ClientState input. */
  function toolkitParts(hidden) {
    const container = hidden.parentElement;
    if (!container) return null;
    const anchor = container.querySelector('a');
    const holder = anchor || container;
    const items = [...holder.children].filter((c) => c !== hidden && c.tagName !== 'INPUT');
    if (items.length < 3 || items.length > 10) return null;
    const base = (c) => c.className.split(/\s+/).find((k) => /rating|star/i.test(k));
    const first = base(items[0]);
    if (!first || !items.every((c) => base(c) === first && textOf(c) === '')) return null;
    return { container, anchor, items, hidden };
  }

  function findToolkitGroups(claimed, negatives) {
    const groups = [];
    const scripts = inlineScriptsText();
    for (const hidden of document.querySelectorAll('input[type="hidden"][id$="_ClientState"]')) {
      if (!/Rating/i.test(hidden.id)) continue;
      const parts = toolkitParts(hidden);
      if (!parts) { negatives.push('a rating control YapLess couldn’t read'); continue; }
      parts.items.forEach((i) => claimed.add(i));
      const baseId = hidden.id.replace(/_RatingExtender_ClientState$|_ClientState$/, '');
      const current = Number(hidden.value) || 0;
      // Toolkit pages register each control with a `$create(...)` call naming its element id.
      // If the call for this control sets AutoPostBack:true, a star click would post the form.
      const idRe = new RegExp(baseId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])');
      const postback = scripts.split('$create(').some((chunk) => idRe.test(chunk) && POSTBACK_TRUE.test(chunk.slice(0, 2000)));
      groups.push({
        id: `toolkit:${hidden.id}`,
        kind: 'toolkit',
        scale: { min: 1, max: parts.items.length },
        question: questionText(parts.items, parts.container),
        state: isDisabled(parts.container) ? 'disabled' : postback ? 'postback' : current > 0 ? 'answered' : 'empty',
        value: current > 0 ? current : null
      });
    }
    return groups;
  }

  function selectLabel(sel) {
    if (sel.id) {
      const l = document.querySelector(`label[for="${cssEscape(sel.id)}"]`);
      if (l && textOf(l)) return textOf(l);
    }
    return ariaName(sel) || questionText([sel], sel.parentElement || sel);
  }

  function findSelectGroups(claimed) {
    const groups = [];
    [...document.querySelectorAll('select')].forEach((sel, index) => {
      if (sel.multiple || claimed.has(sel)) return;
      const opts = [...sel.options].filter((o) => o.value !== '');
      const scale = parseScale(opts.map((o) => o.value));
      if (!scale) return;
      claimed.add(sel);
      groups.push({
        id: `select:${sel.id || sel.name || index}`,
        kind: 'select',
        scale,
        question: selectLabel(sel),
        state: isDisabled(sel) ? 'disabled' : sel.value !== '' ? 'answered' : 'empty',
        value: sel.value !== '' ? Number(sel.value) : null
      });
    });
    return groups;
  }

  // ---------- textareas ----------

  function textareaLabel(ta) {
    if (ta.id) {
      const l = document.querySelector(`label[for="${cssEscape(ta.id)}"]`);
      if (l && textOf(l)) return { text: textOf(l), source: 'label' };
    }
    const wrap = ta.closest('label');
    if (wrap && textOf(wrap)) return { text: textOf(wrap), source: 'label' };
    const aria = ariaName(ta);
    if (aria) return { text: aria, source: 'label' };
    const near = questionText([ta], ta);
    if (near && near.length <= 140) return { text: near, source: 'nearby' };
    if (ta.placeholder) return { text: clean(ta.placeholder), source: 'placeholder' };
    return { text: '', source: 'none' };
  }

  function minLengthOf(ta) {
    if (ta.minLength > 0) return ta.minLength;
    const hint = `${ta.placeholder || ''} ${textOf(ta.parentElement)}`;
    const m = /min(?:imum)?\.?\s*(?:of\s*)?(\d{1,4})\s*(?:char|characters|chars)?/i.exec(hint);
    return m ? Number(m[1]) : 0;
  }

  function scanTextareas() {
    return [...document.querySelectorAll('textarea')].filter(isRendered).map((ta, index) => {
      const label = textareaLabel(ta);
      const haystack = `${label.text} ${ta.placeholder || ''} ${ta.name || ''} ${ta.id || ''}`;
      const positive = TA_POSITIVE.test(haystack);
      const negative = TA_NEGATIVE.test(haystack);
      const notes = [];
      let offered = true;
      if (ta.readOnly) { offered = false; notes.push('read-only'); }
      if (isDisabled(ta)) { offered = false; notes.push('disabled'); }
      const filled = ta.value.trim() !== '';
      if (filled) notes.push('already has text');
      if (negative) notes.push('looks sensitive or unrelated');
      if (!label.text) notes.push('no label');
      const confidence = positive && !negative && label.source === 'label' ? 'high'
        : positive && !negative ? 'medium' : 'low';
      if (confidence === 'medium') notes.push('label guessed from nearby text');
      if (confidence === 'low' && !negative) notes.push('not clearly a feedback box');
      return {
        id: `ta:${ta.id || ta.name || index}`,
        label: label.text || '(unlabelled box)',
        confidence,
        offered,
        preselect: offered && confidence === 'high' && !filled,
        filled,
        notes,
        maxLength: ta.maxLength > 0 ? ta.maxLength : null,
        minLength: minLengthOf(ta) || null
      };
    });
  }

  // ---------- detection ----------

  function detect() {
    const claimed = new Set();
    const negatives = [];
    const groups = [
      ...findToolkitGroups(claimed, negatives),
      ...findAriaGroups(claimed, negatives),
      ...findRadioGroups(claimed, negatives),
      ...findSelectGroups(claimed)
    ];

    // Dominant scale: the most common one among the groups.
    const counts = new Map();
    for (const g of groups) {
      const k = `${g.scale.min}-${g.scale.max}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const [domKey, domCount = 0] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || [];
    const scale = domKey ? { min: Number(domKey.split('-')[0]), max: Number(domKey.split('-')[1]) } : null;
    for (const g of groups) {
      if (scale && (g.scale.min !== scale.min || g.scale.max !== scale.max) && g.state !== 'disabled') g.state = 'otherScale';
    }

    const context = pageContextText();
    const questionsText = groups.map((g) => g.question).join(' ');
    const keywordHit = FEEDBACK_WORDS.test(context) || FEEDBACK_WORDS.test(questionsText);
    const withQuestions = groups.filter((g) => g.question).length;

    const reasons = [];
    let supported = false;
    if (domCount >= 4 || (domCount >= 2 && keywordHit)) {
      supported = withQuestions >= Math.ceil(groups.length / 2);
      if (!supported) reasons.push('rating controls found, but YapLess couldn’t tell which questions they belong to');
    } else if (groups.length === 0) {
      reasons.push('no rating questions found');
    } else {
      reasons.push(`only ${groups.length} rating control${groups.length > 1 ? 's' : ''} found, which doesn’t look like a feedback form`);
    }
    if (negatives.length) reasons.push(...negatives.slice(0, 3));

    const fac = (FACULTY_WORDS.test(context) ? 2 : 0) + (questionsText.match(new RegExp(FACULTY_WORDS.source, 'gi')) || []).length;
    const sub = (SUBJECT_WORDS.test(context) ? 2 : 0) + (questionsText.match(new RegExp(SUBJECT_WORDS.source, 'gi')) || []).length;
    const audience = fac > sub ? 'faculty' : sub > fac ? 'subject' : 'general';

    return {
      adapter: 'generic',
      supported,
      reasons,
      title: clean(document.title),
      audience,
      scale,
      groups: supported ? groups : [],
      textareas: supported ? scanTextareas() : []
    };
  }

  // ---------- locating, filling, verifying ----------

  function locateGroup(id) {
    const [kind, ...rest] = id.split(':');
    const key = rest.join(':');
    if (kind === 'radio') {
      const radios = radiosByName(key);
      return radios.length ? { kind, radios } : null;
    }
    if (kind === 'toolkit') {
      const hidden = document.getElementById(key);
      const parts = hidden && toolkitParts(hidden);
      return parts ? { kind, ...parts } : null;
    }
    if (kind === 'aria') {
      const g = document.getElementById(key) || document.querySelectorAll('[role="radiogroup"]')[Number(key)];
      return g ? { kind, group: g, radios: ariaRadios(g) } : null;
    }
    if (kind === 'select') {
      const sel = document.getElementById(key) || document.getElementsByName(key)[0] || document.querySelectorAll('select')[Number(key)];
      return sel && sel.tagName === 'SELECT' ? { kind, select: sel } : null;
    }
    return null;
  }

  /** Reads the value the portal would receive for a group (DOM state only). */
  function readGroup(loc) {
    switch (loc.kind) {
      case 'radio': {
        const c = loc.radios.find((r) => r.checked);
        return { value: c ? radioRater(loc.radios).rate(c) : null, consistent: true };
      }
      case 'aria': {
        const c = loc.radios.find((r) => r.getAttribute('aria-checked') === 'true');
        const value = c ? ariaValue(c) : null;
        // If the widget keeps a single hidden input beside it, that must agree too.
        const hiddens = loc.group.parentElement ? [...loc.group.parentElement.querySelectorAll(':scope > input[type="hidden"]')] : [];
        const consistent = hiddens.length !== 1 || value === null || Number(hiddens[0].value) === value;
        return { value, consistent };
      }
      case 'toolkit': {
        const hidden = Number(loc.hidden.value) || null;
        const title = loc.anchor && /^\d+$/.test(loc.anchor.title) ? Number(loc.anchor.title) || null : hidden;
        const lit = loc.items.filter((i) => !/empty/i.test(i.className)).length || null;
        const consistent = hidden === title && hidden === lit;
        return { value: hidden, consistent };
      }
      case 'select':
        return { value: loc.select.value !== '' ? Number(loc.select.value) : null, consistent: true };
      default:
        return { value: null, consistent: false };
    }
  }

  function groupDisabled(loc) {
    if (loc.kind === 'radio') return loc.radios.every(isDisabled);
    if (loc.kind === 'aria') return isDisabled(loc.group);
    if (loc.kind === 'toolkit') return isDisabled(loc.container);
    if (loc.kind === 'select') return isDisabled(loc.select);
    return true;
  }

  function mouse(type, target) {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window, button: 0 }));
  }

  /** Performs the user-equivalent action that selects `value`. */
  function applyGroup(loc, value) {
    switch (loc.kind) {
      case 'radio': {
        const rater = radioRater(loc.radios);
        const target = loc.radios.find((r) => rater.rate(r) === value);
        if (!target) throw new SafetyError(`no option with value ${value}`);
        assertClickable(target, 'radio');
        target.click(); // native: sets checked and fires input + change
        return;
      }
      case 'aria': {
        const target = loc.radios.find((r) => ariaValue(r) === value);
        if (!target) throw new SafetyError(`no option with value ${value}`);
        assertClickable(target, 'aria');
        target.click();
        return;
      }
      case 'toolkit': {
        const star = loc.items[value - 1];
        if (!star) throw new SafetyError(`no star ${value}`);
        if (!loc.anchor) throw new SafetyError('rating control has no clickable element');
        assertClickable(star, 'toolkit');
        // The Toolkit applies the star last hovered, so hover first, then click, then leave.
        mouse('mouseover', star);
        mouse('mousedown', star);
        mouse('mouseup', star);
        mouse('click', star);
        mouse('mouseout', loc.anchor);
        return;
      }
      case 'select': {
        const opt = [...loc.select.options].find((o) => o.value !== '' && Number(o.value) === value);
        if (!opt) throw new SafetyError(`no option with value ${value}`);
        loc.select.value = opt.value;
        loc.select.dispatchEvent(new Event('input', { bubbles: true }));
        loc.select.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
    }
  }

  function locateTextarea(id) {
    const key = id.slice(3);
    const byId = document.getElementById(key);
    if (byId && byId.tagName === 'TEXTAREA') return byId;
    const byName = [...document.getElementsByName(key)].find((e) => e.tagName === 'TEXTAREA');
    if (byName) return byName;
    return /^\d+$/.test(key) ? [...document.querySelectorAll('textarea')].filter(isRendered)[Number(key)] || null : null;
  }

  function writeTextarea(ta, text) {
    ta.value = text;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * Fills a plan: { ratings: [{id, value, question}], texts: [{id, text, label}], overwrite }.
   * Returns per-field results: status 'filled' | 'skipped' | 'failed', with a reason.
   */
  async function fill(plan, guard) {
    const results = [];
    const ok = (r) => results.push({ ...r, status: 'filled' });
    const bad = (r, reason) => results.push({ ...r, status: 'failed', reason });
    const skip = (r, reason) => results.push({ ...r, status: 'skipped', reason });

    for (const item of plan.ratings || []) {
      if (guard.tripped) { skip(item, `stopped: ${guard.tripped}`); continue; }
      const entry = { type: 'rating', id: item.id, label: item.question, value: item.value };
      try {
        let loc = locateGroup(item.id);
        if (!loc) { bad(entry, 'question not found on the page any more'); continue; }
        if (groupDisabled(loc)) { skip(entry, 'locked by the portal'); continue; }
        const before = readGroup(loc).value;
        if (before !== null && !plan.overwrite) { skip(entry, 'already answered'); continue; }
        applyGroup(loc, item.value);
        await settle();
        loc = locateGroup(item.id); // re-query: the page may have re-rendered
        const after = loc && readGroup(loc);
        if (after && after.value === item.value && after.consistent) ok(entry);
        else bad(entry, after && !after.consistent ? 'the page didn’t accept the change consistently' : 'the change didn’t take effect');
      } catch (err) {
        if (err instanceof SafetyError) skip(entry, `left alone for safety: ${err.message}`);
        else bad(entry, err.message);
      }
    }

    for (const item of plan.texts || []) {
      if (guard.tripped) { skip({ type: 'text', id: item.id, label: item.label }, `stopped: ${guard.tripped}`); continue; }
      const entry = { type: 'text', id: item.id, label: item.label };
      const ta = locateTextarea(item.id);
      if (!ta) { bad(entry, 'box not found on the page any more'); continue; }
      if (ta.readOnly || isDisabled(ta)) { skip(entry, 'box is read-only or disabled'); continue; }
      // A box that already has text is only in the plan if the student ticked it themselves.
      writeTextarea(ta, item.text);
      await settle();
      const now = locateTextarea(item.id);
      if (now && now.value === item.text) ok(entry);
      else bad(entry, 'the text didn’t stay in the box');
    }

    // Final pass: catch values a late re-render wiped out.
    await settle();
    for (const r of results) {
      if (r.status !== 'filled') continue;
      if (r.type === 'rating') {
        const loc = locateGroup(r.id);
        const now = loc && readGroup(loc);
        if (!now || now.value !== r.value || !now.consistent) Object.assign(r, { status: 'failed', reason: 'the page reset this answer afterwards' });
      } else {
        const ta = locateTextarea(r.id);
        const want = (plan.texts.find((t) => t.id === r.id) || {}).text;
        if (!ta || ta.value !== want) Object.assign(r, { status: 'failed', reason: 'the page cleared this text afterwards' });
      }
    }
    return results;
  }

  Y.adapters.generic = { name: 'generic', detect, fill };
})();
