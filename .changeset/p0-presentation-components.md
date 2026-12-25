---
'motet-ui': minor
---

Add the four P0 presentation capabilities for agent turns: message actions, a message error state, a conversation container and tool approval. Two new AI components, `Conversation` and `ToolApproval`, are exported from `motet-ui/ai` (and the root entry), bringing the library to 35 components.

- `ChatMessage` gains `onRegenerate` (assistant), `onEdit` (user, with a local Save / Cancel editor), controlled `feedback` / `onFeedback` (assistant), `branch` / `MessageBranch` navigation, custom `actions`, `actionLabels`, `error` / `MessageError` with an optional Retry callback, and `errorLabels`. While `error` is set, that message's own action bar is hidden; the default labels and existing DOM stay unchanged when the new props are absent.
- `Conversation` is a scrollable `role="log"` container for a host-owned message list, built on `useStickyScroll`. It follows new content only while the reader is near the bottom (`stickThreshold`, `deps`) and shows an `aria-label="Scroll to bottom"` button when it is not stuck. `useStickyScroll` now also reports `isStuck`.
- `ToolApproval` draws one decision for a `waiting` tool step: title, description, bounded plain-text `args`, `status` (`pending` / `approved` / `denied`), optional `onApprove` / `onDeny` and `labels`. The host owns the answer, writes it back to its own state and can return the card from `renderStepDetail`; `args` is never parsed or turned into a resource.
- All four capabilities are presentation-only: props in, callbacks out. No runtime, network layer, adapter change or AI SDK dependency is added to the core entries.
