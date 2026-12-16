---
'motet-ui': patch
---

Cap the height of an expanded `ProcessTimeline` step body so long reasoning or tool output scrolls instead of stretching the whole turn.

- The detail region now uses `max-height: min(50vh, 320px)` with vertical scrolling. Short bodies look unchanged; custom bodies rendered through `renderDetail` get the same cap.
