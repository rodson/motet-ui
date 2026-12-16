---
'motet-ui': minor
---

`motet-ui/ai-sdk`'s `toMotetParts` accepts host-owned `rules`, so a host can express its content policy instead of writing a second mapper.

- `rules.reasoning`, `rules.tool`, `rules.answer`, `rules.url` and `rules.duration` replace the adapter's default step labels, answer selection, URL normalization and metadata duration. `rules.tool` can also return citations from a tool's output; `rules.answer` picks one text index and turns earlier text into `note` steps.
- The adapter still owns assembly: one `process` part, one http(s)-only deduplicated `sources` part, validation of URLs and favicons, and the `done` status that `ChatMessage`'s `streaming` flag overrides. Without `rules` the output is unchanged.
- New exported types: `MotetPartRules`, `ToolPartMapping` and `ToMotetPartsOptions`.
