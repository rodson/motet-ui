---
'motet-ui': patch
---

Fix presentation behavior without adding or changing public props, components or exports.

- `ChatMessage`: keep an in-progress edit draft when `parts` are recomputed, match the draft to a message with several text parts, hide the editor while `streaming`, and do not revive a stale draft when `error` clears.
- `ToolApproval`: bound the work used to render `args`, including hostile objects and Proxies (`ownKeys` traps, throwing getters), cap entries, depth, value length and the shared character budget, and keep the output plain text. The decision controls now sit outside the `role="log"` live region.
- `Conversation`: let a host-supplied `data-slot` win, and keep the "Scroll to bottom" control in a stable `aria-live="off"` row so showing or hiding it is not announced as a new message. Sticky-scroll semantics are unchanged.
- Docs home demo: approval frames settle by step id, the done frame no longer leaves a `Waiting` step, and Replay clears the previous decision. Bilingual copy, previews, the recorded GIF and the agent-facing guides were updated to match.
