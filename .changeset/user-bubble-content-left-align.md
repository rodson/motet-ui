---
'motet-ui': patch
---

Left-align the content of `ChatMessage` user bubbles.

- The bubble keeps its right-side position in the row, but `text-right` becomes `text-left` and the thumbnail row's `justify-end` becomes `justify-start`. Inline file references and text now wrap from one left edge instead of forming a ragged right-aligned stack.
- Inline formatting context, part order, `Open <name>` semantics and the bubble's rounded corner are unchanged.

Includes a unit test and en/zh docs updates.
