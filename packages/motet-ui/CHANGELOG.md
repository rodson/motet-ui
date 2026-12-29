# motet-ui

## 0.11.1

### Patch Changes

- [`1cad9de`](https://github.com/rodson/motet-ui/commit/1cad9deb8b04a4bd49356c8db9b078758968d19b) Thanks [@rodson](https://github.com/rodson)! - fix(foundation): keep Badge labels on a single line so a narrow wrapping table cell cannot split a status word

- [`dca7f3b`](https://github.com/rodson/motet-ui/commit/dca7f3b1b587e4ae0ebcda9071dbadc3323f340a) Thanks [@rodson](https://github.com/rodson)! - feat(foundation): add `size="sm"` to Tabs for compact, dense tab rows

- [`c94539b`](https://github.com/rodson/motet-ui/commit/c94539b6e0f7e0bc6436c286b258dc671d080e90) Thanks [@rodson](https://github.com/rodson)! - feat(console): add DataTable `layout="wrap"` so narrow containers can wrap cells instead of scrolling horizontally

- [`0b3574f`](https://github.com/rodson/motet-ui/commit/0b3574f03489c3efa7bcbaff82c99c466c6f8d7b) Thanks [@rodson](https://github.com/rodson)! - feat(ai): add `menuFooter` to ModelSelector and `modelMenuFooter` to PromptComposer so hosts can place settings below the model list without crowding the composer row

- [`d62118d`](https://github.com/rodson/motet-ui/commit/d62118de2430976fa2095a7b35cb2a29ba8d1c51) Thanks [@rodson](https://github.com/rodson)! - feat(foundation): add `disabled`, `marks` and per-stop markers to Slider, and export `SliderMark` so hosts can render fixed, labelled steps with a disabled state

## 0.11.0

### Minor Changes

- [#31](https://github.com/rodson/motet-ui/pull/31) [`af1a439`](https://github.com/rodson/motet-ui/commit/af1a439fa35d0593effe19185904ae9c4748ee5f) Thanks [@rodson](https://github.com/rodson)! - Extend `MotetLabels` with ten optional keys for visible words and templated accessible names: `previewAttachment`, `removeAttachment`, `selectAllRowsOnPage`, `selectRow`, `rowSelected`, `rowsSelected`, `sourceOne`, `sourcesMany`, `waiting` and `resetFilters`. Components compose plural and interpolated strings from short words or prefixes, so a host translation needs no formatter API and `MotetLabels` stays a map of React nodes. English defaults, DOM, per-component override priority and the non-string `labelText` fallback are unchanged.

### Patch Changes

- [#31](https://github.com/rodson/motet-ui/pull/31) [`af1a439`](https://github.com/rodson/motet-ui/commit/af1a439fa35d0593effe19185904ae9c4748ee5f) Thanks [@rodson](https://github.com/rodson)! - Add `motion-reduce:animate-none` to the six `animate-spin` / `animate-ping` class strings (Badge, Button, BrandGlyph, PlanList, ProcessTimeline). Tailwind compiles the guard into the `components.motet` layer for the npm route and into the host's utilities for registry copies, complementing the built-in keyframes guard from 0.10.1.

## 0.10.1

### Patch Changes

- [#29](https://github.com/rodson/motet-ui/pull/29) [`82413fd`](https://github.com/rodson/motet-ui/commit/82413fdb8833c58bfbceed84fc40977ef033ef39) Thanks [@rodson](https://github.com/rodson)! - Honour `prefers-reduced-motion: reduce` for the built-in shimmer, streaming cursor, voice bar and fade-in animations: they now render their static state with `animation: none`. The guard ships in both install routes (npm's `components.motet-base` layer and the registry `motet-theme` css), and the DOM, class names and default styles are unchanged.

## 0.10.0

### Minor Changes

- [#27](https://github.com/rodson/motet-ui/pull/27) [`b2936a3`](https://github.com/rodson/motet-ui/commit/b2936a3564e94f9502cb70ac4dc6bddcfa16beb0) Thanks [@rodson](https://github.com/rodson)! - Give the console tables host-owned state without changing their defaults.
  
  - `RequestLog` accepts `renderDetail(entry, clippedText)`: the host draws the selected row's detail body and receives the same bounded plain text the built-in `<pre>` shows. Returning nothing keeps the existing `<pre>`, and the 50-row / 2000-character bounds are unchanged.
  - `DataTable` accepts `query`, `defaultQuery`, `onQueryChange`, `sortKey`, `defaultSortKey` and `onSortChange`. Search text and the sorted column can now be controlled (URL, persistence, external reset); `onSortChange` reports each transition including direction toggles. Uncontrolled behavior and the default DOM are unchanged.

## 0.9.0

### Minor Changes

- [#26](https://github.com/rodson/motet-ui/pull/26) [`42c3306`](https://github.com/rodson/motet-ui/commit/42c33062d7dbb2df25971c6f852906bcb014c508) Thanks [@rodson](https://github.com/rodson)! - Add `preserveOrder` to `ToMotetPartsOptions` in `motet-ui/ai-sdk`. When true, `toMotetParts` places each assembled block at its position in `message.parts` instead of the fixed `file → plan → artifact → interjection → process → text → sources` order; text parts keep their own positions. The single `process` and `sources` parts still aggregate the whole turn, and `rules.answer`, note suppression, `rules.duration`, http(s) validation and deduplication are unchanged. The default `false` keeps the existing order and output byte for byte.

- [#24](https://github.com/rodson/motet-ui/pull/24) [`de330eb`](https://github.com/rodson/motet-ui/commit/de330ebcc9a67a11a3088590847d56acf0b37238) Thanks [@rodson](https://github.com/rodson)! - Let `MotetProvider.labels` override aria-labels that were previously hardcoded. `MotetLabels` gains `message`, `attachFiles`, `stopGenerating`, `sendMessage`, `messageActions`, `closePreview`, `hideApiKey` and `revealApiKey`; the composer's input and action buttons, the message action group, the attachment preview close button and the API key reveal/hide button read them behind their own override props. Leaving a key out keeps its English default, and a non-string ReactNode keeps the English accessible name through the existing `labelText` fallback.

### Patch Changes

- [#26](https://github.com/rodson/motet-ui/pull/26) [`3db7b63`](https://github.com/rodson/motet-ui/commit/3db7b6306484d9272d97e4b892050849c6dc73f0) Thanks [@rodson](https://github.com/rodson)! - Guard the console tables against host-supplied page sizes and counts: `DataTable` falls back to a page size of 10 when `pageSize` is zero, negative, fractional-invalid or non-finite, and `Pagination` renders no numbered buttons for a non-finite `pageCount` instead of throwing a `RangeError`. Typing a search query now reports the reset to page 1 once, not on every keystroke.

- [#24](https://github.com/rodson/motet-ui/pull/24) [`de330eb`](https://github.com/rodson/motet-ui/commit/de330ebcc9a67a11a3088590847d56acf0b37238) Thanks [@rodson](https://github.com/rodson)! - Keep a streamed turn's expanded step bodies in place when a new part kind is inserted before them: `ChatMessage` now keys parts by kind and occurrence instead of array index.
  
  Call `renderStepDetail` for a `waiting` process step that has no `detail` or `sections`, and make the row expandable when the slot returns a node. A host-owned `ToolApproval` card in that slot now appears without adding a placeholder body or expanding the row first; steps without a body and no slot keep their previous DOM.

## 0.8.1

### Patch Changes

- [`df179c3`](https://github.com/rodson/motet-ui/commit/df179c375b55fe996602c543b3d4ddd6e2980ec9) Thanks [@rodson](https://github.com/rodson)! - Harden the console group's presentation without changing props or exports.
  
  - Native tables in `DataTable`, `RequestLog` and `TraceTimeline` now expose `role="grid"`, so `aria-selected` reaches assistive tech; row selection stays keyboard-driven.
  - Axis tick and direct-label rules follow the plot's container width (`@container (min-width: 28rem)`) instead of the viewport.
  - `TraceTimeline` tooltips show the same status icon as their chips, with the status word still in `--mt-text-*`.
  - The three console components share one `labelCopy` picker, shipped as the `label-copy` registry lib item; shadcn installs now include it automatically.

## 0.8.0

### Minor Changes

- [`835a882`](https://github.com/rodson/motet-ui/commit/835a8826553043f8c33348e9557e2f947949d95b) Thanks [@rodson](https://github.com/rodson)! - Add the four P0 presentation capabilities for agent turns: message actions, a message error state, a conversation container and tool approval. Two new AI components, `Conversation` and `ToolApproval`, are exported from `motet-ui/ai` (and the root entry).
  
  - `ChatMessage` gains `onRegenerate` (assistant), `onEdit` (user, with a local Save / Cancel editor), controlled `feedback` / `onFeedback` (assistant), `branch` / `MessageBranch` navigation, custom `actions`, `actionLabels`, `error` / `MessageError` with an optional Retry callback, and `errorLabels`. While `error` is set, that message's own action bar is hidden; the default labels and existing DOM stay unchanged when the new props are absent.
  - `Conversation` is a scrollable `role="log"` container for a host-owned message list, built on `useStickyScroll`. It follows new content only while the reader is near the bottom (`stickThreshold`, `deps`) and shows an `aria-label="Scroll to bottom"` button when it is not stuck. `useStickyScroll` now also reports `isStuck`.
  - `ToolApproval` draws one decision for a `waiting` tool step: title, description, bounded plain-text `args`, `status` (`pending` / `approved` / `denied`), optional `onApprove` / `onDeny` and `labels`. The host owns the answer, writes it back to its own state and can return the card from `renderStepDetail`; `args` is never parsed or turned into a resource.
  - All four capabilities are presentation-only: props in, callbacks out. No runtime, network layer, adapter change or AI SDK dependency is added to the core entries.

- [`33c94bd`](https://github.com/rodson/motet-ui/commit/33c94bd6505f56d3b23dd6fafb8c3ebe4300f2b1) Thanks [@rodson](https://github.com/rodson)! - Add four foundation primitives to `motet-ui/foundation` (and the root entry): `Checkbox`, `DropdownMenu`, `Skeleton` and `Avatar`, bringing the library to 39.
  
  - `Checkbox` is a `<button role="checkbox">` for checked or mixed choices with an optional label and description; the host owns the state.
  - `DropdownMenu` renders a portalled `role="menu"` of host-supplied actions and owns opening, positioning, focus and keyboard behaviour.
  - `Skeleton` is a decorative loading placeholder for text rows, rectangles and circles, with no timers or network code.
  - `Avatar` shows initials derived from `name` or a host-supplied `icon` in a monochrome circle; it has no URL prop and never renders an `<img>`.
  - All four are presentation-only on the existing `--mt-*` tokens: no runtime, state manager, network layer, AI SDK dependency or adapter change is added to the core entries.

- [`ed04cf4`](https://github.com/rodson/motet-ui/commit/ed04cf441331383d592a4baaf2b2dffcf6cb0fd6) Thanks [@rodson](https://github.com/rodson)! - Add three console visualization components to `motet-ui/console` (and the root entry), bringing the library to 42 components (20 foundation, 9 AI, 13 console).
  
  - `RequestLog` draws host-owned `RequestLogEntry[]` as a native table with a status filter row above it, an icon-plus-text status chip and a bounded plain-text detail row; `RequestLogFilter`, `RequestLogLabels` and the entry/status types are exported.
  - `TraceTimeline` draws a single neutral-fill span chart on one shared axis, with a per-mark hover/focus tooltip and a table-view twin that renders every span; `durationMs` is a minimum window (`total = Math.max(provided, derivedTotal)`). `TraceSpan`, `TraceSpanStatus`, `TraceTimelineView` and `TraceTimelineLabels` are exported.
  - `Playground` is a shell for host-owned `controls` / `output` slots and Run / Reset callbacks, with a status chip and nine `PlaygroundLabels` keys; the host owns all state and work.
  - All three are presentation-only on the existing `--mt-*` tokens: props in, callbacks out. No token, adapter or existing prop changes; no runtime, state manager, network layer, AI SDK dependency or chart library is added to the core entries.

- [`a3ee9fd`](https://github.com/rodson/motet-ui/commit/a3ee9fd395f199021eb0c98a18e7e2de81c484f3) Thanks [@rodson](https://github.com/rodson)! - Add `MotetProvider.labels` for overriding the short built-in copy and `aria-label`s of a subtree. Label priority is per-component override prop > provider labels > English default: existing label props such as `actionLabels`, `labels` and `aria-label` still win for their own component, and a plain `<div className="motet">` root keeps the English defaults.
  
  - `MotetProvider` accepts an optional `labels` map of React nodes, with `MotetLabels` exported from `motet-ui/foundation` (and the root entry). No public labels provider or hook is added.
  - Built-in copy and aria labels across chat, console and foundation components read the provider labels behind their own override props; unchanged output when no labels are supplied.
  - Presentation-only: props in, callbacks out. No runtime, state manager, network layer, AI SDK dependency or adapter change is added to the core entries.

### Patch Changes

- [`cb2b0c1`](https://github.com/rodson/motet-ui/commit/cb2b0c1e72501ee4552363eb86cdbfd4d30740ec) Thanks [@rodson](https://github.com/rodson)! - Fix presentation behavior without adding or changing public props, components or exports.
  
  - `ChatMessage`: keep an in-progress edit draft when `parts` are recomputed, match the draft to a message with several text parts, hide the editor while `streaming`, and do not revive a stale draft when `error` clears.
  - `ToolApproval`: bound the work used to render `args`, including hostile objects and Proxies (`ownKeys` traps, throwing getters), cap entries, depth, value length and the shared character budget, and keep the output plain text.
  - `Conversation`: let a host-supplied `data-slot` win, and keep the "Scroll to bottom" control in a stable `aria-live="off"` row so showing or hiding it is not announced as a new message. Sticky-scroll semantics are unchanged.
  - Docs home demo: approval frames settle by step id, the done frame no longer leaves a `Waiting` step, and Replay clears the previous decision. Bilingual copy, previews, the recorded GIF and the agent-facing guides were updated to match.

## 0.7.0

### Minor Changes

- [#17](https://github.com/rodson/motet-ui/pull/17) [`118b047`](https://github.com/rodson/motet-ui/commit/118b047c2975303a7117e9cd52b0bc9ea3c94e2a) Thanks [@rodson](https://github.com/rodson)! - `ProcessTimeline` supports nested steps and an `agent` kind, so a host can show what a subagent did underneath its row.
  
  - `ProcessStep` gains `children?: ProcessStep[]`. Children render recursively as a nested ordered list beneath the row whenever the timeline is open, and stop after `MAX_STEP_DEPTH` (4) levels below the top-level steps, so deep or self-referencing `children` cannot overflow the stack. Row keys are `${step.id}-${index}` so duplicate ids stay stable.
  - `ProcessStepKind` adds `agent`: a bare bot icon (`data-mt-tool-icon="agent"`) with `data-mt-step-kind="agent"`, reusing the tool-call status dot, `data-mt-tool-call` marker, badge, `meta` and `sections` logic. Colours come only from `--mt-*` tokens.
  - `MAX_STEP_DEPTH` is exported from `motet-ui/ai`. `renderDetail` still wins over `sections`, which win over plain `detail`; children do not make a row expandable.
  - Existing steps without `children` keep their appearance and behaviour.

- [#17](https://github.com/rodson/motet-ui/pull/17) [`ee85592`](https://github.com/rodson/motet-ui/commit/ee855925347e29339a5b6f8e6b6d863d2f813e5a) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` renders declarative extra mode chips from `extraModes`.
  
  - Add `ComposerModeChip = { id, label, active, disabled?, onToggle }` and `PromptComposerProps.extraModes?: ComposerModeChip[]`. Extra chips render after the built-in Think and Search chips with the same button and `--mt-*` styles, set `aria-pressed` from `active`, and call `onToggle(!active)` when clicked.
  - Extra chips render with or without `modes` / `onModesChange`. A `disabled` chip gets the native `disabled` attribute and reports nothing; `disabledModes` still governs only the built-in chips, `ComposerModes` keeps its `{ think, web }` shape and `canSubmit` semantics are unchanged.
  - The ids `think` and `web` are reserved: an extra chip with either id is not rendered and logs a `console.warn`.

- [#17](https://github.com/rodson/motet-ui/pull/17) [`67ab16f`](https://github.com/rodson/motet-ui/commit/67ab16f99e286fa65ddc1c71c3fe232393076234) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` renders in-run user messages as `interjection` parts, and the AI SDK adapter maps `steering-message` parts to them.
  
  - `ChatMessagePart` adds `{ type: 'interjection', id, text, state: 'queued' | 'delivered' }`. In an assistant turn it renders as a right-aligned user-style bubble with plain text (line breaks kept; never Markdown or HTML) and `data-mt-interjection-state`. It stays visible while `streaming`, and the Copy action skips it, so an interjection-only turn has no action bar.
  - `MotetPartRules` adds `interjection(part)`, called for each `steering-message` part. Returning `undefined` skips it, and only the `interjection` branch of the returned part is drawn. Without a rule, the steering message's non-empty text parts become one `delivered` interjection; non-text content is dropped, a missing or malformed id becomes a stable `interjection-<partIndex>` id, and duplicate ids keep the first.
  - Interjections are emitted after `file`, `plan` and `artifact` and before `process`: `file` → `plan` → `artifact` → `interjection` → `process` → `text` → `sources`.

- [#17](https://github.com/rodson/motet-ui/pull/17) [`e6a8559`](https://github.com/rodson/motet-ui/commit/e6a85590156eb751aaa5d4fd6ea6eb831df0696e) Thanks [@rodson](https://github.com/rodson)! - `PlanStep` can name an assignee and process steps can wait on host approval.
  
  - `PlanStep` gains `assignee?: string`. When present, `PlanList` (the `plan` part of `ChatMessage`) shows it on the right of the row as bounded plain text: clipped after 64 characters with an ellipsis, marked `data-mt-plan-assignee`, and never parsed as HTML.
  - `ProcessStepStatus` adds `waiting`. A waiting row keeps its neutral icon, shows a neutral status dot (`data-mt-tool-status="waiting"`, coloured with `--mt-text-tertiary` instead of success or danger) on tool-like rows, and renders the readable text "Waiting". The library draws no approve/deny controls; approval UI stays with the host.
  - Existing plan steps and process steps without these values keep their appearance and behaviour.

- [#17](https://github.com/rodson/motet-ui/pull/17) [`5aad16c`](https://github.com/rodson/motet-ui/commit/5aad16c26825bcce70ecdee4165da8156e1448e0) Thanks [@rodson](https://github.com/rodson)! - `ProcessTimeline` gains semantic rows, a declaratively described done summary and a host-supplied header icon, with `ChatMessage` forwarding the new props to its `process` part.
  
  - `ProcessStepKind` adds `read` and `edit` (eye and file-pen), and `command` now draws a terminal icon; every kind icon carries `data-mt-step-icon` with its kind. Colours come only from `--mt-*` tokens, so both themes follow.
  - `ProcessStep.segments` replaces `label` with toned inline fragments (`ProcessStepSegment`: `muted`, `strong`, `success`, `danger`), capped at 8 fragments and 120 characters each. A row keeps its badge, meta, sections, nested children and existing icon/status logic.
  - `ProcessStep.copy` adds a declarative row-end clipboard button, bounded to 4000 characters and placed outside the disclosure button; `onCopyStep` / `onCopyStepError` report success and failure. `statusDot: false` hides the status dot on a tool-call-like row.
  - `formatDoneLabel` now receives `ProcessDoneInfo` — `{ durationSeconds, stepCount, kindCounts, errorCount }` — counting only top-level steps, so a host can build its own summary. `headerIcon` fills the header spinner's slot once `status` is `done`; the `motet-ui/ai` entry exports `ProcessStepSegment` and `ProcessDoneInfo`.
  - `ChatMessage` forwards `processIcon` as `headerIcon`, `onCopyStep` / `onCopyStepError` to each process part's timeline, and widens `processLabels.formatDone` to `ProcessDoneInfo`.
  - Existing steps and messages without the new props keep their appearance and behaviour.

## 0.6.0

### Minor Changes

- [#15](https://github.com/rodson/motet-ui/pull/15) [`70dfe3f`](https://github.com/rodson/motet-ui/commit/70dfe3fb70bd84102e8e024e262302f2747580c2) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` gains `plan` and `artifact` parts, so an agent-style turn can declare its to-do states and workspace files as data.
  
  - `ChatMessagePart` adds `{ type: 'plan', steps: PlanStep[] }` and `{ type: 'artifact', artifacts: ArtifactFile[] }`. `PlanStep` is `{ id, label, status }` with `status` of `pending`, `in_progress` or `completed`; `ArtifactFile` is `{ id, name, mediaType, size?, diff?: { before, after } }`. Both types are exported from `motet-ui/ai`.
  - `PlanList` and `ArtifactCard` are internal components, not new public exports. The plan list renders visible status text and `--mt-*` coloured icons; the artifact card renders the file name, a short byte size, and a bounded plain-text unified diff in a `<pre>` (no editor dependency, no HTML injection).
  - New `ChatMessageProps`: `onOpenArtifact` and `onDownloadArtifact`. When given, they render `Open <name>` / `Download <name>` buttons that report the artifact. The library never loads a URL, renders a link or `download` attribute, or implements a download; the host owns fetching, previewing and downloading.
  - `motet-ui/ai-sdk`'s `ToolPartMapping` adds `parts?: ChatMessagePart[]`, so `rules.tool` can declare these parts from a tool's output. The adapter draws only the `plan` and `artifact` branches: every `plan` part is a FULL snapshot of the visible plan (the last one wins, so removed or replaced steps do not linger), while artifacts merge latest-wins-by-id into one part. They are placed after `file` parts and before `process`; empty arrays draw nothing. The `text` / `process` / `sources` / `file` branches in `parts` are not drawn, so existing assembly, http(s) validation and dedup are unchanged.
  - en/zh props tables, component pages, the `ai-sdk` guides, a `PlanArtifactDemo` preview and tests for states, diffs, callbacks, URL/HTML safety, mapper merging and axe are included.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - The AI surfaces are trimmed to the parts a host really needs. This is a breaking change relative to 0.5.0 in several places.
  
  - `CommandPalette`, `SourceCitations`, `InlineCitation`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave` are removed from the public API and from the shadcn registry.
  - `ChatMessagePart` is reduced to `'text' | 'process'`. Reasoning and tool steps belong in one `process` part rendered by `ProcessTimeline`, and sources are no longer a part type. `ChatMessage` loses `renderData`, `vote` / `onVoteChange`, `reasoningLabels`, `onRegenerate`, `onSpeak` and `speaking`; the process labels now use `processLabels`.
  - `PromptComposer` no longer accepts `visibleModes`; its two mode chips are `think` and `web` (`ComposerModes.deepSearch` is gone), and `attachments` / `onAddAttachment` / `onRemoveAttachment` / `onVoiceTrigger` / `ComposerAttachment` / `compact` are removed. The `toolbar` slot remains available for one more control of your own, alongside the new declarative props.
  - The optional `motet-ui/ai-sdk` adapter now exports only `toMotetParts`. `toToolCall`, `ToolKinds` / `ToolKindOptions` / `ToMotetPartsOptions` and the `mapData`, `toolKinds`, `thoughtFor` options are gone; the mapper returns text and process parts only.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `motet-ui/ai-sdk`'s `toMotetParts` accepts host-owned `rules`, so a host can express its content policy instead of writing a second mapper.
  
  - `rules.reasoning`, `rules.tool`, `rules.answer`, `rules.url` and `rules.duration` replace the adapter's default step labels, answer selection, URL normalization and metadata duration. `rules.tool` can also return citations from a tool's output; `rules.answer` picks one text index and turns earlier text into `note` steps.
  - The adapter still owns assembly: one `process` part, one http(s)-only deduplicated `sources` part, validation of URLs and favicons, and the `done` status that `ChatMessage`'s `streaming` flag overrides. Without `rules` the output is unchanged.
  - New exported types: `MotetPartRules`, `ToolPartMapping` and `ToMotetPartsOptions`.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`c719056`](https://github.com/rodson/motet-ui/commit/c71905664846b447acadda858e7858ef75f66512) Thanks [@rodson](https://github.com/rodson)! - Hosts can open document attachments from the shared chip.
  
  - `PromptComposer` gains `onOpenAttachment(id)` and `ChatMessage` gains `onOpenFile(part)`. With these props the chip's icon and name become an "Open" button, separate from the remove button; without them the chip looks and behaves as before.
  - `AttachmentChip` now carries `data-mt-attachment-chip` so hosts and tests can find its root without relying on parent elements. Image thumbnails are unchanged and still open the built-in lightbox.
  
  Tests cover the callbacks, button separation and both renderers; en/zh prop tables are updated.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`18ba69b`](https://github.com/rodson/motet-ui/commit/18ba69bab8fddab27dc9ef156fa5ba1889a4d0b3) Thanks [@rodson](https://github.com/rodson)! - Clicking an image attachment thumbnail opens a full-size preview.
  
  - `AttachmentThumbnail` (shared by `PromptComposer` and `ChatMessage`) now wraps the thumbnail in a "Preview" + file name button. It opens a portalled lightbox with the same local `data:image/*` URL, the file name and a "Close preview" button.
  - The preview is an `aria-modal` dialog with a focus trap and theme inheritance: Escape, a backdrop click or the close button dismiss it and focus returns to the thumbnail. Remote URLs are still never loaded; a thumbnail that failed to decode stays a non-interactive icon.
  
  Tests cover opening, Escape, the close button and the message integration; en/zh docs are updated.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`18ba69b`](https://github.com/rodson/motet-ui/commit/18ba69bab8fddab27dc9ef156fa5ba1889a4d0b3) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` attachment chips show only the file name, with a width cap.
  
  - Each chip is capped at 240px. Long names are truncated with `min-w-0` + `truncate`, and the full name is available in `title` (and stays in the DOM for screen readers).
  - The chips no longer render the formatted size or the media-type badge. `ComposerAttachment.size` and `mediaType` remain optional fields in the data type for hosts that use them, so this is not a breaking data change; the internal size formatter is gone.
  
  Tests cover the cap, the truncation classes, `title`, and the absence of size and media type; en/zh docs and prop tables are updated.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`18ba69b`](https://github.com/rodson/motet-ui/commit/18ba69bab8fddab27dc9ef156fa5ba1889a4d0b3) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` shows image attachments as thumbnails and gives document chips a coloured type icon.
  
  - `ComposerAttachment` gains an optional `url`. Only `data:image/*` URLs are ever put into an `<img src>`; anything else falls back to a text chip, so a host cannot trigger a remote load. Image attachments with such a URL render as 64px rounded thumbnails in a row above the rest, each with its own remove button.
  - The remaining attachments render as chips below, with an `aria-hidden` type icon carrying `data-mt-file-kind` (`pdf`, `sheet`, `doc`, `image`, `generic`) inferred from `mediaType` and the filename extension. New `--mt-file-*` tokens colour the icons in both themes; the chips keep their 240px cap, truncation and `title`, and still show no size or media-type text. A thumbnail whose data URL fails to load falls back to an image icon instead of rendering broken alt text. The chips are outlined transparent rows with a hover-only tint, so the attachment area has no filled grey pills.
  
  New `attachmentKind` helper with unit tests, composer tests for thumbnails, colours, URL safety and removal, plus en/zh docs, prop tables, theming token tables and design tokens.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`468c284`](https://github.com/rodson/motet-ui/commit/468c2847019f1624fce1ec8426589ec4bf5e84fb) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` renders attachments from props, and `ChatMessage` renders `file` parts.
  
  - `PromptComposer` gains `attachments`, `onAttach`, `onRemoveAttachment` and `accept`. When both `attachments` and `onAttach` are given it renders the paperclip button, the hidden `<input type="file" multiple>` and the attachment chip row; remove buttons appear only with `onRemoveAttachment`. The host owns the `ComposerAttachment[]` list and reads the files itself. With none of these props the composer looks as before.
  - `ChatMessagePart` gains `{ type: 'file', mediaType, filename?, url? }`. `ChatMessage` draws a file icon, the filename (or `mediaType` when absent) and a type badge for assistant and user messages alike, and never loads `url` — no `<img>` or `<a>` is rendered.
  - The optional `motet-ui/ai-sdk` adapter maps AI SDK `file` parts to `file` parts, placed before the `process`, `text` and `sources` parts.
  
  New exported type: `ComposerAttachment`.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` gets a host-owned `canSubmit` gate.
  
  - `canSubmit={false}` disables the Send button and makes Enter a no-op on top of the existing blank-text and streaming guards. Defaults to `true`, so existing hosts are unchanged.
  - The text field, mode chips and model picker stay usable while submission is vetoed, so a host can express "no model selected yet" or "configuration missing" without freezing its own composer.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`18ba69b`](https://github.com/rodson/motet-ui/commit/18ba69bab8fddab27dc9ef156fa5ba1889a4d0b3) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` orders its bottom row content-first, using spacing alone.
  
  - The controls now render as attachment, model picker, mode chips, then `toolbar`. Groups are separated by a wider gap while chips inside their group keep the tighter gap. There are no dividers and no extra labels, so the attach button stays icon-only and the row gains no new visual elements.
  - Tests cover the icon-only attach button, the absence of dividers, the gap hierarchy and the group order. en/zh docs are updated.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `PromptComposer` can render its mode chips and model picker from props.
  
  - `disabledModes` is back on `PromptComposer` (0.5.0's `PromptComposer` had it too); it disables one of the `think` / `web` chips (native `disabled`, no toggle reported) without clearing a mode that is already on. `models` and `onModelChange` render a `ModelSelector` beside the chips, controlled when `model` is passed. The built-in picker is compact and shows names only; when no option can be chosen it disables itself and closes an open menu, so no choice can fire `onChange`.
  - `models={[]}` shows a disabled `noModelsLabel` button (default "No models configured", localizable) instead of an empty menu. A host encodes its loading state by passing disabled options, so no loading prop is needed.
  - `toolbar` is still an optional slot for a control the props do not cover. The component makes no requests and knows nothing about API keys: the host owns the model list, which options are disabled, and what a selected id means.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - Remove `modelSelectorProps`; the built-in composer picker and `ModelSelector` now derive their state from the options.
  
  - `PromptComposer` no longer exposes `modelSelectorProps`. Its built-in picker is always `compact` with `itemLayout="name-only"`, matching the mode chips.
  - `ModelSelector` disables its trigger when a non-empty `models` list has no enabled option, and closes an already-open menu when that happens. Hosts encode loading/unavailable state in `disabled` options rather than passing a separate flag.
  - `ModelSelector` used on its own keeps `compact = false` and `itemLayout = 'detailed'` as its defaults.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `SlideOverDrawer` can anchor to either edge and render a headerless panel.
  
  - `side` anchors the panel and its backdrop to the left or right edge; the panel border follows the same side. Defaults to `right`, so existing drawers are unchanged.
  - `hideHeader` removes the built-in title row, close button and body padding, leaving the host's content to fill the panel. `title` is still required and becomes the dialog's `aria-label`, so focus trapping and Escape keep working; the host supplies its own close control or relies on Escape and the backdrop.
  - `backdropClassName` merges extra classes into the portalled backdrop, so a responsive drawer can hide its backdrop and panel together.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`18ba69b`](https://github.com/rodson/motet-ui/commit/18ba69bab8fddab27dc9ef156fa5ba1889a4d0b3) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` file parts now use the composer's attachment chips and image previews, grouped into an image row and a document row.
  
  - New internal `AttachmentChip` component, shared by `PromptComposer`'s document row and `ChatMessage`'s `file` part: outlined transparent row, coloured type icon (`data-mt-file-kind`), name capped at 240px with truncation and `title`, optional remove button, hover-only tint. The old `file` part's `mediaType` text badge is gone, so long MIME types no longer stretch a message row.
  - `attachmentKind` also recognises `text/csv` as a sheet even without a `.csv` extension, so a `file` part with no filename gets the green sheet icon.
  - `ChatMessage` uses the same `AttachmentChip` and `AttachmentThumbnail` internals as the composer. A `file` part with a local `data:image/*` `url` becomes a 64px thumbnail; a user message puts the image previews in one row and the document chips in the next, both right-aligned. Remote URLs are still never loaded and no `<a>` is rendered for a file part.
  
  Tests cover the shared chip and thumbnail, both renderers and the CSV kind; en/zh docs and prop tables are updated.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`c719056`](https://github.com/rodson/motet-ui/commit/c71905664846b447acadda858e7858ef75f66512) Thanks [@rodson](https://github.com/rodson)! - New `FilePreviewPane` component for tabbed attachment previews, in the library's component style.
  
  - Exported from `motet-ui/ai` (and the root). The host owns `tabs`, `activeId`, selection/close callbacks and placement; the pane owns the `tablist`/`tabpanel` semantics, roving-index keyboard behaviour (matching `Tabs`), `--mt-*` styling, focus rings and localizable labels.
  - Viewers: PDFs in an iframe, images contained, text decoded from the data URL, and a placeholder for unsupported types. Only local `data:` URLs may reach an `<iframe src>` or `<img src>`.
  - `lib/file-kind` gains `previewKind`, `isLocalDataUrl` and `decodeDataText`, shared with the pane. Tab close buttons are revealed on hover or focus rather than always visible; `onCloseAll` remains optional for hosts that want an in-pane dismiss button.
  
  Includes unit tests, en/zh docs pages, prop tables, a live preview, registry entry, manifest/coverage updates and docs tests.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`4a19a92`](https://github.com/rodson/motet-ui/commit/4a19a92353e4ce4a4189987c38ade598f317de5d) Thanks [@rodson](https://github.com/rodson)! - Add an injectable `renderPreview` viewer to `FilePreviewPane` and export `PreviewKind` from `motet-ui/ai`.
  
  - Called after the local `data:` URL check and before the built-in viewers, with `(file, kind)`; a returned node becomes the tabpanel body and `null` / `undefined` falls back to the built-in PDF, image and text viewers and the `unsupportedLabel` placeholder. Hosts can supply their own viewers for otherwise unsupported types without the library taking on parser dependencies.
  - Custom bodies own their loading states, caching and accessible semantics; remote URLs are still never handed to a viewer.
  
  Includes unit tests, en/zh docs pages, prop tables, an updated live preview, and the regenerated registry entry.

- [`2ac056a`](https://github.com/rodson/motet-ui/commit/2ac056af2630a396ea8b2fe79ecd83580d808557) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` now renders assistant text as Markdown by default.
  
  - Assistant text parts are parsed as Markdown with GFM (tables, task lists, strikethrough, autolinks) by a built-in renderer: `react-markdown` and `remark-gfm` ship as dependencies of `motet-ui`, so nothing has to be installed or wired up. Fenced code is handed to `CodeBlock`, raw HTML is not parsed, and links open in the same tab.
  - Single newlines are kept by CSS, so a model that writes one line per thought does not lose its line breaks.
  - User messages stay plain text with their line breaks; nothing in a user turn is formatted.
  - `renderText` still takes over both roles. Hosts that already pass it see no change; to get the old plain text back, return it yourself, for example `renderText={(part) => <span className="whitespace-pre-line">{part.text}</span>}`.
  - Images are not rendered (`![alt](url)` draws nothing, alt text included), so a reply cannot make the browser fetch a URL it names. Pass `renderText` if you want images. This keeps the library free of the network requests a remote image would cause.
  - Copy still copies the original Markdown source. While a reply streams, the cursor sits inline after a final paragraph or heading and on the line below a list, table or code block.
  - The CommonJS entry (`require('motet-ui')`, `require('motet-ui/ai')`) now needs Node 22.12 or newer: `react-markdown` and `remark-gfm` are ESM-only, and older Node cannot `require()` them. ESM builds are unaffected.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`711984f`](https://github.com/rodson/motet-ui/commit/711984f27bd650dabae19055f2930143d5899d9d) Thanks [@rodson](https://github.com/rodson)! - Give presentations their own attachment icon family instead of reusing the blue document colour.
  
  - `AttachmentKind` gains `presentation`: `.ppt` / `.pptx` and `presentation` media types now map to it, with `doc` keeping Word/text files. `previewKind` is unchanged.
  - New `--mt-file-presentation` token in both themes (orange on Obsidian, deeper orange on Paper); `AttachmentChip` uses lucide's `Presentation` icon and `data-mt-file-kind="presentation"`.
  
  Includes unit tests and en/zh theming and composer docs.

- [`b2d17c1`](https://github.com/rodson/motet-ui/commit/b2d17c181eab86ee643a1a39f839bd29794a8d0e) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` no longer renders a default avatar glyph; pass `avatar` to show one. `ProcessTimeline` now reports only the duration in its done label ("Worked for 47s") and shows "Done" when the duration is unknown, instead of counting steps. `formatDoneLabel` still works and the running spinner is unchanged.

- [`48fdbb8`](https://github.com/rodson/motet-ui/commit/48fdbb893a5012defc979ae22c6a7e41c88b421f) Thanks [@rodson](https://github.com/rodson)! - Add `disabled` to `SelectOption` so a host can show an unavailable choice without letting the reader pick it.
  
  - A disabled option stays in the listbox with `aria-disabled`, is dimmed, and is skipped by Arrow keys, Home/End and hover; clicks and Enter/Space cannot choose it.
  - When the menu opens the highlight starts on the selected option if it is enabled, otherwise the first enabled option. With every option disabled there is no `aria-activedescendant` and nothing can be chosen.
  - Useful for host-owned model pickers where some models have no API key configured.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`4689a77`](https://github.com/rodson/motet-ui/commit/4689a77cfe9fb2cdcca6498425cc2eb53bc34b19) Thanks [@rodson](https://github.com/rodson)! - `ProcessTimeline` gains a declarative `skill` step kind for loading skills: a book icon and the same status dot, badge and colours as other tool rows.
  
  - `ProcessStepKind` adds `skill`. Its icon is `BookOpen` (`data-mt-tool-icon="skill"`) in the shared bare icon style: the same `--mt-text-tertiary` colour as every other kind, and the danger colour for an `error` step. The badge chip keeps `--mt-bg-subtle` / `--mt-text-secondary`, and the row keeps `data-mt-tool-call` / `data-mt-tool-status`.
  - Every row now carries `data-mt-step-kind`, a generic styling hook for any kind. No new tokens or CSS are added.
  
  Hosts own the content: `motet-ui/ai-sdk`'s `rules.tool` can set `kind: 'skill'` on the steps it returns, alongside the existing `badge` / `meta` / `sections` fields. The adapter's default mapping is unchanged, and steps without the new kind keep their existing appearance.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` renders an interactive citation popover from a `sources` part.
  
  - `ChatMessagePart` gains `{ type: 'sources'; sources: CitationSource[] }`, with `CitationSource = { id, title, url, favicon?, domain? }` exported from `motet-ui/ai`. An assistant message with sources shows an "N sources" trigger with a stacked favicon preview and a portalled, scrollable panel of titled links and domains. Escape closes it and returns focus to the trigger; an outside click or focus leaving the popover closes it without stealing focus; `streaming` holds it back. Opening it focuses the first source link.
  - Only http(s) `url`s become links (`target="_blank"` + `rel="noreferrer noopener"`). A `favicon` is browser-loaded only when it is an http(s) URL, with `referrerPolicy="no-referrer"`; otherwise a domain-initial badge stands in. The library itself initiates no requests.
  - The optional `motet-ui/ai-sdk` adapter now collects `source-url` parts into one deduplicated `sources` part, so hosts using the adapter get the citation UI without extra code.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - `useStickyScroll` can follow content changes on its own.
  
  - Pass `deps` (an array of values like `messages`, `status` and `error`) and the hook calls `follow()` whenever one changes by identity. Hosts no longer need their own `useLayoutEffect` just to keep a streamed thread pinned.
  - It is a plain `follow()`, not a forced one: a reader who scrolled up stays where they are. `follow(true)` remains for a new turn. Without `deps` the hook's behavior is unchanged.

- [`cc1be9c`](https://github.com/rodson/motet-ui/commit/cc1be9c7d41246edf432d77ce67bccd495dd8870) Thanks [@rodson](https://github.com/rodson)! - Add `useStickyScroll`, a hook that keeps a streamed chat thread pinned to the bottom.
  
  - Attach the returned `ref` to the scrollable container and call `follow()` when messages change. Only that container scrolls, never the page.
  - It follows while the reader is within `threshold` (48px by default) of the bottom. Following pauses once they are further away and resumes when they scroll back within it. A scroll up of less than `threshold` still counts as following; pass `{ threshold }` to change the distance.
  - `follow(true)` forces the container to the bottom, for the start of a new turn.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`4689a77`](https://github.com/rodson/motet-ui/commit/4689a77cfe9fb2cdcca6498425cc2eb53bc34b19) Thanks [@rodson](https://github.com/rodson)! - `ProcessTimeline` gains a dedicated tool-call row: a bare wrench icon, a status dot and an optional label.
  
  - `ProcessStepKind` adds `toolCall` (a wrench in the shared bare icon style, `data-mt-tool-icon` / `data-mt-tool-call` hooks and a `data-mt-tool-status` dot in the success/danger token). `tool` keeps the legacy code icon, so existing steps are unchanged.
  - `ProcessStep.label` is now optional. A host that already supplies `badge` and `meta` can omit it and get one compact row instead of a redundant "Ran <name>".
  - The default `motet-ui/ai-sdk` adapter maps unrecognized tool names to `toolCall`, so hosts without `rules.tool` get the new row too.
  
  Steps without the new kind keep their existing icons, labels and plain-text behaviour.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`4689a77`](https://github.com/rodson/motet-ui/commit/4689a77cfe9fb2cdcca6498425cc2eb53bc34b19) Thanks [@rodson](https://github.com/rodson)! - `ProcessTimeline` renders structured tool-call rows, so a host can show a compact tool name, an argument preview and labelled input/result/error sections instead of a wall of raw JSON.
  
  - `ProcessStep` gains `badge?: string` (a monospace chip before the label), `meta?: string` (a dim one-line preview after it) and `sections?: ProcessStepSection[]`. `ProcessStepSection` is `{ label, text, tone?: 'default' | 'error' }` and is exported from `motet-ui/ai`.
  - A step with `sections` or `detail` is a disclosure button. The body priority is `renderDetail` → `sections` → plain-text `detail`; `renderDetail` is called for every expandable step, and the plain-text colour/whitespace applies only to the plain-text fallback. `badge`, `meta` and section text are clipped to bounded lengths.
  - `ChatMessage` forwards the new fields through its existing `process` part and still owns `renderStepDetail`. Steps without the new fields keep their existing plain-text behaviour.

### Patch Changes

- [#15](https://github.com/rodson/motet-ui/pull/15) [`ba5ff4a`](https://github.com/rodson/motet-ui/commit/ba5ff4a9cdb6d2f15fadc78fcc4f9ec211b88767) Thanks [@rodson](https://github.com/rodson)! - Fix `FilePreviewPane` tab close buttons showing on the active tab after selection.
  
  - Selecting a tab or moving with the arrow keys focuses it, and `group-focus-within:opacity-100` kept the × visible without any hover. Drop that variant: the button now appears on tab hover (`group-hover`) or its own keyboard focus (`focus-visible`).
  - Add `pointer-coarse:opacity-100!` so touch screens, which cannot hover, keep a visible close button after removing focus-within. The important modifier is needed because a host's `.opacity-0` utility outranks library environment variants in `components.motet`.
  
  Includes a unit test and en/zh docs and prop-table updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`9e25aba`](https://github.com/rodson/motet-ui/commit/9e25aba474803c246c41d2db782329f99c3b1403) Thanks [@rodson](https://github.com/rodson)! - Make `FilePreviewPane` tab close buttons large enough to read and hit on desktop.
  
  - The × grows from 10px to 16px and its hit area from 12px to 24px on every pointer type, so the touch-only 24px fallback is no longer a special case. The label's hover/focus padding reserve grows from 16px to 28px to match the 24px button inset by 2px, so the larger × still never covers the name.
  - Hover-only reveal, instant fade-out, roving keyboard behaviour and `Close <name>` semantics are unchanged.
  
  Includes a unit test and en/zh docs updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`d3151af`](https://github.com/rodson/motet-ui/commit/d3151afdc8c01252335287d3d6aacea7896664b1) Thanks [@rodson](https://github.com/rodson)! - Give `FilePreviewPane` tabs visible extents in the library's own `Tabs` style.
  
  - Tabs now fill the 48px bar height, separated by `--mt-border-subtle` hairlines. Hover tints the whole tab with `--mt-bg-hover`; the active tab gets a `--mt-bg-elevated` fill and primary-colour label. No chip-like rounded blocks. (The later patch `file-preview-tab-icons.md` replaces this layout with gapped pills and removes the hairlines and underline.)
  - The close button is now an absolute overlay inside its own tab, revealed on tab hover or its own keyboard focus, so it no longer consumes flex width, squeezes the filename to zero or spills over a neighbouring tab.
  - Tabs still shrink proportionally without a scrollbar; long names ellipsize with the full name in `title`; roving-keyboard and close-button semantics are unchanged. Only `--mt-*` tokens are used.
  
  Includes a unit test and en/zh docs updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`d3151af`](https://github.com/rodson/motet-ui/commit/d3151afdc8c01252335287d3d6aacea7896664b1) Thanks [@rodson](https://github.com/rodson)! - Give every file a shape-distinct type icon in one consistent family and redesign `FilePreviewPane` tabs around it.
  
  - New shared `FileKindIcon` picks one of six `--mt-file-*` coloured markers from `attachmentKind`. All six use the same 14px lucide `File*` folded-corner outline with a type-specific glyph: `FileType` (PDF, red), `FileSpreadsheet` (green), `FileText` (blue), `FileChartColumn` (presentation, orange), `FileImage` (purple) or `File` (generic, grey). `AttachmentChip` (composer row and `ChatMessage` file parts) and the preview tabs use the same set, with `data-mt-file-kind` and `aria-hidden` intact.
  - `FilePreviewPane` tabs are thin strips: an icon before the name, a rounded `--mt-bg-elevated` pill for the active tab, `--mt-bg-hover` on hover, a small gap between tabs and no hairline separators or underline. The close button stays an overlay inside its pill, but the label now reserves room for it on hover/focus (and touch pointers get a 24px target), so the × never covers the name. It fades in over 150ms and hides instantly on leave, matching the instant removal of the padding reserve. Tabs still shrink proportionally without a scrollbar, ellipsizing long names with the full name in `title`. Roving-keyboard and close-button semantics are unchanged.
  
  Includes unit tests and en/zh docs updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`d3151af`](https://github.com/rodson/motet-ui/commit/d3151afdc8c01252335287d3d6aacea7896664b1) Thanks [@rodson](https://github.com/rodson)! - Make `FilePreviewPane` tabs shrink instead of scrolling the tab bar.
  
  - Replace the tab bar's `overflow-x-auto` with `overflow-hidden`, so opening many files no longer produces a horizontal scrollbar.
  - Tab wrappers and buttons get `min-w-0` and lose `shrink-0`; the name span keeps `max-w-[160px] truncate`, so tabs keep their natural width when there is room and shrink proportionally when crowded. The full name stays in the tab's `title`.
  
  Includes a unit test and en/zh docs updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - Align an assistant message's inner content on one left edge when no avatar is supplied.
  
  - `ProcessTimeline`'s header keeps its 6px focus/hover padding but cancels it with a negative margin, so "Worked for 7.2s · 4 steps" starts at the same x as the answer text.
  - `ChatMessage`'s action bar pulls the Copy icon back by the same amount; the sources trigger and answer text already share the column edge.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`fcb0533`](https://github.com/rodson/motet-ui/commit/fcb0533a220b74ee49965f4e34f8e25ffb30cdef) Thanks [@rodson](https://github.com/rodson)! - Cap the height of an expanded `ProcessTimeline` step body so long reasoning or tool output scrolls instead of stretching the whole turn.
  
  - The detail region now uses `max-height: min(50vh, 320px)` with vertical scrolling. Short bodies look unchanged; custom bodies rendered through `renderDetail` get the same cap.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`23ab332`](https://github.com/rodson/motet-ui/commit/23ab3323684a2fffe55cbd9329cf9231191c925b) Thanks [@rodson](https://github.com/rodson)! - Left-align the content of `ChatMessage` user bubbles.
  
  - The bubble keeps its right-side position in the row, but `text-right` becomes `text-left` and the thumbnail row's `justify-end` becomes `justify-start`. Inline file references and text now wrap from one left edge instead of forming a ragged right-aligned stack.
  - Inline formatting context, part order, `Open <name>` semantics and the bubble's rounded corner are unchanged.
  
  Includes a unit test and en/zh docs updates.

- [#15](https://github.com/rodson/motet-ui/pull/15) [`d3151af`](https://github.com/rodson/motet-ui/commit/d3151afdc8c01252335287d3d6aacea7896664b1) Thanks [@rodson](https://github.com/rodson)! - Render user messages with attachments as one bubble with inline file references.
  
  - `ChatMessage` user turns no longer split into a thumbnail row, a document-chip row and a separate text bubble. Local `data:image/*` previews sit in a row at the top of the existing user bubble, then document references and plain text flow together below, wrapping with the bubble.
  - New internal `FileReference` is a subtle rounded chip (`--mt-bg-subtle`, `--mt-border-default`, `--mt-bg-active` on hover) with the shared 14px `File*` type icon and a `--mt-text-primary` filename. With `onOpenFile` the name is a button labelled "Open <name>"; without it, plain text. Icons are `aria-hidden` and carry `data-mt-file-kind`; no `<a>` is rendered and remote URLs are never loaded.
  - Assistant `file` parts, the composer's attachment chips, the thumbnail lightbox, copying, streaming and part ordering are unchanged. Only `--mt-*` tokens are used.
  
  Includes unit tests and en/zh docs updates.

## 0.5.0

### Minor Changes

- [#11](https://github.com/rodson/motet-ui/pull/11) [`fcf49be`](https://github.com/rodson/motet-ui/commit/fcf49be1de8d5b130e42535865ab998f60b87c44) Thanks [@rodson](https://github.com/rodson)! - Add `mapData` to the `toMotetParts` options so hosts can render AI SDK `data-*` parts as `{ type: 'data' }` parts through their `renderData` slot. Without it, data parts stay ignored as before.

## 0.4.0

### Minor Changes

- [#8](https://github.com/rodson/motet-ui/pull/8) [`e213352`](https://github.com/rodson/motet-ui/commit/e21335245ae668845fb0df6eab02fdfbefe0066f) Thanks [@rodson](https://github.com/rodson)! - Add an optional `motet-ui/ai-sdk` entry so `useChat` messages no longer need a copy-pasted mapper. It exports `toMotetParts(message, options?)`, `toToolCall(part, options?)` and the `ChatUIMessage` type, with `toolKinds` for tool icons and `thoughtFor` for reasoning duration. `ai` is an optional peer needed only by that entry: the core `motet-ui` entries keep their existing dependencies, and `ChatMessagePart` is unchanged.

## 0.3.0

### Minor Changes

- [#5](https://github.com/rodson/motet-ui/pull/5) [`af6535e`](https://github.com/rodson/motet-ui/commit/af6535e626fe805be5270b58804c090df75992dc) Thanks [@rodson](https://github.com/rodson)! - Let hosts shape the composer and the model picker without styling the library's internal DOM. `PromptComposer` gains `disabledModes` (chips stay visible but cannot be toggled), `visibleModes` (chips are not rendered at all) and `toolbar` (a host control beside the chips); its "↵ Send" / "Generating" hint is gone. `ModelSelector` gains `itemLayout="name-only"` for compact name-only rows, `disabled` options that stay visible but are skipped by the keyboard, a scrollable long list, and an "N available" count that excludes disabled options.

## 0.2.0

### Minor Changes

- [`a88c5a4`](https://github.com/rodson/motet-ui/commit/a88c5a423f4149d90d3b527e6316a9398fc749af) Thanks [@rodson](https://github.com/rodson)! - Add a `renderDetail` slot to `ProcessTimeline` (and `renderStepDetail` on `ChatMessage`) so a host can render a step's body with its own Markdown renderer. Returning nothing keeps the plain-text body.

- [`641b81d`](https://github.com/rodson/motet-ui/commit/641b81ddcc995d6a774c22e292380698914c4511) Thanks [@rodson](https://github.com/rodson)! - Add `ProcessTimeline`, a collapsible block that shows a turn's reasoning and tool steps as light rows, and a `process` part on `ChatMessage` that renders it.

### Patch Changes

- [`03ce1e8`](https://github.com/rodson/motet-ui/commit/03ce1e8199b672243fa34816feddcb43b8db422b) Thanks [@rodson](https://github.com/rodson)! - Center the assistant avatar on the `modelName` header in `ChatMessage`. The header now shares the avatar's 28px height, so the name no longer sits 8px above it.

- [`03ce1e8`](https://github.com/rodson/motet-ui/commit/03ce1e8199b672243fa34816feddcb43b8db422b) Thanks [@rodson](https://github.com/rodson)! - Give `CodeBlock`'s default line rows an explicit table container instead of relying on browser-generated anonymous table boxes, and drop the trailing newline inside each code cell. This keeps long code blocks from repainting incorrectly while code streams in; the `highlight` slot keeps its inline layout.

- [`03ce1e8`](https://github.com/rodson/motet-ui/commit/03ce1e8199b672243fa34816feddcb43b8db422b) Thanks [@rodson](https://github.com/rodson)! - Keep the `ProcessTimeline` collapse chevron next to its step-count label instead of pushing it to the far edge of the message column. The header button stays full width, so the whole row remains clickable.

- [`03ce1e8`](https://github.com/rodson/motet-ui/commit/03ce1e8199b672243fa34816feddcb43b8db422b) Thanks [@rodson](https://github.com/rodson)! - Replace the `ProcessTimeline` header and step-row hover backgrounds with a subtle text-colour change on the label and chevron. The full-width click targets and focus rings are unchanged.
