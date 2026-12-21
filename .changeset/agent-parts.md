---
'motet-ui': minor
---

`ChatMessage` gains `plan` and `artifact` parts, so an agent-style turn can declare its to-do states and workspace files as data.

- `ChatMessagePart` adds `{ type: 'plan', steps: PlanStep[] }` and `{ type: 'artifact', artifacts: ArtifactFile[] }`. `PlanStep` is `{ id, label, status }` with `status` of `pending`, `in_progress` or `completed`; `ArtifactFile` is `{ id, name, mediaType, size?, diff?: { before, after } }`. Both types are exported from `motet-ui/ai`.
- `PlanList` and `ArtifactCard` are internal components, not new public exports. The plan list renders visible status text and `--mt-*` coloured icons; the artifact card renders the file name, a short byte size, and a bounded plain-text unified diff in a `<pre>` (no editor dependency, no HTML injection).
- New `ChatMessageProps`: `onOpenArtifact` and `onDownloadArtifact`. When given, they render `Open <name>` / `Download <name>` buttons that report the artifact. The library never loads a URL, renders a link or `download` attribute, or implements a download; the host owns fetching, previewing and downloading.
- `motet-ui/ai-sdk`'s `ToolPartMapping` adds `parts?: ChatMessagePart[]`, so `rules.tool` can declare these parts from a tool's output. The adapter draws only the `plan` and `artifact` branches: every `plan` part is a FULL snapshot of the visible plan (the last one wins, so removed or replaced steps do not linger), while artifacts merge latest-wins-by-id into one part. They are placed after `file` parts and before `process`; empty arrays draw nothing. The `text` / `process` / `sources` / `file` branches in `parts` are not drawn, so existing assembly, http(s) validation and dedup are unchanged.
- en/zh props tables, component pages, the `ai-sdk` guides, a `PlanArtifactDemo` preview and tests for states, diffs, callbacks, URL/HTML safety, mapper merging and axe are included.
