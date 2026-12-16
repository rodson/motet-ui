---
'motet-ui': minor
---

`PromptComposer` can render its mode chips and model picker from props.

- `disabledModes` is back on `PromptComposer` (0.5.0's `PromptComposer` had it too); it disables one of the `think` / `web` chips (native `disabled`, no toggle reported) without clearing a mode that is already on. `models` and `onModelChange` render a `ModelSelector` beside the chips, controlled when `model` is passed. The built-in picker is compact and shows names only; when no option can be chosen it disables itself and closes an open menu, so no choice can fire `onChange`.
- `models={[]}` shows a disabled `noModelsLabel` button (default "No models configured", localizable) instead of an empty menu. A host encodes its loading state by passing disabled options, so no loading prop is needed.
- `toolbar` is still an optional slot for a control the props do not cover. The component makes no requests and knows nothing about API keys: the host owns the model list, which options are disabled, and what a selected id means.
