---
'motet-ui': patch
---

Honour `prefers-reduced-motion: reduce` for the built-in shimmer, streaming cursor, voice bar and fade-in animations: they now render their static state with `animation: none`. The guard ships in both install routes (npm's `components.motet-base` layer and the registry `motet-theme` css), and the DOM, class names and default styles are unchanged.
