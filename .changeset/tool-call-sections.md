---
'motet-ui': minor
---

`ProcessTimeline` renders structured tool-call rows, so a host can show a compact tool name, an argument preview and labelled input/result/error sections instead of a wall of raw JSON.

- `ProcessStep` gains `badge?: string` (a monospace chip before the label), `meta?: string` (a dim one-line preview after it) and `sections?: ProcessStepSection[]`. `ProcessStepSection` is `{ label, text, tone?: 'default' | 'error' }` and is exported from `motet-ui/ai`.
- A step with `sections` or `detail` is a disclosure button. The body priority is `renderDetail` → `sections` → plain-text `detail`; `renderDetail` is called for every expandable step, and the plain-text colour/whitespace applies only to the plain-text fallback. `badge`, `meta` and section text are clipped to bounded lengths.
- `ChatMessage` forwards the new fields through its existing `process` part and still owns `renderStepDetail`. Steps without the new fields keep their existing plain-text behaviour.
