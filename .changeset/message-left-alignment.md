---
'motet-ui': patch
---

Align an assistant message's inner content on one left edge when no avatar is supplied.

- `ProcessTimeline`'s header keeps its 6px focus/hover padding but cancels it with a negative margin, so "Worked for 7.2s · 4 steps" starts at the same x as the answer text.
- `ChatMessage`'s action bar pulls the Copy icon back by the same amount; the sources trigger and answer text already share the column edge.
