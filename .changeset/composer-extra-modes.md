---
'motet-ui': minor
---

`PromptComposer` renders declarative extra mode chips from `extraModes`.

- Add `ComposerModeChip = { id, label, active, disabled?, onToggle }` and `PromptComposerProps.extraModes?: ComposerModeChip[]`. Extra chips render after the built-in Think and Search chips with the same button and `--mt-*` styles, set `aria-pressed` from `active`, and call `onToggle(!active)` when clicked.
- Extra chips render with or without `modes` / `onModesChange`. A `disabled` chip gets the native `disabled` attribute and reports nothing; `disabledModes` still governs only the built-in chips, `ComposerModes` keeps its `{ think, web }` shape and `canSubmit` semantics are unchanged.
- The ids `think` and `web` are reserved: an extra chip with either id is not rendered and logs a `console.warn`.
