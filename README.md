<p align="center"><img src="docs/store/logo-300.png" alt="YapLess logo: a smiling clipboard in sunglasses and a graduation cap, holding a star wand" width="220"></p>

# YapLess

*Less typing. More surviving university.*

YapLess is a free, open-source browser extension for **Chrome**, **Microsoft Edge**, **Opera** and **Firefox**. It speeds up the repetitive faculty and subject feedback forms many universities ask students to fill in. It suggests star ratings within a range you choose and writes short, respectful feedback from local templates. You then review everything and submit the form yourself.

> **Status: early development.** Nothing is released yet. So far YapLess has only been tested against a fictional mock portal (`mock-portal/`). It has **not** been verified on any real university portal.

YapLess is designed for the teacher and course evaluation forms on the **COMSATS University Islamabad** student portal. Its detection is generic, so it may also work on similar portals.

> **Unofficial.** YapLess is an independent student project. It is not affiliated with, endorsed by, or connected to COMSATS University Islamabad.

## What it does

- Generates an independent rating for each question, always within your chosen minimum and maximum.
- Writes feedback from built-in templates (general, positive, balanced, constructive, critical but respectful, or your own text). It never invents facts about a teacher or course.
- Lets you choose which comment boxes to fill.
- Fills only fields it can identify with confidence, then checks that each change actually took effect.

## What it never does

- **It never submits, saves, or navigates.** It does not click Submit, Save, Next, or any other portal button. You submit the form yourself.
- It never sends data anywhere. It has no servers, accounts, analytics, ads, or AI services, and it works offline.
- It never presents template text as AI-generated.
- It never touches fields it isn't sure about, such as disabled, read-only, already-answered, or unrelated fields.

## Install (development build)

No store release exists yet. To try the development version:

**Chrome**
1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.

**Microsoft Edge**
1. Download or clone this repository.
2. Open `edge://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.

**Opera**
1. Download or clone this repository.
2. Open `opera://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.

**Firefox** (version 140 or later)
1. Download or clone this repository, then run `npm run package`. This creates `dist/firefox/`, a copy of the extension with the extra manifest settings Firefox needs.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select `dist/firefox/manifest.json`.
4. Temporary add-ons are removed when Firefox closes. A signed Firefox release would install permanently.

Chrome, Edge and Opera share one package (`dist/yapless-<version>-chromium.zip`). Firefox gets its own package (`dist/yapless-<version>-firefox.zip`), built from the same code with a few extra manifest settings.

A listing on Microsoft Edge Add-ons is planned. An Edge listing does not install the extension in Chrome, so Chrome users load it as shown above or from a GitHub release zip.

## How to use

The first time you open YapLess, a short guided tour points out each control. You can skip it, and replay it any time with the **?** button.

1. Open a feedback form on your portal.
2. Click the YapLess icon.
3. Choose a rating mode and feedback mode, and tick the comment boxes to fill.
4. Click **Populate Feedback**.
5. **Review every answer**, change anything you disagree with, and submit the form yourself.

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Lets YapLess read and fill the page you're on, **only after you click its icon**. It gets no access to any other tab or site. |
| `scripting` | Runs YapLess's own bundled code on that page when you click **Populate Feedback**. No code is downloaded. |
| `storage` | Remembers your settings for the current browser session (`storage.session`, cleared when the browser closes), and whether you've seen the guided tour (`storage.local`). |

YapLess requests no host permissions and has no background process.

## Privacy

Everything happens on your device. YapLess stores only your settings, and only for the current browser session. It never stores or transmits form content. See [PRIVACY.md](PRIVACY.md).

## Known limitations

- **Not yet verified on a real university portal.** It has been tested only against the fictional pages in `mock-portal/`.
- It skips questions that use a different scale from the rest of the form (for example a 1–10 question on a 1–5 form). Answer those yourself.
- It can't reach forms inside an embedded frame from another website.
- If a portal's star control ignores script-generated clicks, YapLess reports those questions as not filled rather than pretending.

## Development

Requires Node.js 18 or later.

```bash
npm install                  # dev-only: Playwright for browser tests
npx playwright install chromium
npm test                     # unit tests (no browser)
npm run test:e2e             # simulated browser tests against mock-portal/
```

The browser tests load a **test-only** copy of the extension (built into `.test-extension/`) that adds localhost access, because automation can't click the toolbar icon to grant `activeTab`. The shipped `extension/` folder is never changed.

**Simulated test results are not real-portal results.** See [CONTRIBUTING.md](CONTRIBUTING.md) for more.

## Reporting bugs

Open a GitHub issue with your browser and version, what you expected, and the status message YapLess showed. Don't include personal data, student IDs, passwords, or cookies.

## License

[MIT](LICENSE) © 2026 YapLess contributors
