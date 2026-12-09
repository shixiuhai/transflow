# Localization and UX pass (1.24.0)

## Languages

- Source/fallback: 简体中文
- English: complete UI dictionary for Options, Popup, Wordbook, Review, content bubble, toasts, ambient bar, context menus and command descriptions.
- Selection: `Settings → interface language → Auto / 中文 / English`. `Auto` follows `navigator.language`; any non-Chinese browser gets English.
- Manifest `name`/`description` use `_locales/zh_CN` and `_locales/en` (`default_locale: zh_CN`).
- No runtime machine translation of UI strings.

## Why English first

CWS analytics and the target audience: English is the largest non-Chinese segment and the safest first additional locale. Japanese/Korean can follow after store data, using the same dictionary layer.

## Architecture

- `src/core/i18n.ts`: dictionaries, `translateUi`, DOM localization with explicit user-content skip list.
- `public/_locales`: manifest and context-menu strings.
- `initI18n()` in each page entrypoint; React additions are observed with a MutationObserver.
- User content is never translated: `.term`, `.translation`, `.context`, `.uuid`, `.glossary`, `.quote`, `.text`, `.word-main`, inputs and textareas are skipped.
- Language change reloads the page; settings are stored in `chrome.storage.local` under `tf:uiLang`.

## UX changes

- First run automatically opens the 3-step wizard instead of showing a banner plus the full settings page.
- Quick actions (Review / Wordbook / Sync) are hidden until setup is complete.
- Removed the duplicate “Back” button in wizard step 2.
- Added a persistent 3-shortcut “How to use” strip after setup and a bilingual guide at `docs/usage.html`.
- Provider test now explains when required credentials are missing; changing a field clears the previous success/error status.
- About now has version, license, current provider, guide, privacy, GitHub and issue links.
- `options_ui.open_in_tab` is forced true; Chrome’s embedded options dialog was the source of the deformed narrow layout.

## Responsive layout

- `≤560px`: compact header, language selector full width, 3-column quick actions, 1-column provider list, 16px card padding.
- `open_in_tab` removes the worst surface mismatch; narrow windows still work down to 360px.
- English copy was checked at 485px and 1280px.

## Known limits

- Provider error strings returned by third-party APIs may remain in their original language; known errors can be mapped later.
- DOM localization intentionally handles rendered strings; new UI strings must be added to the dictionary.
- Japanese/Korean are not included in this pass.
