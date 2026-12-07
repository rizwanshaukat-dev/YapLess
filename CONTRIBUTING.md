# Contributing to YapLess

Thanks for helping. YapLess is small on purpose, so please read the ground rules before opening a pull request.

## Ground rules

1. **Never submit, save, or navigate.** No code may click or trigger Submit, Save, Next, or any portal button. Never call `form.submit()` or `requestSubmit()`, and never dispatch submit events.
2. **Offline and free.** No network requests, external APIs, AI services, analytics, accounts, or remotely hosted code.
3. **Honest generation.** Feedback comes from local templates and randomness. Don't present it as AI, and don't invent facts about teachers or courses.
4. **Ratings stay in range.** Never generate a rating outside the user's chosen min and max.
5. **Touch only what you're sure of.** Leave disabled, read-only, already-answered, and unrelated fields alone. When unsure, skip the field and tell the user why.
6. **Native events only.** Set values and dispatch the normal `input` and `change` events (or click), the way a user would. Don't reach into framework internals.
7. **Least privilege.** Don't add permissions without a clear justification in the README.

## Project layout

```
extension/          the shipped extension (manifest, popup, content scripts, modules)
  adapters/         portal-specific DOM code lives ONLY here
mock-portal/        fictional portal pages used for testing (not shipped)
tests/              unit tests and simulated browser tests
docs/               design notes and store listing drafts
```

## Adding support for a new portal

Adapters must be built from **real DOM evidence**: sanitized saved HTML or screenshots of the actual pages. Never guess selectors.

1. Save a sanitized copy of the page, with names, IDs, and tokens removed.
2. Add an adapter under `extension/adapters/`.
3. Add tests, and state clearly which results come from real pages and which from mocks.

## Mock portal

Serve the mock pages locally and open `http://localhost:8765/`:

```bash
python -m http.server 8765 -d mock-portal
```

Don't change the mock pages to make YapLess pass. Fix the extension instead. Results on mock pages are **simulated** and don't prove a real portal works.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`). Keep commits small and run the tests before committing.

## Reporting bugs

Open a GitHub issue. Include:
- your browser and its version (Chrome or Edge)
- what you expected and what happened
- the status message YapLess showed

Please **never** paste personal data, student IDs, passwords, or session cookies into an issue.
