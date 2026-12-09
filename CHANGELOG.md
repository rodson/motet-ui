# Changelog

All notable changes to `motet-ui` are recorded here, newest first. Versions follow [semantic versioning](https://semver.org). The docs site renders this file as its Changelog page.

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
