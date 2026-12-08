# Changelog

All notable changes to `motet-ui` are recorded here, newest first. Versions follow [semantic versioning](https://semver.org). The docs site renders this file as its Changelog page.

## 0.1.0 — unreleased

### Added

- Foundation components: `ApiKeyInput`, `Badge`, `BrandGlyph`, `Button`, `Input`, `Kbd`, `MotetMark`, `MotetProvider`, `SegmentedControl`, `Slider`, `Switch`, `SurfaceCard`, `Tabs`, `Toast`, `Tooltip` and `Typography`.
- AI components: `ChatMessage`, `CodeBlock`, `CommandPalette`, `ModelSelector`, `PromptComposer`, `PromptStarterGrid`, `SourceCitations`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave`.
- Console components: `AlertBanner`, `Breadcrumbs`, `DataTable`, `EmptyState`, `MetricCard`, `Modal`, `Pagination`, `Select`, `SlideOverDrawer` and `UsageQuotaBar`.
- The `--mt-*` design tokens with two themes, Paper (light) and Obsidian (dark), switched with `data-mt-theme` or `MotetProvider`.
- A compiled stylesheet, `motet-ui/styles.css`, scoped to `.motet`, with the `motet-ui`, `motet-ui/foundation`, `motet-ui/ai` and `motet-ui/console` entry points.
- A shadcn registry of 37 components that installs source into a Tailwind v4 app and follows its `.dark` class.
- A bilingual (English and Chinese) documentation site with live previews, props tables and three full-page blocks.

### Fixed

- Menus, tooltips and toasts now stack by open order, so a `Select`, `ModelSelector` menu or `Tooltip` inside a `Modal` or `SlideOverDrawer` opens above it, and toasts stay above every overlay.
- A `Modal` or `SlideOverDrawer` returns focus to its trigger on close even when its body has an `autoFocus` field.
