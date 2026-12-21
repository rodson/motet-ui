---
'motet-ui': minor
---

`ProcessTimeline` supports nested steps and an `agent` kind, so a host can show what a subagent did underneath its row.

- `ProcessStep` gains `children?: ProcessStep[]`. Children render recursively as a nested ordered list beneath the row whenever the timeline is open, and stop after `MAX_STEP_DEPTH` (4) levels below the top-level steps, so deep or self-referencing `children` cannot overflow the stack. Row keys are `${step.id}-${index}` so duplicate ids stay stable.
- `ProcessStepKind` adds `agent`: a bare bot icon (`data-mt-tool-icon="agent"`) with `data-mt-step-kind="agent"`, reusing the tool-call status dot, `data-mt-tool-call` marker, badge, `meta` and `sections` logic. Colours come only from `--mt-*` tokens.
- `MAX_STEP_DEPTH` is exported from `motet-ui/ai`. `renderDetail` still wins over `sections`, which win over plain `detail`; children do not make a row expandable.
- Existing steps without `children` keep their appearance and behaviour.
