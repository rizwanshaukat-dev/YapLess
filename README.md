# YapLess

*Less typing. More surviving university.*

YapLess is a free, open-source browser extension for **Chrome** and **Microsoft Edge**. It speeds up the repetitive faculty and subject feedback forms many universities ask students to fill in. It suggests star ratings within a range you choose and writes short, respectful feedback from local templates. You then review everything and submit the form yourself.

> **Status: early development.** Nothing is released yet. So far YapLess has only been tested against a fictional mock portal (`mock-portal/`). It has **not** been verified on any real university portal.

## What it does

- Generates an independent rating for each question, always within your chosen minimum and maximum.
- Writes feedback from built-in templates (general, positive, balanced, constructive, or your own text). It never invents facts about a teacher or course.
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

A listing on Microsoft Edge Add-ons is planned. An Edge listing does not install the extension in Chrome, so Chrome users load it as shown above or from a GitHub release zip.

## How to use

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
| `storage` | Remembers your settings for the current browser session, using `chrome.storage.session`. They're cleared when the browser closes. |

YapLess requests no host permissions and has no background process.

## Privacy

Everything happens on your device. YapLess stores only your settings, and only for the current browser session. It never stores or transmits form content. See [PRIVACY.md](PRIVACY.md) (to be added).

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 YapLess contributors
