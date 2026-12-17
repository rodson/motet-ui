---
'motet-ui': minor
---

Give presentations their own attachment icon family instead of reusing the blue document colour.

- `AttachmentKind` gains `presentation`: `.ppt` / `.pptx` and `presentation` media types now map to it, with `doc` keeping Word/text files. `previewKind` is unchanged.
- New `--mt-file-presentation` token in both themes (orange on Obsidian, deeper orange on Paper); `AttachmentChip` uses lucide's `Presentation` icon and `data-mt-file-kind="presentation"`.

Includes unit tests and en/zh theming and composer docs.
