# Mock Portal: YapLess test ground

A fictional university portal ("Northfield University") for building and testing YapLess before the real feedback forms open (they only appear after semester exams).

**This is not the real portal.** Passing here shows the extension is *robust*, not that it works on the real site. A real-portal adapter still has to be built from real DOM evidence (see `docs/PLAN.md`, milestone 8).

## Run it

From the repo root:

```bash
python3 -m http.server 8765 -d mock-portal
# or: npx --yes http-server mock-portal -p 8765
```

Open <http://localhost:8765/>. Use a local server, not `file://`, so the extension behaves as it would on a real site.

## The pages

### Primary target: `cui-style/` (modelled on our real portal)

From the student's description and a screenshot of the real portal's Bus Route page: the Survey tile opens a list page in the same template (teal bars, navy header row, blue info row per group). Each row has a green **Feedback** button. That button opens an evaluation page with the same table, but the button column holds **star ratings**, with an **Additional Comments** textarea at the bottom.

| Page | What it tests |
|---|---|
| `cui-style/survey.html` | List page with Feedback buttons. YapLess must report "unsupported", change nothing, and **never click Feedback** (a script click is blocked and flagged red; a real click navigates normally) |
| `cui-style/evaluation.html?type=teacher&id=1` | 10-question teacher form, **ASP.NET AJAX Toolkit Rating-style stars**: empty `<span>&nbsp;</span>` items in `<a href="javascript:void(0)">`, value in a hidden `_RatingExtender_ClientState` input. Writing the hidden input directly shows **MISMATCH** in the panel |
| `cui-style/evaluation.html?type=course&id=2` | 8-question course form, same star control |
| `...&stars=radio` | Hidden radio inputs + CSS stars in reverse DOM order (first input = 5) |

The portal looks like ASP.NET WebForms (one `<form id="aspnetForm">` around the whole page, `__VIEWSTATE`, `ctl00_...` IDs). **That's an educated guess, not evidence.** Replace this mock with real markup as soon as it's available (see below).

### Robustness variants

| Page | Built like | What it tests |
|---|---|---|
| `faculty-radio.html` | Old server-rendered (ASP.NET-style) table | Native radio groups found by `name`, question text in a sibling `<td>`, 2 textareas to choose between, hidden state fields |
| `subject-stars.html` | Custom widget | SVG stars as `role="radio"` spans. Writing the hidden input does nothing; you must click. Character counter that only updates on `input` events |
| `faculty-spa.html` | Single-page app (React-like) | Form appears ~1.5 s after load, hashed class names, full re-render on every change (stale element refs), controlled textareas that are **wiped** if `input` isn't fired, a sensitive "complaint to HOD" textarea |
| `subject-edge.html` | Mixed | Disabled question, prefilled answer, "Not applicable" checkbox, `<select>` rating, **1–10 scale**, textarea with no label, readonly textarea, unrelated IT-support textarea and email field |
| `survey-reverse-stars.html` | CSS-only star radios | Radios in DOM order 1→5 shown right-to-left, so the `value` attribute is the opposite of the stars shown. Added after a real-portal bug where High (4–5) showed 1–2 stars. YapLess must pick stars by screen position |
| `unsupported.html` | Dashboard | Has radios and a textarea but is **not** a feedback form; YapLess should refuse |

Each page has an HTML comment at the top describing its traps in detail.

## The test panel

A dark strip at the bottom of every page shows:

- **What the portal would receive**: the page's own internal state, which is the truth. If the screen shows 5 stars but this shows `null`, the fill didn't really work.
- **Unrelated fields**: turns red if anything YapLess must not touch was changed.
- **Banner**: turns **red** if a form submit fires, `form.submit()`/`requestSubmit()` is called, or a Submit/Next/Save/Clear button receives a script-generated click (`isTrusted === false`). Your own real clicks show blue ("simulated, nothing sent").

The panel lives in a closed shadow root, so it won't show up in YapLess's DOM scans.

## Automated checks

Every page exposes `window.__mockPortal` for test scripts:

```js
__mockPortal.submitAttempts     // must stay 0
__mockPortal.automatedClicks    // must stay 0
__mockPortal.unrelatedChanges   // must stay []
__mockPortal.config.getState()  // portal-side truth to assert against
```

Suggested Playwright approach: serve `mock-portal/`, inject YapLess's content-script modules into each page (or load the unpacked extension with `--load-extension`), run "populate", then assert on the values above. Label these results **simulated**.

## When the real portal opens

1. Save a sanitized copy of each real page (remove names, IDs, tokens) to `mock-portal/real/`.
2. Record findings in `docs/PORTAL-DOM.md`.
3. Write the real-portal adapter against those pages and add them to the automated checks.
4. Then do a manual test on the live portal in Chrome and Edge. Never click Submit during testing unless you actually mean to submit.

## Real evidence you can collect TODAY

The feedback form uses the same page template as other portal pages that are open now (Bus Route Registration, and possibly the Survey tile itself). While logged in:

1. Open **Bus Route Registration** (and **Survey**, even if it's empty).
2. Press **Ctrl+S** → "Webpage, HTML only", or **Ctrl+U** and copy the source.
3. Remove your name, registration number, and any long token values. **Do not include cookies or anything from the login page.**
4. Save to `mock-portal/real/` and tell Claude Code: "update cui-style mocks to match the real template".

That confirms the framework (WebForms or not), the table markup, IDs, and how buttons post back. Only the star control itself stays unknown until feedback opens.

## Ask seniors now

Anyone who filled the forms last semester may have screenshots, or the page may still be reachable in their browser history. Even one screenshot of a star rating would tell us which of these variants is closest.
