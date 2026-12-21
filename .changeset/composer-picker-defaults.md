---
'motet-ui': minor
---

Remove `modelSelectorProps`; the built-in composer picker and `ModelSelector` now derive their state from the options.

- `PromptComposer` no longer exposes `modelSelectorProps`. Its built-in picker is always `compact` with `itemLayout="name-only"`, matching the mode chips.
- `ModelSelector` disables its trigger when a non-empty `models` list has no enabled option, and closes an already-open menu when that happens. Hosts encode loading/unavailable state in `disabled` options rather than passing a separate flag.
- `ModelSelector` used on its own keeps `compact = false` and `itemLayout = 'detailed'` as its defaults.
