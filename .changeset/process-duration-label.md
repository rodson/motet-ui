---
'motet-ui': minor
---

`ChatMessage` no longer renders a default avatar glyph; pass `avatar` to show one. `ProcessTimeline` now reports only the duration in its done label ("Worked for 47s") and shows "Done" when the duration is unknown, instead of counting steps. `formatDoneLabel` still works and the running spinner is unchanged.
