import type { PropDoc } from '@/components/docs/props-table'

/**
 * AI props, English. Names, types, defaults and `required` must match the zh
 * module and `packages/motet-ui/src/components/ai/*.tsx`;
 * `tests/props-sources.test.tsx` enforces both. Only descriptions are prose.
 * `DEFAULT_STARTERS` has no page of its own: it is documented on the
 * PromptStarterGrid page.
 */
export const PROPS: Record<string, PropDoc[]> = {
  ChatMessage: [
    { name: 'id', type: 'string', required: true, description: 'Identifies the message. Rendered as `data-message-id` on the root.' },
    { name: 'role', type: "'user' | 'assistant'", required: true, description: 'A user message is a right-aligned bubble that shows only its text and file parts. An assistant message shows every part, plus the Copy action. No avatar is shown unless you pass `avatar`.' },
    { name: 'parts', type: 'ChatMessagePart[]', description: 'The message body: an ordered list of parts — `{ type: \'text\', text }`, `{ type: \'process\', status, durationSeconds?, steps }`, `{ type: \'sources\', sources }` or `{ type: \'file\', mediaType, filename?, url? }`. A `process` part renders a `ProcessTimeline`; a `file` part draws the same coloured type icon and truncated filename as the composer, or a local `data:image/*` thumbnail; remote `url`s are never loaded.' },
    { name: 'content', type: 'string', description: 'Shorthand for a single text part. Ignored when `parts` is given.' },
    { name: 'modelName', type: 'string', description: 'Name shown above an assistant message. `timestamp` is only shown together with it.' },
    { name: 'timestamp', type: 'string', description: 'Small monospace text next to `modelName`.' },
    { name: 'streaming', type: 'boolean', default: 'false', description: 'Appends a cursor to the end of the last text part, forces any `process` part to render as running, and holds back the Copy action until it is false.' },
    { name: 'avatar', type: 'ReactNode', description: 'Renders this node as the assistant avatar. There is no avatar by default.' },
    { name: 'renderText', type: '(part: TextPart) => ReactNode', description: 'Renders a text part. Assistant text is GFM Markdown by default, with fenced code handed to `CodeBlock`; user text is plain with its line breaks kept. Passing this takes over both roles.' },
    { name: 'onCopy', type: '() => void', description: 'Called after each successful copy.' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: 'Called when the clipboard is unavailable or the write is rejected.' },
    { name: 'processLabels', type: '{ running?: ReactNode formatDone?: (info: { durationSeconds: number | null; stepCount: number }) => ReactNode }', description: 'Overrides the labels of every process part. Omitted keys keep the English defaults.' },
    { name: 'renderStepDetail', type: '(step: ProcessStep) => ReactNode', description: 'Forwarded to every process part\'s timeline as its `renderDetail`. Without it, step bodies are plain text.' },
  ],
  CodeBlock: [
    { name: 'code', type: 'string', required: true, description: 'The source text. Trailing whitespace is trimmed for display; Copy copies the string as given.' },
    { name: 'language', type: 'string', default: "'tsx'", description: 'Shown in the header and used to pick the built-in tokenizer: ts, tsx, js, jsx, json, css, bash, python and html, plus common aliases. Other values render as plain text.' },
    { name: 'filename', type: 'string', description: 'Shown after the language, and used as the code region\'s accessible name.' },
    { name: 'runnable', type: 'boolean', default: 'false', description: 'Shows a Run button. The component runs nothing itself.' },
    { name: 'onRun', type: '() => void', description: 'Called when Run is clicked. Execute the code in your own sandbox.' },
    { name: 'runOutput', type: 'ReactNode', description: 'Output for the stdout panel. The panel is absent while this is `undefined`.' },
    { name: 'runStatus', type: '{ exitCode?: number; durationMs?: number }', description: 'Shown as "Exit 0 · 812ms" in the panel header. A non-zero exit code is coloured as a failure.' },
    { name: 'highlight', type: '(code: string, language: string) => ReactNode', description: 'Replaces the built-in tokenizer with your own highlighter. Line numbers are not drawn.' },
    { name: 'onCopy', type: '() => void', description: 'Called after each successful copy.' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: 'Called when the clipboard is unavailable or the write is rejected.' },
    { name: 'copiedResetMs', type: 'number', default: '1800', description: 'How long the button shows "Copied" before resetting.' },
  ],
  ModelSelector: [
    { name: 'models', type: 'AIModelOption[]', default: 'DEFAULT_MODELS', description: 'The options, each `{ id, name, description?, family?, tag?, contextWindow?, latency?, icon?, disabled? }`. `disabled` options stay in the list but cannot be chosen and are skipped by the keyboard; the "N available" count excludes them. `DEFAULT_MODELS` is neutral example data.' },
    { name: 'value', type: 'string', description: 'Selected model id, for controlled use.' },
    { name: 'defaultValue', type: 'string', description: 'Initial id when uncontrolled. Defaults to the first model.' },
    { name: 'onChange', type: '(id: string) => void', description: 'Called with the id of the chosen model.' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: 'Which edge of the button the menu lines up with.' },
    { name: 'compact', type: 'boolean', default: 'false', description: 'A smaller button that leaves out the tag.' },
    { name: 'itemLayout', type: "'detailed' | 'name-only'", default: "'detailed'", description: 'Option rows: the full icon, description and tag, or just the model name and a check on the selected row. The name-only menu is narrower and scrolls when the list is long.' },
  ],
  ProcessTimeline: [
    { name: 'status', type: "'running' | 'done'", required: true, description: '`running` shows a shimmering label and keeps the block open; `done` shows the finished label and closes the block, unless the reader toggled it.' },
    { name: 'durationSeconds', type: 'number | null', required: true, description: 'Seconds the turn took, for the done label. `null` means unknown, and the label carries no time.' },
    { name: 'steps', type: 'ProcessStep[]', required: true, description: 'The steps, each `{ id, kind, label, detail?, status? }`. `kind` is `thinking`, `search`, `open`, `command`, `tool` or `note`; `status` is `running`, `done` or `error`.' },
    { name: 'open', type: 'boolean', description: 'Whether the steps are shown, for controlled use.' },
    { name: 'defaultOpen', type: 'boolean', description: 'Initial state when uncontrolled. Open while `status` is `running`, closed when it is `done`.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when the header is clicked.' },
    { name: 'runningLabel', type: 'ReactNode', default: "'Working…'", description: 'Replaces the label shown while `status` is `running`.' },
    { name: 'formatDoneLabel', type: '(info: { durationSeconds: number | null; stepCount: number }) => ReactNode', description: 'Replaces the done label. Receives the seconds, or `null` when unknown, and the step count. The default gives "Done" or "Worked for 47s".' },
    { name: 'renderDetail', type: '(step: ProcessStep) => ReactNode', description: 'Renders a step\'s `detail` body. Returning nothing keeps the plain-text body, with its line breaks and colour — useful for JSON or error text.' },
  ],
  PromptComposer: [
    { name: 'value', type: 'string', required: true, description: 'The text in the field. The composer is always controlled.' },
    { name: 'onChange', type: '(value: string) => void', required: true, description: 'Called with the new text on every edit.' },
    { name: 'onSubmit', type: '() => void', required: true, description: 'Called by the Send button and by Enter. Shift+Enter inserts a line break, and Enter does nothing while the text is blank, `isStreaming` is true or `canSubmit` is false.' },
    { name: 'onStop', type: '() => void', description: 'Called by the Stop button, which replaces Send while `isStreaming` is true.' },
    { name: 'isStreaming', type: 'boolean', default: 'false', description: 'Swaps Send for Stop.' },
    { name: 'placeholder', type: 'string', description: 'Placeholder text, a hint only: the field\'s accessible name is always "Message".' },
    { name: 'modes', type: 'ComposerModes', description: 'The state of the two mode chips: `{ think, web }`. The chips only render when `onModesChange` is passed too.' },
    { name: 'onModesChange', type: '(next: ComposerModes) => void', description: 'Called with the whole modes object when a chip is toggled. Without it no chips render.' },
    { name: 'models', type: 'AIModelOption[]', description: 'With `onModelChange`, renders a `ModelSelector` from these options. The built-in picker is compact and shows names only. An empty list shows a disabled `noModelsLabel` button instead, and a non-empty list with no enabled option disables the trigger automatically. The host owns the list and which options are `disabled`.' },
    { name: 'model', type: 'string', description: 'Selected model id for the controlled picker.' },
    { name: 'onModelChange', type: '(id: string) => void', description: 'Called with the id of the chosen model. Without it no picker renders.' },
    { name: 'disabledModes', type: 'Partial<Record<keyof ComposerModes, boolean>>', description: 'Disables a mode chip by key and stops it from reporting a toggle.' },
    { name: 'noModelsLabel', type: 'string', default: "'No models configured'", description: 'Label of the disabled button shown when `models` is an empty array. The only localizable control label.' },
    { name: 'canSubmit', type: 'boolean', default: 'true', description: 'Host-owned submit gate. When false, Send is disabled and Enter does nothing, while the field and chips stay usable.' },
    { name: 'attachments', type: 'ComposerAttachment[]', description: 'Attachments already chosen by the host: `{ id, name, size?, mediaType?, url? }`. Together with `onAttach`, renders the paperclip button, the hidden file input and the attachment row; without both, none of them render. Image attachments with a `data:image/*` `url` show a 64px thumbnail above the rest; other attachments become chips with a coloured type icon (`data-mt-file-kind`), capped at 240px with a truncated name (full name in `title`). Only local `data:image/*` URLs are ever loaded. `size` stays in the data type for the host but is not displayed. The host owns this list and reads the files itself.' },
    { name: 'onAttach', type: '(files: File[]) => void', description: 'Called with the files chosen through the attach button. With `attachments`, shows the paperclip button and hidden `<input type="file" multiple>`. The component stores nothing and reads no file contents; update your `attachments` list in this callback.' },
    { name: 'onRemoveAttachment', type: '(id: string) => void', description: 'When given, each attachment chip gets a remove button that calls this with the attachment id. Filter the file out of your own list.' },
    { name: 'accept', type: 'string', description: 'Accepted file types forwarded to the hidden file input, e.g. `image/*,.pdf`. Only has an effect when the attachments controls render.' },
    { name: 'toolbar', type: 'ReactNode', description: 'Optional slot after the chips and picker, for one more control of your own. Still the escape hatch for anything the declarative props do not cover.' },
  ],
  PromptStarterGrid: [
    { name: 'starters', type: 'PromptStarter[]', default: 'DEFAULT_STARTERS', description: 'The starters, each `{ id, title, prompt, tag?, icon? }`. `DEFAULT_STARTERS` is neutral example data.' },
    { name: 'onSelect', type: '(starter: PromptStarter) => void', required: true, description: 'Called with the starter that was clicked. Typically you put its `prompt` into the composer.' },
    { name: 'variant', type: "'cards' | 'pills'", default: "'cards'", description: 'Cards show the tag, title and a two-line prompt preview; pills show the icon and title only.' },
  ],
}
