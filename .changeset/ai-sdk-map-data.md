---
"motet-ui": minor
---

Add `mapData` to the `toMotetParts` options so hosts can render AI SDK `data-*` parts as `{ type: 'data' }` parts through their `renderData` slot. Without it, data parts stay ignored as before.
