---
'motet-ui': patch
---

Render user messages with attachments as one bubble with inline file references.

- `ChatMessage` user turns no longer split into a thumbnail row, a document-chip row and a separate text bubble. Local `data:image/*` previews sit in a row at the top of the existing user bubble, then document references and plain text flow together below, wrapping with the bubble.
- New internal `FileReference` is a subtle rounded chip (`--mt-bg-subtle`, `--mt-border-default`, `--mt-bg-active` on hover) with the shared 14px `File*` type icon and a `--mt-text-primary` filename. With `onOpenFile` the name is a button labelled "Open <name>"; without it, plain text. Icons are `aria-hidden` and carry `data-mt-file-kind`; no `<a>` is rendered and remote URLs are never loaded.
- Assistant `file` parts, the composer's attachment chips, the thumbnail lightbox, copying, streaming and part ordering are unchanged. Only `--mt-*` tokens are used.

Includes unit tests and en/zh docs updates.
