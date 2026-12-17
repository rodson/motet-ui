---
'motet-ui': minor
---

`PromptComposer` shows image attachments as thumbnails and gives document chips a coloured type icon.

- `ComposerAttachment` gains an optional `url`. Only `data:image/*` URLs are ever put into an `<img src>`; anything else falls back to a text chip, so a host cannot trigger a remote load. Image attachments with such a URL render as 64px rounded thumbnails in a row above the rest, each with its own remove button.
- The remaining attachments render as chips below, with an `aria-hidden` type icon carrying `data-mt-file-kind` (`pdf`, `sheet`, `doc`, `image`, `generic`) inferred from `mediaType` and the filename extension. New `--mt-file-*` tokens colour the icons in both themes; the chips keep their 240px cap, truncation and `title`, and still show no size or media-type text. A thumbnail whose data URL fails to load falls back to an image icon instead of rendering broken alt text. The chips are outlined transparent rows with a hover-only tint, so the attachment area has no filled grey pills.

New `attachmentKind` helper with unit tests, composer tests for thumbnails, colours, URL safety and removal, plus en/zh docs, prop tables, theming token tables and design tokens.
