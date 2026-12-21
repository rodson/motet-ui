---
'motet-ui': minor
---

`ChatMessage` file parts now use the composer's attachment chips and image previews, grouped into an image row and a document row.

- New internal `AttachmentChip` component, shared by `PromptComposer`'s document row and `ChatMessage`'s `file` part: outlined transparent row, coloured type icon (`data-mt-file-kind`), name capped at 240px with truncation and `title`, optional remove button, hover-only tint. The old `file` part's `mediaType` text badge is gone, so long MIME types no longer stretch a message row.
- `attachmentKind` also recognises `text/csv` as a sheet even without a `.csv` extension, so a `file` part with no filename gets the green sheet icon.
- `ChatMessage` uses the same `AttachmentChip` and `AttachmentThumbnail` internals as the composer. A `file` part with a local `data:image/*` `url` becomes a 64px thumbnail; a user message puts the image previews in one row and the document chips in the next, both right-aligned. Remote URLs are still never loaded and no `<a>` is rendered for a file part.

Tests cover the shared chip and thumbnail, both renderers and the CSV kind; en/zh docs and prop tables are updated.
