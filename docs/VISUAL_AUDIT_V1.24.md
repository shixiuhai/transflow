# Page translation visual audit (1.24.0)

Scope: the four page modes (`blend`, `card`, `mask`, `replace`) at 1440, 1024 and 390 CSS px, light and dark sections, headings, lists, tables, blockquotes and long text.

## Defects found

1. **Heading translations were tiny.** `h1 + .tf-block` used `0.52em` against the page's body font, producing 8–9px text under a 46px headline. Fixed to a responsive 1.6rem / 1.25rem / 1.05rem scale.
2. **Replace mode destroyed inline markup.** Only `textContent` was saved, so links, `<strong>`, and inline code disappeared after restore. Now stores `innerHTML` and restores it.
3. **List translations escaped the list.** They were inserted after `<li>`, losing indentation and bullet context. They are now appended inside the list item.
4. **Table translations** are appended inside the cell, with a regression test.
5. **Mask mode could not be revealed by touch or keyboard.** Blocks now have `tabindex=0`, `role=button`, Enter/Space and click toggling, plus the existing hover/focus reveal.
6. Heading and body translation contrast on dark sections needs palette-aware colors; `renderBlock` already applies per-block palette values; the static harness uses representative light/dark colors.

## Resolution checks

- 1440 / 1024 / 390: no horizontal overflow (`scrollWidth === innerWidth`).
- Heading/list/table blocks remain within the article column.
- Long translations wrap; no fixed heights.
- Replace mode restores the exact inline markup (unit test).
- Mask is blurred by design; reveal is explicit and accessible.

## Files

- Harness screenshots: `docs/visual-audit/`
- Render implementation: `src/core/render/blocks.ts`
- Tests: `tests/unit/blocks.test.ts`

## Bubble styles (real file-URL Chrome)

Bubble styles were exercised with the actual content script at 1440×900 and 390×844:

- `paper`: warm paper, 360px card at 390, bottom inside viewport.
- `auto`: palette sampled from the page.
- `glass`: translucent surface; readable over the cream article.
- `contrast`: dark high-contrast card.

The 390px bubble keeps the drag header, source quote, translation, and action row inside the viewport; action labels wrap to two rows rather than overflowing.

Screenshots: `docs/visual-audit/paper-*.png`, `auto-*.png`, `glass-*.png`, `contrast-*.png`.
