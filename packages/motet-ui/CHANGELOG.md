# motet-ui

## 0.6.0

### Minor Changes

- [`2ac056a`](https://github.com/rodson/motet-ui/commit/2ac056af2630a396ea8b2fe79ecd83580d808557) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` now renders assistant text as Markdown by default.
  
  - Assistant text parts are parsed as Markdown with GFM (tables, task lists, strikethrough, autolinks) by a built-in renderer: `react-markdown` and `remark-gfm` ship as dependencies of `motet-ui`, so nothing has to be installed or wired up. Fenced code is handed to `CodeBlock`, raw HTML is not parsed, and links open in the same tab.
  - Single newlines are kept by CSS, so a model that writes one line per thought does not lose its line breaks.
  - User messages stay plain text with their line breaks; nothing in a user turn is formatted.
  - `renderText` still takes over both roles. Hosts that already pass it see no change; to get the old plain text back, return it yourself, for example `renderText={(part) => <span className="whitespace-pre-line">{part.text}</span>}`.
  - Images are not rendered (`![alt](url)` draws nothing, alt text included), so a reply cannot make the browser fetch a URL it names. Pass `renderText` if you want images. This keeps the library free of the network requests a remote image would cause.
  - Copy still copies the original Markdown source. While a reply streams, the cursor sits inline after a final paragraph or heading and on the line below a list, table or code block.
  - The CommonJS entry (`require('motet-ui')`, `require('motet-ui/ai')`) now needs Node 22.12 or newer: `react-markdown` and `remark-gfm` are ESM-only, and older Node cannot `require()` them. ESM builds are unaffected.

- [`b2d17c1`](https://github.com/rodson/motet-ui/commit/b2d17c181eab86ee643a1a39f839bd29794a8d0e) Thanks [@rodson](https://github.com/rodson)! - `ChatMessage` no longer renders a default avatar glyph; pass `avatar` to show one. `ProcessTimeline` now reports only the duration in its done label ("Worked for 47s") and shows "Done" when the duration is unknown, instead of counting steps. `formatDoneLabel` still works and the running spinner is unchanged.

- [`bd9ae76`](https://github.com/rodson/motet-ui/commit/bd9ae76e48b70b04af74c61a8a7d5f6fb1c8d2dc) Thanks [@rodson](https://github.com/rodson)! - `ModelSelector` is removed from the public API.
  
  - The component, its `motet-ui/ai` export, its docs page and its shadcn registry item are gone. Importing `ModelSelector` from `motet-ui` or `motet-ui/ai`, or installing `@motet/model-selector`, now fails.
  - Nothing replaces it: a model picker is a `Select` (or `Button` + `Modal`) bound to the host's own model list, and the host owns which models exist.
  - This follows the earlier trim in the same release line, which removed `CommandPalette`, `SourceCitations`, `InlineCitation`, `StreamingText`, `ThinkingAccordion`, `ToolCallCard` and `VoiceWave`, and reduced `ChatMessagePart` to `'text' | 'process'`.
  - `ChatMessage` keeps text and process parts, `ProcessTimeline` draws a turn's thinking and tool steps, and assistant text renders as Markdown by default.

- [`48fdbb8`](https://github.com/rodson/motet-ui/commit/48fdbb893a5012defc979ae22c6a7e41c88b421f) Thanks [@rodson](https://github.com/rodson)! - Add `disabled` to `SelectOption` so a host can show an unavailable choice without letting the reader pick it.
  
  - A disabled option stays in the listbox with `aria-disabled`, is dimmed, and is skipped by Arrow keys, Home/End and hover; clicks and Enter/Space cannot choose it.
  - When the menu opens the highlight starts on the selected option if it is enabled, otherwise the first enabled option. With every option disabled there is no `aria-activedescendant` and nothing can be chosen.
  - Useful for host-owned model pickers where some models have no API key configured.

- [`cc1be9c`](https://github.com/rodson/motet-ui/commit/cc1be9c7d41246edf432d77ce67bccd495dd8870) Thanks [@rodson](https://github.com/rodson)! - Add `useStickyScroll`, a hook that keeps a streamed chat thread pinned to the bottom.
  
  - Attach the returned `ref` to the scrollable container and call `follow()` when messages change. Only that container scrolls, never the page.
  - It follows while the reader is within `threshold` (48px by default) of the bottom. Following pauses once they are further away and resumes when they scroll back within it. A scroll up of less than `threshold` still counts as following; pass `{ threshold }` to change the distance.
  - `follow(true)` forces the container to the bottom, for the start of a new turn.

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
