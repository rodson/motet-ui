---
'motet-ui': minor
---

Add an injectable `renderPreview` viewer to `FilePreviewPane` and export `PreviewKind` from `motet-ui/ai`.

- Called after the local `data:` URL check and before the built-in viewers, with `(file, kind)`; a returned node becomes the tabpanel body and `null` / `undefined` falls back to the built-in PDF, image and text viewers and the `unsupportedLabel` placeholder. Hosts can supply their own viewers for otherwise unsupported types without the library taking on parser dependencies.
- Custom bodies own their loading states, caching and accessible semantics; remote URLs are still never handed to a viewer.

Includes unit tests, en/zh docs pages, prop tables, an updated live preview, and the regenerated registry entry.
