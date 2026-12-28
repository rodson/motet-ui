---
'motet-ui': minor
---

Extend `MotetLabels` with ten optional keys for visible words and templated accessible names: `previewAttachment`, `removeAttachment`, `selectAllRowsOnPage`, `selectRow`, `rowSelected`, `rowsSelected`, `sourceOne`, `sourcesMany`, `waiting` and `resetFilters`. Components compose plural and interpolated strings from short words or prefixes, so a host translation needs no formatter API and `MotetLabels` stays a map of React nodes. English defaults, DOM, per-component override priority and the non-string `labelText` fallback are unchanged.
