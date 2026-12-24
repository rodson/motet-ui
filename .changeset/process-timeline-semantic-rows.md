---
'motet-ui': minor
---

`ProcessTimeline` gains semantic rows, a declaratively described done summary and a host-supplied header icon, with `ChatMessage` forwarding the new props to its `process` part.

- `ProcessStepKind` adds `read` and `edit` (eye and file-pen), and `command` now draws a terminal icon; every kind icon carries `data-mt-step-icon` with its kind. Colours come only from `--mt-*` tokens, so both themes follow.
- `ProcessStep.segments` replaces `label` with toned inline fragments (`ProcessStepSegment`: `muted`, `strong`, `success`, `danger`), capped at 8 fragments and 120 characters each. A row keeps its badge, meta, sections, nested children and existing icon/status logic.
- `ProcessStep.copy` adds a declarative row-end clipboard button, bounded to 4000 characters and placed outside the disclosure button; `onCopyStep` / `onCopyStepError` report success and failure. `statusDot: false` hides the status dot on a tool-call-like row.
- `formatDoneLabel` now receives `ProcessDoneInfo` — `{ durationSeconds, stepCount, kindCounts, errorCount }` — counting only top-level steps, so a host can build its own summary. `headerIcon` fills the header spinner's slot once `status` is `done`; the `motet-ui/ai` entry exports `ProcessStepSegment` and `ProcessDoneInfo`.
- `ChatMessage` forwards `processIcon` as `headerIcon`, `onCopyStep` / `onCopyStepError` to each process part's timeline, and widens `processLabels.formatDone` to `ProcessDoneInfo`.
- Existing steps and messages without the new props keep their appearance and behaviour.
