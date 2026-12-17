---
'motet-ui': patch
---

Fix `FilePreviewPane` tab close buttons showing on the active tab after selection.

- Selecting a tab or moving with the arrow keys focuses it, and `group-focus-within:opacity-100` kept the × visible without any hover. Drop that variant: the button now appears on tab hover (`group-hover`) or its own keyboard focus (`focus-visible`).
- Add `pointer-coarse:opacity-100!` so touch screens, which cannot hover, keep a visible close button after removing focus-within. The important modifier is needed because a host's `.opacity-0` utility outranks library environment variants in `components.motet`.

Includes a unit test and en/zh docs and prop-table updates.
