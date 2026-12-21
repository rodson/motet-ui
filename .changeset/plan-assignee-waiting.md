---
'motet-ui': minor
---

`PlanStep` can name an assignee and process steps can wait on host approval.

- `PlanStep` gains `assignee?: string`. When present, `PlanList` (the `plan` part of `ChatMessage`) shows it on the right of the row as bounded plain text: clipped after 64 characters with an ellipsis, marked `data-mt-plan-assignee`, and never parsed as HTML.
- `ProcessStepStatus` adds `waiting`. A waiting row keeps its neutral icon, shows a neutral status dot (`data-mt-tool-status="waiting"`, coloured with `--mt-text-tertiary` instead of success or danger) on tool-like rows, and renders the readable text "Waiting". The library draws no approve/deny controls; approval UI stays with the host.
- Existing plan steps and process steps without these values keep their appearance and behaviour.
