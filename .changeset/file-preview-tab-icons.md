---
'motet-ui': patch
---

Give every file a shape-distinct type icon in one consistent family and redesign `FilePreviewPane` tabs around it.

- New shared `FileKindIcon` picks one of six `--mt-file-*` coloured markers from `attachmentKind`. All six use the same 14px lucide `File*` folded-corner outline with a type-specific glyph: `FileType` (PDF, red), `FileSpreadsheet` (green), `FileText` (blue), `FileChartColumn` (presentation, orange), `FileImage` (purple) or `File` (generic, grey). `AttachmentChip` (composer row and `ChatMessage` file parts) and the preview tabs use the same set, with `data-mt-file-kind` and `aria-hidden` intact.
- `FilePreviewPane` tabs are thin strips: an icon before the name, a rounded `--mt-bg-elevated` pill for the active tab, `--mt-bg-hover` on hover, a small gap between tabs and no hairline separators or underline. The close button stays an overlay inside its pill, but the label now reserves room for it on hover/focus (and touch pointers get a 24px target), so the × never covers the name. It fades in over 150ms and hides instantly on leave, matching the instant removal of the padding reserve. Tabs still shrink proportionally without a scrollbar, ellipsizing long names with the full name in `title`. Roving-keyboard and close-button semantics are unchanged.

Includes unit tests and en/zh docs updates.
