---
'motet-ui': minor
---

`ModelSelector` is removed from the public API.

- The component, its `motet-ui/ai` export, its docs page and its shadcn registry item are gone. Importing `ModelSelector` from `motet-ui` or `motet-ui/ai`, or installing `@motet/model-selector`, now fails.
- Nothing replaces it: a model picker is a `Select` (or `Button` + `Modal`) bound to the host's own model list, and the host owns which models exist.
- This follows the earlier trim in the same release line, which removed `CommandPalette`, `SourceCitations`, `InlineCitation`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave`, and reduced `ChatMessagePart` to `'text' | 'process'`.
- `ChatMessage` keeps text and process parts, `ProcessTimeline` draws a turn's thinking and tool steps, and assistant text renders as Markdown by default.
