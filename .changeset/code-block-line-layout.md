---
"motet-ui": patch
---

Give `CodeBlock`'s default line rows an explicit table container instead of relying on browser-generated anonymous table boxes, and drop the trailing newline inside each code cell. This keeps long code blocks from repainting incorrectly while code streams in; the `highlight` slot keeps its inline layout.
