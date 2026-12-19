---
'motet-ui': minor
---

`ProcessTimeline` gains a dedicated tool-call row: a bare wrench icon, a status dot and an optional label.

- `ProcessStepKind` adds `toolCall` (a wrench in the shared bare icon style, `data-mt-tool-icon` / `data-mt-tool-call` hooks and a `data-mt-tool-status` dot in the success/danger token). `tool` keeps the legacy code icon, so existing steps are unchanged.
- `ProcessStep.label` is now optional. A host that already supplies `badge` and `meta` can omit it and get one compact row instead of a redundant "Ran <name>".
- The default `motet-ui/ai-sdk` adapter maps unrecognized tool names to `toolCall`, so hosts without `rules.tool` get the new row too.

Steps without the new kind keep their existing icons, labels and plain-text behaviour.
