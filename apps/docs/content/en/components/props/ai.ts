import type { PropDoc } from '@/components/docs/props-table'

/**
 * AI props, English. Names, types, defaults and `required` must match the zh
 * module and `packages/motet-ui/src/components/ai/*.tsx`;
 * `tests/props-sources.test.tsx` enforces both. Only descriptions are prose.
 * `InlineCitation` and `StreamingCursor` have no page, so their props sit in
 * the SourceCitations and StreamingText pages.
 */
export const PROPS: Record<string, PropDoc[]> = {
  ChatMessage: [
    { name: 'id', type: 'string', required: true, description: 'Identifies the message. Rendered as `data-message-id` on the root.' },
    { name: 'role', type: "'user' | 'assistant'", required: true, description: 'A user message is a right-aligned bubble that shows only its text and file parts. An assistant message shows every part, with an avatar and actions.' },
    { name: 'parts', type: 'ChatMessagePart[]', description: 'The message body: `text`, `reasoning`, `tool`, `sources`, `code`, `file` and `data` parts, rendered in order.' },
    { name: 'content', type: 'string', description: 'Shorthand for a single text part. Ignored when `parts` is given.' },
    { name: 'modelName', type: 'string', description: 'Name shown above an assistant message. `timestamp` is only shown together with it.' },
    { name: 'timestamp', type: 'string', description: 'Small monospace text next to `modelName`.' },
    { name: 'streaming', type: 'boolean', default: 'false', description: 'Appends a cursor to the last text part, spins the avatar glyph, and holds back the action buttons, code parts and sources until it is false.' },
    { name: 'avatar', type: 'ReactNode', description: 'Replaces the default assistant glyph.' },
    { name: 'renderText', type: '(part: TextPart) => ReactNode', default: 'defaultRenderText', description: 'Renders a text part. The default keeps line breaks and nothing else, so render Markdown here.' },
    { name: 'renderData', type: '(part: DataPart) => ReactNode', description: 'Renders a `data` part. Without it, data parts render nothing.' },
    { name: 'vote', type: "'up' | 'down' | null", description: 'Current vote, for controlled use. Uncontrolled it starts as `null`.' },
    { name: 'onVoteChange', type: "(vote: 'up' | 'down' | null) => void", description: 'Called when a vote button is clicked; clicking the active vote clears it. The vote buttons only render when this is set.' },
    { name: 'onCopy', type: '() => void', description: 'Called after each successful copy.' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: 'Called when the clipboard is unavailable or the write is rejected.' },
    { name: 'reasoningLabels', type: '{ thinking?: ReactNode formatDone?: (seconds: number | null) => ReactNode }', description: 'Overrides the labels of every reasoning part. Omitted keys keep the English defaults.' },
    { name: 'onRegenerate', type: '() => void', description: 'Renders a Regenerate button and calls this on click.' },
    { name: 'onSpeak', type: '() => void', description: 'Renders a read-aloud button and calls this on click.' },
    { name: 'speaking', type: 'boolean', default: 'false', description: 'Marks the read-aloud button as pressed and relabels it "Stop reading".' },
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
  CommandPalette: [
    { name: 'open', type: 'boolean', required: true, description: 'Whether the palette is shown. The dialog mounts only while open, so the query and the active row reset each time.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', required: true, description: 'Called with `false` on Escape, on a click outside the panel, on the close button and after a command runs.' },
    { name: 'items', type: 'CommandItem[]', required: true, description: 'The commands, each `{ id, group, label, hint?, icon?, onSelect }`. Groups appear in order of first use.' },
    { name: 'placeholder', type: 'string', default: "'Search commands…'", description: 'Placeholder of the search field, which is also its accessible name.' },
    { name: 'emptyText', type: 'string', default: "'No results found'", description: 'Shown when nothing matches the query.' },
  ],
  ModelSelector: [
    { name: 'models', type: 'AIModelOption[]', default: 'DEFAULT_MODELS', description: 'The options, each `{ id, name, description?, family?, tag?, contextWindow?, latency?, icon? }`. `DEFAULT_MODELS` is neutral example data.' },
    { name: 'value', type: 'string', description: 'Selected model id, for controlled use.' },
    { name: 'defaultValue', type: 'string', description: 'Initial id when uncontrolled. Defaults to the first model.' },
    { name: 'onChange', type: '(id: string) => void', description: 'Called with the id of the chosen model.' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: 'Which edge of the button the menu lines up with.' },
    { name: 'compact', type: 'boolean', default: 'false', description: 'A smaller button that leaves out the tag.' },
  ],
  PromptComposer: [
    { name: 'value', type: 'string', required: true, description: 'The text in the field. The composer is always controlled.' },
    { name: 'onChange', type: '(value: string) => void', required: true, description: 'Called with the new text on every edit.' },
    { name: 'onSubmit', type: '() => void', required: true, description: 'Called by the Send button and by Enter. Shift+Enter inserts a line break, and Enter does nothing while the text is blank or `isStreaming` is true.' },
    { name: 'onStop', type: '() => void', description: 'Called by the Stop button, which replaces Send while `isStreaming` is true.' },
    { name: 'isStreaming', type: 'boolean', default: 'false', description: 'Swaps Send for Stop and changes the hint to "Generating".' },
    { name: 'placeholder', type: 'string', description: 'Placeholder text. The default is "Ask anything, or type / for commands…".' },
    { name: 'modes', type: 'ComposerModes', required: true, description: 'The state of the three mode chips: `{ deepSearch, think, web }`.' },
    { name: 'onModesChange', type: '(next: ComposerModes) => void', required: true, description: 'Called with the whole modes object when a chip is toggled.' },
    { name: 'attachments', type: 'ComposerAttachment[]', description: 'Chips shown above the field, each `{ id, name, kind, size }`.' },
    { name: 'onAddAttachment', type: '() => void', description: 'Renders an Attach file button and calls this on click. Opening a file picker is up to you.' },
    { name: 'onRemoveAttachment', type: '(id: string) => void', description: 'Renders a remove button on each attachment chip.' },
    { name: 'onVoiceTrigger', type: '() => void', description: 'Shows a Voice button in place of Send while the field is empty.' },
    { name: 'compact', type: 'boolean', default: 'false', description: 'A one-row field with tighter padding.' },
  ],
  PromptStarterGrid: [
    { name: 'starters', type: 'PromptStarter[]', default: 'DEFAULT_STARTERS', description: 'The starters, each `{ id, title, prompt, tag?, icon? }`. `DEFAULT_STARTERS` is neutral example data.' },
    { name: 'onSelect', type: '(starter: PromptStarter) => void', required: true, description: 'Called with the starter that was clicked. Typically you put its `prompt` into the composer.' },
    { name: 'variant', type: "'cards' | 'pills'", default: "'cards'", description: 'Cards show the tag, title and a two-line prompt preview; pills show the icon and title only.' },
  ],
  SourceCitations: [
    { name: 'sources', type: 'CitationSource[]', required: true, description: 'The sources, each `{ id, title, url, domain?, snippet? }`. Without `domain`, the URL host (minus `www.`) is shown.' },
    { name: 'defaultExpanded', type: 'boolean', default: 'false', description: 'Starts with the source cards open. There is no controlled mode.' },
  ],
  StreamingText: [
    { name: 'text', type: 'string', required: true, description: 'The text so far. Line breaks and runs of spaces are kept.' },
    { name: 'streaming', type: 'boolean', default: 'false', description: 'Shows a trailing cursor while more text is on the way.' },
  ],
  ThinkingAccordion: [
    { name: 'status', type: "'thinking' | 'done'", required: true, description: '`thinking` shows a shimmering label and marks the last step as in progress; `done` shows the finished label.' },
    { name: 'durationSeconds', type: 'number | null', required: true, description: 'Seconds spent, for the done label. `null` means unknown, and the label carries no time.' },
    { name: 'steps', type: 'ThinkingStep[]', required: true, description: 'The reasoning steps, each `{ id, label, detail? }`.' },
    { name: 'open', type: 'boolean', description: 'Whether the steps are shown, for controlled use.' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Initial state when uncontrolled.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when the header is clicked.' },
    { name: 'thinkingLabel', type: 'ReactNode', default: "'Thinking and verifying steps…'", description: 'Replaces the label shown while `status` is `thinking`.' },
    { name: 'formatDoneLabel', type: '(seconds: number | null) => ReactNode', description: 'Replaces the done label. Receives the seconds, or `null` when unknown. The default gives "Thought" or "Thought for 12s".' },
  ],
  ToolCallCard: [
    { name: 'tool', type: 'ToolCallData', required: true, description: 'The call: `{ id, name, description?, status, kind?, icon?, durationMs?, input?, output? }`. `status` is `running`, `success` or `error`.' },
    { name: 'open', type: 'boolean', description: 'Whether the details are shown, for controlled use.' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Initial state when uncontrolled.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when the header is clicked.' },
    { name: 'labels', type: 'Partial<ToolCallLabels>', description: 'Overrides the status and section labels: `running`, `done`, `error`, `output`, `input`. Omitted keys keep the English defaults.' },
  ],
  VoiceWave: [
    { name: 'state', type: "'idle' | 'listening' | 'thinking' | 'speaking'", required: true, description: 'Drives the status text, the icon and the bar animation.' },
    { name: 'muted', type: 'boolean', default: 'false', description: 'Shows the muted look and the text "Microphone muted", and stops the bars moving.' },
    { name: 'onToggleMute', type: '() => void', description: 'Renders the mute button and calls this on click. You own the `muted` state.' },
    { name: 'onEnd', type: '() => void', description: 'Renders the End button and calls this on click.' },
    { name: 'level', type: 'number', default: '1', description: 'Level from 0 to 1 that scales the bar height while active. Out-of-range values are clamped.' },
    { name: 'labels', type: 'Partial<Record<VoiceState, string>>', description: 'Overrides the status text per state. The muted text is not covered.' },
  ],
}
