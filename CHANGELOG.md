# Changelog

All notable changes to YapLess are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-23 (beta)

### Fixed
- Star ratings built from radio buttons whose values run opposite to the stars shown (High showed only 1–2 stars). YapLess now picks stars by where they appear on screen, like a student would.

## [0.1.0] - 2026-12-08 (beta)

### Added
- Manifest V3 extension for Chrome, Edge, Opera and Firefox (140+) with only `activeTab`, `scripting` and `storage` permissions.
- Popup with rating modes (High 4–5, Low, Custom), written-feedback styles (General, Positive, Balanced, Respectful and constructive, Custom), a comment-box picker, and Populate and Reset buttons.
- Local rating generator: each question gets an independent rating, always within the chosen range.
- Local feedback templates for teacher and course forms, including a "Critical but respectful" style for low ratings. No AI and no network.
- Generic form detection for native radio groups, ARIA star ratings, ASP.NET AJAX Toolkit-style star ratings, and numeric dropdowns.
- Verified filling: every change is checked against the page after it's made. Disabled, already-answered, different-scale and sensitive fields are skipped and reported.
- Safety guards: never submits or navigates, refuses controls inside buttons or navigating links, refuses auto-postback ratings, and stops if the page starts submitting or unloading.
- Settings kept in session storage, cleared when the browser closes.
- A small "made by a fellow survivor" tagline at the bottom of the popup.
- First-run guided tour of the popup, with Back, Next and Skip, keyboard support, resume, and a ? button to replay it.
- `npm run package` builds a Chromium zip (Chrome, Edge, Opera) and a Firefox zip.
- Unit tests, plus simulated browser tests against a fictional mock portal.

### Known limitations
- **Not yet tested on any real university portal.** Results so far come only from the mock portal.
- Forms inside cross-origin iframes can't be reached.
