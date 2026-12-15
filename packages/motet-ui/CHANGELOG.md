# motet-ui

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
