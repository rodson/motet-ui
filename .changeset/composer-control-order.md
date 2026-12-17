---
'motet-ui': minor
---

`PromptComposer` orders its bottom row content-first, using spacing alone.

- The controls now render as attachment, model picker, mode chips, then `toolbar`. Groups are separated by a wider gap while chips inside their group keep the tighter gap. There are no dividers and no extra labels, so the attach button stays icon-only and the row gains no new visual elements.
- Tests cover the icon-only attach button, the absence of dividers, the gap hierarchy and the group order. en/zh docs are updated.
