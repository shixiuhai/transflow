# Visual polish plan and page inventory (v1.25)

## 1. Surface inventory

| # | Surface | States reviewed |
|---|---|---|
| 1 | `options.html` | first-run wizard steps 1–3; Providers; Reading & selection; Wordbook; Usage; About; EN/ZH; 485/1280 |
| 2 | `popup.html` | empty editor; translated result; provider/status; language menus; nav; 380 |
| 3 | `review.html` | intro/empty; active card front; revealed back; grade row; controls; complete state |
| 4 | `vocab.html` | empty state; item list; filters/sorts; add/edit modal; word-breakdown modal; sync box; toast |
| 5 | Content bubble | paper / auto / glass / contrast; long source; word panel; drag; playing/stopped; 390/1440 |
| 6 | Page translation | blend / card / mask / replace; light/dark; headings/lists/tables; 1440/1024/390 |
| 7 | Transient UI | toast; ambient progress; trigger; error/empty; select menus; focus states |

## 2. Findings

1. Native `<select>` popups are rendered by the OS/browser and cannot follow the extension's warm-paper design. Replaced with an in-house accessible `Select` component.
2. The language switcher was a full-width native select at 485px, making the header look like a form. It is now a 132px compact trigger with a custom menu.
3. English UI had Chinese leaks in Review card states (`掌握度`, prompt, Show meaning, Undo, End review) and Wordbook row actions/modal (`编辑`, `删除`, labels).
4. The review `1 天` label became `1 days`; fixed singular/plural.
5. The `Space` keycap on the teal primary button was low contrast; keycap now inherits the button color and uses a translucent fill.
6. At 390px the page-translation ambient bar competed with the restore button; mark/percentage hide and text becomes flexible.
7. Wordbook row actions wrapped too early on desktop; action column widened, still collapses on mobile.
8. Native selects at popup/vocab were inconsistent with the 38px/32px control scale. Custom triggers use 38px, 34px in the language row, 34px in the wordbook toolbar.
9. Custom menu items are 32px with 6px radius, selected state, checkmark, hover, keyboard navigation, Escape, outside-click and viewport clamping.

## 3. Design rules

- Radius: 9px controls, 10px menus/cards, 16px large surfaces.
- Control heights: 38px default, 32–34px compact.
- Focus: 2px accent ring via `:focus-visible`; menu items are keyboard reachable.
- Type: source/body 12.5–13px; page translation body inherits page font; review display uses display scale.
- Color: existing `--tf-*` tokens only; no new one-off palette.
- Menus render in a portal at the viewport edge, min width 180px, max height `min(280px, 50vh)`.

## 4. Iterations

1. Inventory + baseline screenshots (options 485/1280, popup 380, review/vocab 1280, content modes).
2. Replaced all native selects with `src/ui/Select.tsx`; added compact header language trigger.
3. Fixed EN/ZH leaks; added review/wordbook strings and dynamic patterns.
4. Responsive fixes: 390 ambient, wordbook actions, keycap contrast, singular intervals.
5. Re-audited every page in English; Chinese residual scan on settings/popup/vocab/review returns no UI strings (user content excluded).

## 5. Verification

- 61 unit tests.
- `file://` smoke 37/37; 3 local-HTTP provider checks require `TF_SMOKE_HTTP=1`.
- Real Chrome screenshots: `docs/screenshots-1.24/` and `docs/visual-audit/`.
- Final visual screenshots for this pass: `docs/screenshots-1.25/`.

## 6. Full-browser verification (2026-12-10)

Earlier screenshots were extension-page crops. This pass re-captured the real Chrome window (tab bar + address bar) under Xvfb/metacity:

- `docs/screenshots-browser/popup-1440.png` — action popup anchored over a page.
- `settings-1440.png` / `settings-500.png` — settings as a real browser tab, desktop and narrow.
- `review-1440.png`, `vocab-1440.png` — real browser tabs.
- `bubble-1440.png` — selection bubble over page content.
- `page-1440.png` — full-page translation with ambient bar.

### Multilingual wordbook check

Added and displayed, in English UI:

- `韧性` → `resilience`, `zh → en`
- `人工智能` → `artificial intelligence`, `zh → en`
- `serendipity` → `意外发现美好事物的能力`, `en → zh`

The Chinese terms are user content and are not translated by the UI dictionary; direction labels and review cards preserve `zh → en`.


### Narrow full-browser framing

`settings-500.png` was re-captured from the Chrome window itself at a narrow width. It now includes the complete tab/address chrome, the full settings page inside the browser, and 24px page side margins; it is not a cropped extension panel or a desktop capture with another window behind.
