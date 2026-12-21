---
'motet-ui': minor
---

New `FilePreviewPane` component for tabbed attachment previews, in the library's component style.

- Exported from `motet-ui/ai` (and the root). The host owns `tabs`, `activeId`, selection/close callbacks and placement; the pane owns the `tablist`/`tabpanel` semantics, roving-index keyboard behaviour (matching `Tabs`), `--mt-*` styling, focus rings and localizable labels.
- Viewers: PDFs in an iframe, images contained, text decoded from the data URL, and a placeholder for unsupported types. Only local `data:` URLs may reach an `<iframe src>` or `<img src>`.
- `lib/file-kind` gains `previewKind`, `isLocalDataUrl` and `decodeDataText`, shared with the pane. Tab close buttons are revealed on hover or focus rather than always visible; `onCloseAll` remains optional for hosts that want an in-pane dismiss button.

Includes unit tests, en/zh docs pages, prop tables, a live preview, registry entry, manifest/coverage updates and docs tests.
