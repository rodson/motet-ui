---
'motet-ui': minor
---

Add `MotetProvider.labels` for overriding the short built-in copy and `aria-label`s of a subtree. Label priority is per-component override prop > provider labels > English default: existing label props such as `actionLabels`, `labels` and `aria-label` still win for their own component, and a plain `<div className="motet">` root keeps the English defaults.

- `MotetProvider` accepts an optional `labels` map of React nodes, with `MotetLabels` exported from `motet-ui/foundation` (and the root entry). No public labels provider or hook is added.
- Built-in copy and aria labels across chat, console and foundation components read the provider labels behind their own override props; unchanged output when no labels are supplied.
- Presentation-only: props in, callbacks out. No runtime, state manager, network layer, AI SDK dependency or adapter change is added to the core entries.
