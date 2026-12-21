---
'motet-ui': patch
---

Make `FilePreviewPane` tabs shrink instead of scrolling the tab bar.

- Replace the tab bar's `overflow-x-auto` with `overflow-hidden`, so opening many files no longer produces a horizontal scrollbar.
- Tab wrappers and buttons get `min-w-0` and lose `shrink-0`; the name span keeps `max-w-[160px] truncate`, so tabs keep their natural width when there is room and shrink proportionally when crowded. The full name stays in the tab's `title`.

Includes a unit test and en/zh docs updates.
