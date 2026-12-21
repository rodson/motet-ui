---
'motet-ui': minor
---

`ProcessTimeline` gains a declarative `skill` step kind for loading skills: a book icon and the same status dot, badge and colours as other tool rows.

- `ProcessStepKind` adds `skill`. Its icon is `BookOpen` (`data-mt-tool-icon="skill"`) in the shared bare icon style: the same `--mt-text-tertiary` colour as every other kind, and the danger colour for an `error` step. The badge chip keeps `--mt-bg-subtle` / `--mt-text-secondary`, and the row keeps `data-mt-tool-call` / `data-mt-tool-status`.
- Every row now carries `data-mt-step-kind`, a generic styling hook for any kind. No new tokens or CSS are added.

Hosts own the content: `motet-ui/ai-sdk`'s `rules.tool` can set `kind: 'skill'` on the steps it returns, alongside the existing `badge` / `meta` / `sections` fields. The adapter's default mapping is unchanged, and steps without the new kind keep their existing appearance.
