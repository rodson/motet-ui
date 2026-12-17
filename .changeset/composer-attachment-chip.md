---
'motet-ui': minor
---

`PromptComposer` attachment chips show only the file name, with a width cap.

- Each chip is capped at 240px. Long names are truncated with `min-w-0` + `truncate`, and the full name is available in `title` (and stays in the DOM for screen readers).
- The chips no longer render the formatted size or the media-type badge. `ComposerAttachment.size` and `mediaType` remain optional fields in the data type for hosts that use them, so this is not a breaking data change; the internal size formatter is gone.

Tests cover the cap, the truncation classes, `title`, and the absence of size and media type; en/zh docs and prop tables are updated.
