---
'motet-ui': patch
---

Harden the console group's presentation without changing props or exports.

- Native tables in `DataTable`, `RequestLog` and `TraceTimeline` now expose `role="grid"`, so `aria-selected` reaches assistive tech; row selection stays keyboard-driven.
- Axis tick and direct-label rules follow the plot's container width (`@container (min-width: 28rem)`) instead of the viewport.
- `TraceTimeline` tooltips show the same status icon as their chips, with the status word still in `--mt-text-*`.
- The three console components share one `labelCopy` picker, shipped as the `label-copy` registry lib item; shadcn installs now include it automatically.
