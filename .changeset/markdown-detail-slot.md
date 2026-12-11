---
"motet-ui": minor
---

Add a `renderDetail` slot to `ProcessTimeline` (and `renderStepDetail` on `ChatMessage`) so a host can render a step's body with its own Markdown renderer. Returning nothing keeps the plain-text body.
