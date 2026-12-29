# Changelog

All notable changes to `motet-ui` are recorded here, newest first. Versions follow [semantic versioning](https://semver.org). The docs site renders this file as its Changelog page.

## 0.11.1 — unreleased

Release notes for 0.11.1; edit this paragraph and replace `unreleased` with the publish date before merging.

### Fixed

- fix(foundation): keep Badge labels on a single line so a narrow wrapping table cell cannot split a status word
- feat(foundation): add `size="sm"` to Tabs for compact, dense tab rows
- feat(console): add DataTable `layout="wrap"` so narrow containers can wrap cells instead of scrolling horizontally
- feat(ai): add `menuFooter` to ModelSelector and `modelMenuFooter` to PromptComposer so hosts can place settings below the model list without crowding the composer row
- feat(foundation): add `disabled`, `marks` and per-stop markers to Slider, and export `SliderMark` so hosts can render fixed, labelled steps with a disabled state

## 0.11.0 — unreleased

Release notes for 0.11.0; edit this paragraph and replace `unreleased` with the publish date before merging.

### Added

- Extend `MotetLabels` with ten optional keys for visible words and templated accessible names: `previewAttachment`, `removeAttachment`, `selectAllRowsOnPage`, `selectRow`, `rowSelected`, `rowsSelected`, `sourceOne`, `sourcesMany`, `waiting` and `resetFilters`. Components compose plural and interpolated strings from short words or prefixes, so a host translation needs no formatter API and `MotetLabels` stays a map of React nodes. English defaults, DOM, per-component override priority and the non-string `labelText` fallback are unchanged.

### Fixed

- Add `motion-reduce:animate-none` to the six `animate-spin` / `animate-ping` class strings (Badge, Button, BrandGlyph, PlanList, ProcessTimeline). Tailwind compiles the guard into the `components.motet` layer for the npm route and into the host's utilities for registry copies, complementing the built-in keyframes guard from 0.10.1.

## 0.10.1 — unreleased

Release notes for 0.10.1; edit this paragraph and replace `unreleased` with the publish date before merging.

### Fixed

- Honour `prefers-reduced-motion: reduce` for the built-in shimmer, streaming cursor, voice bar and fade-in animations: they now render their static state with `animation: none`. The guard ships in both install routes (npm's `components.motet-base` layer and the registry `motet-theme` css), and the DOM, class names and default styles are unchanged.

## 0.10.0 — unreleased

Release notes for 0.10.0; edit this paragraph and replace `unreleased` with the publish date before merging.

### Added

- Give the console tables host-owned state without changing their defaults.

## 0.9.0 — unreleased

Release notes for 0.9.0; edit this paragraph and replace `unreleased` with the publish date before merging.

### Added

- Add `preserveOrder` to `ToMotetPartsOptions` in `motet-ui/ai-sdk`. When true, `toMotetParts` places each assembled block at its position in `message.parts` instead of the fixed `file → plan → artifact → interjection → process → text → sources` order; text parts keep their own positions. The single `process` and `sources` parts still aggregate the whole turn, and `rules.answer`, note suppression, `rules.duration`, http(s) validation and deduplication are unchanged. The default `false` keeps the existing order and output byte for byte.
- Let `MotetProvider.labels` override aria-labels that were previously hardcoded. `MotetLabels` gains `message`, `attachFiles`, `stopGenerating`, `sendMessage`, `messageActions`, `closePreview`, `hideApiKey` and `revealApiKey`; the composer's input and action buttons, the message action group, the attachment preview close button and the API key reveal/hide button read them behind their own override props. Leaving a key out keeps its English default, and a non-string ReactNode keeps the English accessible name through the existing `labelText` fallback.

### Fixed

- Guard the console tables against host-supplied page sizes and counts: `DataTable` falls back to a page size of 10 when `pageSize` is zero, negative, fractional-invalid or non-finite, and `Pagination` renders no numbered buttons for a non-finite `pageCount` instead of throwing a `RangeError`. Typing a search query now reports the reset to page 1 once, not on every keystroke.
- Keep a streamed turn's expanded step bodies in place when a new part kind is inserted before them: `ChatMessage` now keys parts by kind and occurrence instead of array index.

## 0.8.1 — 2026-12-27

Console tables now expose grid semantics, timeline labels follow their plot's container, tooltips carry status icons, and the three console components share one label picker. No props or exports change; a `label-copy` registry lib item ships for shadcn installs.

### Fixed

- Harden the console group's presentation without changing props or exports.

## 0.8.0 — 2026-12-27

Agent turns gain presentation-only capabilities for message actions, conversation scrolling and tool approval, and the library grows to 42 components. All new props are additive: the host owns the message list, state and decisions, and no runtime, state manager, network layer, adapter or AI SDK dependency is added to the core entries.

For context, `ChatMessage` draws seven part kinds — `text`, `process`, `plan`, `artifact`, `interjection`, `file` and `sources` — from host-owned props. That uses `ProcessStep.children`, the `read` / `edit` / `command` kinds, the `interjection` part and the `renderStepDetail` / `renderText` slots that already existed before 0.8.0; the optional `motet-ui/ai-sdk` adapter emits all seven, and hosts can still write their own mapper.

### Added

- `ChatMessage` gains optional message actions, editing, feedback, branches and an error state with retry: `onRegenerate`, `onEdit` with a local Save / Cancel editor, controlled `feedback` / `onFeedback`, `branch` / `MessageBranch` navigation, `actions`, `actionLabels`, `error` / `MessageError` with an optional Retry callback, and `errorLabels`. While `error` is set, that message's own action bar is hidden; without the new props the default labels and existing DOM stay unchanged.
- `Conversation`, exported from `motet-ui/ai` (and the root entry), is a scrollable `role="log"` container for a host-owned message list built on `useStickyScroll`. It follows new content only while the reader is near the bottom (`stickThreshold`, `deps`), and shows an `aria-label="Scroll to bottom"` button when it is not stuck; `useStickyScroll` now also reports `isStuck`.
- `ToolApproval`, exported from `motet-ui/ai` (and the root entry), draws one decision for a `waiting` tool step: title, description, bounded plain-text `args`, `status` (`pending` / `approved` / `denied`), optional `onApprove` / `onDeny` and `labels`. The host owns the answer, writes it back to its own state and can return the card from `renderStepDetail`; `args` is never parsed or turned into a resource.
- Four foundation primitives join `motet-ui/foundation` (and the root entry): `Checkbox` is a `<button role="checkbox">` for checked or mixed choices, `DropdownMenu` a portalled `role="menu"` of host-supplied actions, `Skeleton` a decorative loading placeholder with no timers, and `Avatar` monochrome initials or a host-supplied `icon` with no URL prop and no `<img>`.
- `MotetProvider.labels` supplies short built-in copy and `aria-label`s for a subtree, with priority per-component override prop > provider labels > English default. `MotetLabels` is exported from `motet-ui/foundation` (and the root entry); existing label props still win for their own component, and a plain `.motet` root keeps the English defaults.
- Three console visualization components join `motet-ui/console` (and the root entry): `RequestLog` draws host-owned entries as a native table with a status filter, icon-plus-text status chips and a bounded plain-text detail row; `TraceTimeline` draws one neutral-fill span chart on a shared axis with a per-mark tooltip and a table-view twin; `Playground` is a shell for host-owned `controls` / `output` slots and Run / Reset callbacks. Their label and entry types are exported, and no chart library is added.

## 0.7.0 — 2026-12-24

The AI surfaces gain host-owned step structure, in-run user messages and extra composer chips. All new props are additive; existing steps and messages keep their appearance and behaviour.

### Added

- `ProcessTimeline` gains nested `agent` steps: `ProcessStep.children` renders recursively as an ordered list capped at `MAX_STEP_DEPTH` (4, exported from `motet-ui/ai`), so deep or self-referencing children cannot overflow the stack. `ProcessStepKind` adds `agent` with a bare bot icon, `data-mt-step-kind="agent"` and the shared tool-call status dot, badge, `meta` and `sections` logic.
- `ProcessStepKind` adds `read` and `edit` (eye and file-pen), and `command` draws a terminal icon; every kind icon is marked `data-mt-step-icon`. `ProcessStep.segments` renders up to 8 toned inline fragments (`ProcessStepSegment`: `muted`, `strong`, `success`, `danger`, each capped at 120 characters) instead of `label`, while keeping badge, meta, sections, children and icon/status logic.
- `ProcessStep.copy` adds a row-end clipboard button bounded to 4000 characters, outside the disclosure button, reporting success or failure through `onCopyStep` / `onCopyStepError`; `statusDot: false` hides the tool-call status dot.
- `ProcessTimeline.formatDoneLabel` receives `ProcessDoneInfo` — `{ durationSeconds, stepCount, kindCounts, errorCount }`, counting only top-level steps — and `headerIcon` fills the header spinner's slot once the turn is done. `ChatMessage` forwards `processIcon`, the copy callbacks and widens `processLabels.formatDone`; `ProcessStepSegment` and `ProcessDoneInfo` are exported from `motet-ui/ai`.
- `ChatMessage` gains an `interjection` part for mid-turn user messages: a right-aligned plain-text bubble with `queued` or `delivered` state, visible while `streaming` and skipped by Copy. `motet-ui/ai-sdk` maps `steering-message` parts through `rules.interjection` (or a stable delivered fallback with deduplicated ids), emitting interjections between `artifact` and `process`.
- `PlanStep.assignee` shows a bounded plain-text assignee in the `plan` part, and `ProcessStepStatus` adds `waiting` with a neutral `--mt-text-tertiary` status dot and the readable text "Waiting"; approval controls stay with the host.
- `PromptComposer.extraModes` renders host-owned chips after Think and Search with `aria-pressed` and `disabled`, using the same `--mt-*` styles; `ComposerModeChip` is exported, ids `think` and `web` are reserved, and `ComposerModes`, `disabledModes` and `canSubmit` keep their semantics.

## 0.6.0 — 2026-12-21

The AI surfaces are trimmed to the parts a host really needs and rebuilt around declarative, host-owned data. Several changes below are breaking relative to 0.5.0.

### Added

- `ChatMessage` gains `plan` and `artifact` parts: `ChatMessagePart` adds `{ type: 'plan', steps: PlanStep[] }` and `{ type: 'artifact', artifacts: ArtifactFile[] }`, with `PlanStep` and `ArtifactFile` exported from `motet-ui/ai`. `onOpenArtifact` and `onDownloadArtifact` report an artifact's file as "Open" and "Download" buttons; the library never loads a URL or implements a download. `motet-ui/ai-sdk`'s `ToolPartMapping` adds `parts` so `rules.tool` can declare these parts from a tool's output.
- A `sources` part on `ChatMessage` renders an "N sources" trigger and a portalled, scrollable popover of titled links and domains. `CitationSource` is exported from `motet-ui/ai`; only http(s) URLs become links or favicons, an outside click or Escape closes the popover, and `streaming` holds it back.
- Assistant text is Markdown (GFM) by default through `react-markdown` and `remark-gfm`, which ship as dependencies; fenced code uses `CodeBlock`, raw HTML and Markdown images are not parsed, and user messages stay plain text. `renderText` still takes over both roles, and Copy keeps the original Markdown source. The CommonJS entries now need Node 22.12 or newer; ESM builds are unaffected.
- `FilePreviewPane`, exported from `motet-ui/ai`, shows tabbed attachment previews: the host owns `tabs`, `activeId`, selection/close callbacks and placement, while the pane owns `tablist` / `tabpanel` semantics, roving keyboard behaviour and `--mt-*` styling. Built-in viewers handle PDFs, images and text from local `data:` URLs only.
- `renderPreview` on `FilePreviewPane` injects a host-owned viewer for `(file, kind)`; returning nothing falls back to the built-in viewers and the `unsupportedLabel` placeholder. `PreviewKind` is exported from `motet-ui/ai`, and custom bodies own their loading state and accessibility.
- `PromptComposer` renders attachments from props with `attachments`, `onAttach`, `onRemoveAttachment` and `accept`, and `ChatMessage` renders `{ type: 'file' }` parts. `ComposerAttachment` is exported; only local `data:image/*` URLs ever reach an `<img>`, and no `<a>` is rendered for a file part.
- Shared `AttachmentChip` and `AttachmentThumbnail` internals give composer rows and message `file` parts one look: image thumbnails, document chips with a coloured type icon, a 240px name cap with `title`, and an `aria-modal` lightbox with a focus trap. `onOpenAttachment(id)` and `onOpenFile(part)` turn a chip's icon and name into an "Open" button, separate from remove.
- User messages with attachments now render as one bubble: local image previews sit at the top, then `FileReference` chips and plain text wrap together. Assistant `file` parts, the thumbnail lightbox, copying and part ordering are unchanged.
- `attachmentKind` gains a `presentation` kind with an orange `--mt-file-presentation` token and a `FileChartColumn` marker; a shared `FileKindIcon` gives PDFs, sheets, documents, presentations, images and generic files shape-distinct `--mt-file-*` coloured icons in both chips and preview tabs.
- `PromptComposer` gets host-owned controls: `canSubmit` vetoes submission while leaving the field and chips usable, `disabledModes` disables one of the `think` / `web` chips, `models` / `model` / `onModelChange` render a compact picker, and `noModelsLabel` localizes the empty state. `toolbar` stays available, and the bottom row orders attachment, picker, chips then toolbar with gaps alone.
- `SlideOverDrawer` gains `side` (left or right edge, default `right`), `hideHeader` (the host's content fills the panel while `title` becomes its `aria-label`) and `backdropClassName`. Focus trapping and Escape keep working.
- `useStickyScroll` keeps a streamed thread pinned to the bottom within a 48px `threshold`; `follow(true)` forces the bottom for a new turn, and `deps` calls `follow()` when values change without overriding a reader who scrolled up.
- `motet-ui/ai-sdk`'s `toMotetParts` accepts host-owned `rules`: `rules.reasoning`, `rules.tool`, `rules.answer`, `rules.url` and `rules.duration` replace the adapter's default labels, answer selection, URL normalization and metadata duration. `MotetPartRules`, `ToolPartMapping` and `ToMotetPartsOptions` are exported; the adapter still owns assembly, URL validation and deduplication, and `rules.tool` can also return citations.
- `ProcessTimeline` gains structured tool-call rows: `ProcessStep` adds `badge`, `meta` and `sections?: ProcessStepSection[]`, and `label` becomes optional. The body priority is `renderDetail`, then `sections`, then plain-text `detail`; `ProcessStepKind` adds `toolCall` and `skill`, and every row carries `data-mt-step-kind`.
- `SelectOption.disabled` shows an unavailable choice without letting the reader pick it: it stays in the listbox with `aria-disabled`, is skipped by keyboard navigation, and moves the opening highlight to the first enabled option.
- `ModelSelector` disables its trigger when a non-empty `models` list has no enabled option and closes an open menu; used on its own it keeps `compact = false` and `itemLayout = 'detailed'` as defaults.
- `ChatMessage` no longer renders a default avatar glyph; pass `avatar` to show one. `ProcessTimeline`'s done label reports only the duration ("Worked for 47s") and shows "Done" when it is unknown, instead of counting steps; `formatDoneLabel` still works.

### Removed

- `CommandPalette`, `SourceCitations`, `InlineCitation`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave` are removed from the public API and from the shadcn registry.
- Reasoning and tool steps are no longer separate part types: they belong in one `process` part rendered by `ProcessTimeline`. `ChatMessage` loses `renderData`, `vote` / `onVoteChange`, `reasoningLabels`, `onRegenerate`, `onSpeak` and `speaking`; the process labels now use `processLabels`.
- `PromptComposer` loses `visibleModes`, `modelSelectorProps`, `compact`, `onAddAttachment`, `onVoiceTrigger` and `ComposerModes.deepSearch`; its two mode chips are `think` and `web`, and the built-in picker is always compact with names only.
- The optional `motet-ui/ai-sdk` adapter now exports only `toMotetParts` (plus its types). `toToolCall`, `ToolKinds` / `ToolKindOptions` and the `mapData`, `toolKinds`, `thoughtFor` options are gone.

### Fixed

- `FilePreviewPane` tabs shrink proportionally instead of scrolling the tab bar, ellipsize long names with the full name in `title`, and show a rounded active pill with `--mt-bg-hover` on hover and no hairline separators.
- `FilePreviewPane` tab close buttons now appear on tab hover or their own keyboard focus (with a visible touch-pointer fallback), grow to a 24px hit area with a 16px ×, and reserve label padding so they never cover the name.
- Assistant message content aligns on one left edge when no avatar is supplied, user bubble content is left-aligned while the bubble stays on the right, and an expanded `ProcessTimeline` step body scrolls at `min(50vh, 320px)` instead of stretching the turn.

## 0.5.0 — 2026-12-15

### Added

- `mapData` on the `toMotetParts` options, so hosts can turn AI SDK `data-*` parts into `{ type: 'data' }` parts for their `renderData` slot. Without the callback, data parts stay ignored.

## 0.4.0 — 2026-12-14

### Added

- An optional `motet-ui/ai-sdk` entry, so `useChat` messages no longer need a copy-pasted mapper: `toMotetParts(message, options?)` and `toToolCall(part, options?)` turn AI SDK UI message parts into `ChatMessagePart` objects, and the entry also exports the `ChatUIMessage` type.
- `toolKinds` on the adapter options picks tool icons from a name-to-kind map or a callback, and `thoughtFor` overrides the reasoning duration read from message metadata.
- `ai` is an optional peer needed only by the `motet-ui/ai-sdk` entry; the core entries, `ChatMessagePart` and the shadcn registry keep their existing dependencies.

## 0.3.0 — 2026-12-13

### Added

- `disabledModes`, `visibleModes` and `toolbar` on `PromptComposer`, so a host can disable a mode chip, leave a chip out of the DOM entirely, or put a control of its own beside the chips without styling the library's internal DOM.
- `itemLayout="name-only"` on `ModelSelector` for compact name-only rows; the menu is 240px wide in that layout instead of 316px.
- `disabled` on `AIModelOption`: the option stays in the list with `aria-disabled`, but cannot be chosen, is skipped by keyboard navigation and is left out of the "N available" count.
- Long `ModelSelector` lists scroll, keeping the highlighted option in view.

### Removed

- The "↵ Send" / "Generating" hint on `PromptComposer`.

## 0.2.0 — 2026-12-12

### Added

- `ProcessTimeline`, a collapsible block that shows a turn's reasoning and tool steps as light rows, and a `process` part on `ChatMessage` that renders it.
- A `renderDetail` slot on `ProcessTimeline` (and `renderStepDetail` on `ChatMessage`) to render a step's body with the host's own Markdown renderer. Returning nothing keeps the plain-text body.

### Fixed

- `CodeBlock`'s default line rows now use an explicit table container and drop the trailing newline inside each code cell, so long code blocks no longer repaint incorrectly while code streams in. The `highlight` slot keeps its inline layout.
- The assistant avatar on `ChatMessage`'s `modelName` header is now centered: the header shares the avatar's 28px height.
- The `ProcessTimeline` collapse chevron sits next to the step-count label instead of the far edge of the message column; the header button stays full width, so the whole row remains clickable.
- `ProcessTimeline`'s header and step-row hover use a subtle text-colour change on the label and chevron instead of background fills. The full-width click targets and focus rings are unchanged.

## 0.1.0 — 2026-12-09

### Added

- Foundation components: `ApiKeyInput`, `Badge`, `BrandGlyph`, `Button`, `Input`, `Kbd`, `MotetMark`, `MotetProvider`, `SegmentedControl`, `Slider`, `Switch`, `SurfaceCard`, `Tabs`, `Toast`, `Tooltip` and `Typography`.
- AI components: `ChatMessage`, `CodeBlock`, `CommandPalette`, `ModelSelector`, `PromptComposer`, `PromptStarterGrid`, `SourceCitations`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave`.
- Console components: `AlertBanner`, `Breadcrumbs`, `DataTable`, `EmptyState`, `MetricCard`, `Modal`, `Pagination`, `Select`, `SlideOverDrawer` and `UsageQuotaBar`.
- The `--mt-*` design tokens with two themes, Paper (light) and Obsidian (dark), switched with `data-mt-theme` or `MotetProvider`.
- A compiled stylesheet, `motet-ui/styles.css`, scoped to `.motet`, with the `motet-ui`, `motet-ui/foundation`, `motet-ui/ai` and `motet-ui/console` entry points.
- A shadcn registry of 37 components that installs source into a Tailwind v4 app and follows its `.dark` class.
- A bilingual (English and Chinese) documentation site with live previews, props tables and three full-page blocks.
- Seven layout classes carry their responsive switches in the `components.motet-base` cascade layer: `.motet-stack-row`, `.motet-toolbar-row`, `.motet-search-field`, `.motet-reveal-inline`, `.motet-reveal-inline-flex`, `.motet-display-type` and `.motet-lead-indent`. A host utility that sets the same property still wins, because layer order is compared before specificity, and it drops the switch: `flex-row` on a `.motet-stack-row` forces a row at every width. Do not combine them. The `theme` registry item now also carries the `@media` blocks these classes need.
- `motet-ui/styles.css` puts its state styles (utilities with a state variant: `hover:`, `focus-within:`, `disabled:`…) in their own cascade layer, `motet-states`, after `utilities`, so a host's copy of a base utility such as `bg-transparent` no longer cancels Motet's hover or focus style. Base styles and purely responsive variants (`sm:`) stay below host utilities.

### Fixed

- Menus, tooltips and toasts now stack by open order, so a `Select`, `ModelSelector` menu or `Tooltip` inside a `Modal` or `SlideOverDrawer` opens above it, and toasts stay above every overlay.
- A `Modal` or `SlideOverDrawer` returns focus to its trigger on close even when its body has an `autoFocus` field.
- Type change: the `formatDoneLabel` prop of `ThinkingAccordion` (and `reasoningLabels.formatDone` on `ChatMessage`, which feeds it) now receives `number | null`, because the reasoning duration can be unknown. A callback typed `(seconds: number) => ReactNode` no longer type-checks under `strictFunctionTypes`. Add `number | null` to its parameter type and handle `null`.
