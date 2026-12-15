# Changelog

All notable changes to `motet-ui` are recorded here, newest first. Versions follow [semantic versioning](https://semver.org). The docs site renders this file as its Changelog page.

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
