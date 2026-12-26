---
'motet-ui': minor
---

Add three console visualization components to `motet-ui/console` (and the root entry), bringing the library to 42 components (20 foundation, 9 AI, 13 console).

- `RequestLog` draws host-owned `RequestLogEntry[]` as a native table with a status filter row above it, an icon-plus-text status chip and a bounded plain-text detail row; `RequestLogFilter`, `RequestLogLabels` and the entry/status types are exported.
- `TraceTimeline` draws a single neutral-fill span chart on one shared axis, with a per-mark hover/focus tooltip and a table-view twin that renders every span; `durationMs` is a minimum window (`total = Math.max(provided, derivedTotal)`). `TraceSpan`, `TraceSpanStatus`, `TraceTimelineView` and `TraceTimelineLabels` are exported.
- `Playground` is a shell for host-owned `controls` / `output` slots and Run / Reset callbacks, with a status chip and nine `PlaygroundLabels` keys; the host owns all state and work.
- All three are presentation-only on the existing `--mt-*` tokens: props in, callbacks out. No token, adapter or existing prop changes; no runtime, state manager, network layer, AI SDK dependency or chart library is added to the core entries.
