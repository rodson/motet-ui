---
'motet-ui': patch
---

Keep a streamed turn's expanded step bodies in place when a new part kind is inserted before them: `ChatMessage` now keys parts by kind and occurrence instead of array index.

Call `renderStepDetail` for a `waiting` process step that has no `detail` or `sections`, and make the row expandable when the slot returns a node. A host-owned `ToolApproval` card in that slot now appears without adding a placeholder body or expanding the row first; steps without a body and no slot keep their previous DOM.
