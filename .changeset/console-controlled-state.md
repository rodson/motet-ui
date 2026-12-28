---
'motet-ui': minor
---

Give the console tables host-owned state without changing their defaults.

- `RequestLog` accepts `renderDetail(entry, clippedText)`: the host draws the selected row's detail body and receives the same bounded plain text the built-in `<pre>` shows. Returning nothing keeps the existing `<pre>`, and the 50-row / 2000-character bounds are unchanged.
- `DataTable` accepts `query`, `defaultQuery`, `onQueryChange`, `sortKey`, `defaultSortKey` and `onSortChange`. Search text and the sorted column can now be controlled (URL, persistence, external reset); `onSortChange` reports each transition including direction toggles. Uncontrolled behavior and the default DOM are unchanged.
