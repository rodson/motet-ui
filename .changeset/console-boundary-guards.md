---
'motet-ui': patch
---

Guard the console tables against host-supplied page sizes and counts: `DataTable` falls back to a page size of 10 when `pageSize` is zero, negative, fractional-invalid or non-finite, and `Pagination` renders no numbered buttons for a non-finite `pageCount` instead of throwing a `RangeError`. Typing a search query now reports the reset to page 1 once, not on every keystroke.
