---
'motet-ui': minor
---

Add `useStickyScroll`, a hook that keeps a streamed chat thread pinned to the bottom.

- Attach the returned `ref` to the scrollable container and call `follow()` when messages change. Only that container scrolls, never the page.
- It follows only while the reader is within `threshold` (default 48px) of the bottom, so scrolling up to read earlier messages is never fought; following resumes when they scroll back down.
- `follow(true)` forces the container to the bottom, for the start of a new turn.
