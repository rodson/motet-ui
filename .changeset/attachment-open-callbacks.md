---
'motet-ui': minor
---

Hosts can open document attachments from the shared chip.

- `PromptComposer` gains `onOpenAttachment(id)` and `ChatMessage` gains `onOpenFile(part)`. With these props the chip's icon and name become an "Open" button, separate from the remove button; without them the chip looks and behaves as before.
- `AttachmentChip` now carries `data-mt-attachment-chip` so hosts and tests can find its root without relying on parent elements. Image thumbnails are unchanged and still open the built-in lightbox.

Tests cover the callbacks, button separation and both renderers; en/zh prop tables are updated.
