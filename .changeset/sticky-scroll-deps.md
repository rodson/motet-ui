---
'motet-ui': minor
---

`useStickyScroll` can follow content changes on its own.

- Pass `deps` (an array of values like `messages`, `status` and `error`) and the hook calls `follow()` whenever one changes by identity. Hosts no longer need their own `useLayoutEffect` just to keep a streamed thread pinned.
- It is a plain `follow()`, not a forced one: a reader who scrolled up stays where they are. `follow(true)` remains for a new turn. Without `deps` the hook's behavior is unchanged.
