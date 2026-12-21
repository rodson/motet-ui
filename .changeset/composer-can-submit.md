---
'motet-ui': minor
---

`PromptComposer` gets a host-owned `canSubmit` gate.

- `canSubmit={false}` disables the Send button and makes Enter a no-op on top of the existing blank-text and streaming guards. Defaults to `true`, so existing hosts are unchanged.
- The text field, mode chips and model picker stay usable while submission is vetoed, so a host can express "no model selected yet" or "configuration missing" without freezing its own composer.
