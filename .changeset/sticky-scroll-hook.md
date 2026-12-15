---
'motet-ui': minor
---

Add `useStickyScroll`, a hook that keeps a streamed chat thread pinned to the bottom.

- Attach the returned `ref` to the scrollable container and call `follow()` when messages change. Only that container scrolls, never the page.
- It follows while the reader is within `threshold` (48px by default) of the bottom. Following pauses once they are further away and resumes when they scroll back within it. A scroll up of less than `threshold` still counts as following; pass `{ threshold }` to change the distance.
- `follow(true)` forces the container to the bottom, for the start of a new turn.
