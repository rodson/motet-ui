---
'motet-ui': patch
---

Give `FilePreviewPane` tabs visible extents in the library's own `Tabs` style.

- Tabs now fill the 48px bar height, separated by `--mt-border-subtle` hairlines. Hover tints the whole tab with `--mt-bg-hover`; the active tab gets a `--mt-bg-elevated` fill and primary-colour label. No chip-like rounded blocks. (The later patch `file-preview-tab-icons.md` replaces this layout with gapped pills and removes the hairlines and underline.)
- The close button is now an absolute overlay inside its own tab, revealed on tab hover or its own keyboard focus, so it no longer consumes flex width, squeezes the filename to zero or spills over a neighbouring tab.
- Tabs still shrink proportionally without a scrollbar; long names ellipsize with the full name in `title`; roving-keyboard and close-button semantics are unchanged. Only `--mt-*` tokens are used.

Includes a unit test and en/zh docs updates.
