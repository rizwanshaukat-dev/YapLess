# Microsoft Edge Add-ons listing (draft)

> **Status: DRAFT, do not submit yet.** Submit only after the extension has been tested on the live COMSATS portal (milestone 13), with the owner's explicit approval. Until then, keep the "not yet tested" sentence below. Remove it only once the live test passes.

## Display name
YapLess

## Short summary
Unofficial helper for COMSATS University Islamabad students: fills teacher and course feedback forms from local templates. You review and submit.

## Description

YapLess helps **COMSATS University Islamabad** students get through the end-of-semester teacher and course evaluation forms faster.

Less typing. More surviving university.

**What it does**
- Suggests a star rating for every question, always within the range you choose: High (4–5), Low, or your own minimum and maximum.
- Writes short, respectful feedback for the comment box in the style you pick: General, Positive, Balanced, Respectful and constructive, Critical but respectful, or your own text.
- Fills only the fields it can identify with confidence, and checks that every change took effect.

**What it never does**
- It never submits the form, clicks Submit or Next, or moves between pages. You review every answer and submit yourself.
- It never sends data anywhere. It has no servers, accounts, tracking or ads, and works offline.
- It never uses AI. The feedback comes from templates built into the extension.
- It never touches fields it isn't sure about, such as locked, already-answered or unrelated fields.

**How to use**
1. Open a teacher or course evaluation form on the portal.
2. Click the YapLess icon and choose your rating and feedback style.
3. Click **Populate Feedback**.
4. Review every answer, change anything you disagree with, and submit the form yourself.

**Privacy**
YapLess keeps only your settings, and only until you close the browser. It reads only the tab you're on, and only after you click its icon. Privacy policy: <PRIVACY.md URL on GitHub>

**Open source:** <GitHub repository URL>, MIT licensed.

*Not yet tested on the live COMSATS portal. Remove this line after milestone 13.*

**Disclaimer:** YapLess is an independent, unofficial student project. It is not affiliated with, endorsed by, or connected to COMSATS University Islamabad. "COMSATS University Islamabad" is used only to describe which forms the extension is designed for.

## Category
Productivity

## Search terms
COMSATS, CUI, feedback form, teacher evaluation, course evaluation, student, survey

(Check the current Partner Center limits on the number and length of search terms before submitting.)

## Permission justifications (Partner Center asks for these)
- **activeTab:** to read and fill the evaluation form on the current tab, only after the user clicks the extension icon.
- **scripting:** to run the extension's own bundled code on that tab when the user clicks Populate Feedback. No remote code.
- **storage:** to keep the user's settings for the current browser session (`chrome.storage.session`).

## Single purpose
Fill university teacher and course feedback forms (ratings and comments) from local templates, for the student to review and submit manually.

## Data usage disclosure
Collects no user data. No data is sold, transferred or used for unrelated purposes.

## Assets checklist
- [x] Store logo 300×300 PNG (`docs/store/logo-300.png`, rebuilt by `scripts/icons/build-icons.ps1`)
- [ ] Screenshots 1280×800 or 640×400, taken on the **mock portal** (no real student data), captioned "Demo on a test page"
- [ ] Privacy policy URL (PRIVACY.md on GitHub, needs the repo to be public)
- [ ] Package: `npm run package` → `dist/yapless-<version>.zip`

## Accounts and fees
- Microsoft Partner Center developer registration for Edge Add-ons: free. The owner creates the account; Claude never does.
