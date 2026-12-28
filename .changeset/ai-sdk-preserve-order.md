---
'motet-ui': minor
---

Add `preserveOrder` to `ToMotetPartsOptions` in `motet-ui/ai-sdk`. When true, `toMotetParts` places each assembled block at its position in `message.parts` instead of the fixed `file → plan → artifact → interjection → process → text → sources` order; text parts keep their own positions. The single `process` and `sources` parts still aggregate the whole turn, and `rules.answer`, note suppression, `rules.duration`, http(s) validation and deduplication are unchanged. The default `false` keeps the existing order and output byte for byte.
