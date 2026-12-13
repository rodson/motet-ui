---
"motet-ui": minor
---

Let hosts shape the composer and the model picker without styling the library's internal DOM. `PromptComposer` gains `disabledModes` (chips stay visible but cannot be toggled), `visibleModes` (chips are not rendered at all) and `toolbar` (a host control beside the chips); its "↵ Send" / "Generating" hint is gone. `ModelSelector` gains `itemLayout="name-only"` for compact name-only rows, `disabled` options that stay visible but are skipped by the keyboard, a scrollable long list, and an "N available" count that excludes disabled options.
