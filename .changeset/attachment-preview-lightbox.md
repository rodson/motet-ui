---
'motet-ui': minor
---

Clicking an image attachment thumbnail opens a full-size preview.

- `AttachmentThumbnail` (shared by `PromptComposer` and `ChatMessage`) now wraps the thumbnail in a "Preview" + file name button. It opens a portalled lightbox with the same local `data:image/*` URL, the file name and a "Close preview" button.
- The preview is an `aria-modal` dialog with a focus trap and theme inheritance: Escape, a backdrop click or the close button dismiss it and focus returns to the thumbnail. Remote URLs are still never loaded; a thumbnail that failed to decode stays a non-interactive icon.

Tests cover opening, Escape, the close button and the message integration; en/zh docs are updated.
