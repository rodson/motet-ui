---
'motet-ui': minor
---

`PromptComposer` renders attachments from props, and `ChatMessage` renders `file` parts.

- `PromptComposer` gains `attachments`, `onAttach`, `onRemoveAttachment` and `accept`. When both `attachments` and `onAttach` are given it renders the paperclip button, the hidden `<input type="file" multiple>` and the attachment chip row; remove buttons appear only with `onRemoveAttachment`. The host owns the `ComposerAttachment[]` list and reads the files itself. With none of these props the composer looks as before.
- `ChatMessagePart` gains `{ type: 'file', mediaType, filename?, url? }`. `ChatMessage` draws a file icon, the filename (or `mediaType` when absent) and a type badge for assistant and user messages alike, and never loads `url` — no `<img>` or `<a>` is rendered.
- The optional `motet-ui/ai-sdk` adapter maps AI SDK `file` parts to `file` parts, placed before the `process`, `text` and `sources` parts.

New exported type: `ComposerAttachment`.
