import type { PropDoc } from '@/components/docs/props-table'

/**
 * AI 组件属性（中文）。名称、类型、默认值与 `required` 必须与 en 模块以及
 * `packages/motet-ui/src/components/ai/*.tsx` 一致，由
 * `tests/props-sources.test.tsx` 校验；只有描述是文字。
 * `InlineCitation` 与 `StreamingCursor` 没有独立页面，它们的属性写在
 * SourceCitations 与 StreamingText 页内。
 */
export const PROPS: Record<string, PropDoc[]> = {
  ChatMessage: [
    { name: 'id', type: 'string', required: true, description: '消息的标识，会作为 `data-message-id` 渲染在根元素上。' },
    { name: 'role', type: "'user' | 'assistant'", required: true, description: '用户消息是靠右的气泡，只显示文本与文件分段；助手消息显示全部分段，并带头像和操作按钮。' },
    { name: 'parts', type: 'ChatMessagePart[]', description: '消息正文：`text`、`reasoning`、`tool`、`sources`、`code`、`file`、`data` 分段，按顺序渲染。' },
    { name: 'content', type: 'string', description: '单个文本分段的简写。给了 `parts` 时会被忽略。' },
    { name: 'modelName', type: 'string', description: '显示在助手消息上方的名称。`timestamp` 只会与它一起显示。' },
    { name: 'timestamp', type: 'string', description: '显示在 `modelName` 旁的小号等宽文字。' },
    { name: 'streaming', type: 'boolean', default: 'false', description: '在最后一个文本分段后追加光标，让头像图标旋转，并在变为 false 之前不显示操作按钮、代码分段和来源。' },
    { name: 'avatar', type: 'ReactNode', description: '替换默认的助手图标。' },
    { name: 'renderText', type: '(part: TextPart) => ReactNode', default: 'defaultRenderText', description: '渲染文本分段。默认只保留换行，没有别的处理，需要 Markdown 时请在这里渲染。' },
    { name: 'renderData', type: '(part: DataPart) => ReactNode', description: '渲染 `data` 分段。不设置时，data 分段什么也不渲染。' },
    { name: 'vote', type: "'up' | 'down' | null", description: '当前的评价，用于受控模式。非受控时初始为 `null`。' },
    { name: 'onVoteChange', type: "(vote: 'up' | 'down' | null) => void", description: '点击评价按钮时调用；再次点击当前评价会将其清除。设置它之后才会渲染评价按钮。' },
    { name: 'onCopy', type: '() => void', description: '每次复制成功后调用。' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: '剪贴板不可用或写入被拒绝时调用。' },
    { name: 'reasoningLabels', type: '{ thinking?: ReactNode formatDone?: (seconds: number | null) => ReactNode }', description: '覆盖每个推理分段的标签。省略的键保留英文默认值。' },
    { name: 'onRegenerate', type: '() => void', description: '渲染“Regenerate”按钮，点击时调用。' },
    { name: 'onSpeak', type: '() => void', description: '渲染朗读按钮，点击时调用。' },
    { name: 'speaking', type: 'boolean', default: 'false', description: '把朗读按钮标为按下状态，并将其名称改为“Stop reading”。' },
  ],
  CodeBlock: [
    { name: 'code', type: 'string', required: true, description: '源代码文本。显示时会去掉末尾空白；复制的是传入的原始字符串。' },
    { name: 'language', type: 'string', default: "'tsx'", description: '显示在头部，并用来选择内置分词器：ts、tsx、js、jsx、json、css、bash、python、html 及常见别名。其他值按纯文本渲染。' },
    { name: 'filename', type: 'string', description: '显示在语言之后，同时作为代码区域的无障碍名称。' },
    { name: 'runnable', type: 'boolean', default: 'false', description: '显示 Run 按钮。组件本身不会运行任何代码。' },
    { name: 'onRun', type: '() => void', description: '点击 Run 时调用。请在你自己的沙箱中执行代码。' },
    { name: 'runOutput', type: 'ReactNode', description: 'stdout 面板中的输出。为 `undefined` 时不显示该面板。' },
    { name: 'runStatus', type: '{ exitCode?: number; durationMs?: number }', description: '以“Exit 0 · 812ms”的形式显示在面板头部。退出码非零时按失败着色。' },
    { name: 'highlight', type: '(code: string, language: string) => ReactNode', description: '用你自己的高亮器替换内置分词器。此时不绘制行号。' },
    { name: 'onCopy', type: '() => void', description: '每次复制成功后调用。' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: '剪贴板不可用或写入被拒绝时调用。' },
    { name: 'copiedResetMs', type: 'number', default: '1800', description: '按钮显示“Copied”多久后恢复。' },
  ],
  CommandPalette: [
    { name: 'open', type: 'boolean', required: true, description: '面板是否显示。对话框只在打开时挂载，所以每次打开查询词和高亮行都会重置。' },
    { name: 'onOpenChange', type: '(open: boolean) => void', required: true, description: '按 Escape、点击面板外部、点击关闭按钮以及命令执行后，都会以 `false` 调用。' },
    { name: 'items', type: 'CommandItem[]', required: true, description: '命令列表，每项为 `{ id, group, label, hint?, icon?, onSelect }`。分组按首次出现的顺序排列。' },
    { name: 'placeholder', type: 'string', default: "'Search commands…'", description: '搜索框的占位文字，同时也是它的无障碍名称。' },
    { name: 'emptyText', type: 'string', default: "'No results found'", description: '没有任何命令匹配查询词时显示的文字。' },
  ],
  ModelSelector: [
    { name: 'models', type: 'AIModelOption[]', default: 'DEFAULT_MODELS', description: '可选项，每项为 `{ id, name, description?, family?, tag?, contextWindow?, latency?, icon? }`。`DEFAULT_MODELS` 只是中性的示例数据。' },
    { name: 'value', type: 'string', description: '当前选中的模型 id，用于受控模式。' },
    { name: 'defaultValue', type: 'string', description: '非受控模式下的初始 id，默认为第一个模型。' },
    { name: 'onChange', type: '(id: string) => void', description: '以所选模型的 id 调用。' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: '菜单与按钮的哪一侧边缘对齐。' },
    { name: 'compact', type: 'boolean', default: 'false', description: '更小的按钮，不显示标签。' },
  ],
  PromptComposer: [
    { name: 'value', type: 'string', required: true, description: '输入框中的文字。输入框始终是受控的。' },
    { name: 'onChange', type: '(value: string) => void', required: true, description: '每次编辑都会以新文字调用。' },
    { name: 'onSubmit', type: '() => void', required: true, description: '由发送按钮和 Enter 触发。Shift+Enter 插入换行；文字为空白或 `isStreaming` 为 true 时，Enter 不会触发。' },
    { name: 'onStop', type: '() => void', description: '由停止按钮触发；`isStreaming` 为 true 时，它会取代发送按钮。' },
    { name: 'isStreaming', type: 'boolean', default: 'false', description: '把发送按钮换成停止按钮，并把提示文字改为“Generating”。' },
    { name: 'placeholder', type: 'string', description: '占位文字。默认值为“Ask anything, or type / for commands…”。' },
    { name: 'modes', type: 'ComposerModes', required: true, description: '三个模式标签的状态：`{ deepSearch, think, web }`。' },
    { name: 'onModesChange', type: '(next: ComposerModes) => void', required: true, description: '切换某个标签时，以完整的 modes 对象调用。' },
    { name: 'attachments', type: 'ComposerAttachment[]', description: '显示在输入框上方的附件标签，每项为 `{ id, name, kind, size }`。' },
    { name: 'onAddAttachment', type: '() => void', description: '渲染“Attach file”按钮，点击时调用。打开文件选择器由你负责。' },
    { name: 'onRemoveAttachment', type: '(id: string) => void', description: '在每个附件标签上渲染删除按钮。' },
    { name: 'onVoiceTrigger', type: '() => void', description: '输入框为空时，用“Voice”按钮取代发送按钮。' },
    { name: 'compact', type: 'boolean', default: 'false', description: '单行输入框，内边距更紧凑。' },
  ],
  PromptStarterGrid: [
    { name: 'starters', type: 'PromptStarter[]', default: 'DEFAULT_STARTERS', description: '起点列表，每项为 `{ id, title, prompt, tag?, icon? }`。`DEFAULT_STARTERS` 只是中性的示例数据。' },
    { name: 'onSelect', type: '(starter: PromptStarter) => void', required: true, description: '以被点击的起点调用。通常是把它的 `prompt` 放进输入框。' },
    { name: 'variant', type: "'cards' | 'pills'", default: "'cards'", description: '卡片显示标签、标题和两行提示词预览；胶囊只显示图标和标题。' },
  ],
  SourceCitations: [
    { name: 'sources', type: 'CitationSource[]', required: true, description: '来源列表，每项为 `{ id, title, url, domain?, snippet? }`。没有 `domain` 时显示 URL 的主机名（去掉 `www.`）。' },
    { name: 'defaultExpanded', type: 'boolean', default: 'false', description: '初始即展开来源卡片。没有受控模式。' },
  ],
  StreamingText: [
    { name: 'text', type: 'string', required: true, description: '目前已有的文本。换行与连续空格都会保留。' },
    { name: 'streaming', type: 'boolean', default: 'false', description: '还有更多文本到来时，在末尾显示光标。' },
  ],
  ThinkingAccordion: [
    { name: 'status', type: "'thinking' | 'done'", required: true, description: '`thinking` 显示闪动的标签，并把最后一步标为进行中；`done` 显示完成后的标签。' },
    { name: 'durationSeconds', type: 'number | null', required: true, description: '完成标签使用的耗时（秒）。`null` 表示未知，此时标签不带时间。' },
    { name: 'steps', type: 'ThinkingStep[]', required: true, description: '推理步骤，每项为 `{ id, label, detail? }`。' },
    { name: 'open', type: 'boolean', description: '步骤是否展开，用于受控模式。' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: '非受控模式下的初始状态。' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: '点击头部时调用。' },
    { name: 'thinkingLabel', type: 'ReactNode', default: "'Thinking and verifying steps…'", description: '替换 `status` 为 `thinking` 时显示的标签。' },
    { name: 'formatDoneLabel', type: '(seconds: number | null) => ReactNode', description: '替换完成标签。接收秒数，未知时为 `null`。默认给出“Thought”或“Thought for 12s”。' },
  ],
  ToolCallCard: [
    { name: 'tool', type: 'ToolCallData', required: true, description: '这次调用：`{ id, name, description?, status, kind?, icon?, durationMs?, input?, output? }`。`status` 取 `running`、`success` 或 `error`。' },
    { name: 'open', type: 'boolean', description: '详情是否展开，用于受控模式。' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: '非受控模式下的初始状态。' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: '点击头部时调用。' },
    { name: 'labels', type: 'Partial<ToolCallLabels>', description: '覆盖状态与分区标签：`running`、`done`、`error`、`output`、`input`。省略的键保留英文默认值。' },
  ],
  VoiceWave: [
    { name: 'state', type: "'idle' | 'listening' | 'thinking' | 'speaking'", required: true, description: '决定状态文字、图标和音柱动画。' },
    { name: 'muted', type: 'boolean', default: 'false', description: '显示静音外观和文字“Microphone muted”，并让音柱停止跳动。' },
    { name: 'onToggleMute', type: '() => void', description: '渲染静音按钮，点击时调用。`muted` 状态由你维护。' },
    { name: 'onEnd', type: '() => void', description: '渲染 End 按钮，点击时调用。' },
    { name: 'level', type: 'number', default: '1', description: '0 到 1 的电平，在活动时缩放音柱高度。超出范围的值会被截断。' },
    { name: 'labels', type: 'Partial<Record<VoiceState, string>>', description: '按状态覆盖状态文字。静音时的文字不在其中。' },
  ],
}
