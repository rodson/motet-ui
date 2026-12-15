import type { PropDoc } from '@/components/docs/props-table'

/**
 * AI 组件属性（中文）。名称、类型、默认值与 `required` 必须与 en 模块以及
 * `packages/motet-ui/src/components/ai/*.tsx` 一致，由
 * `tests/props-sources.test.tsx` 校验；只有描述是文字。
 * `DEFAULT_STARTERS` 没有独立页面，属性写在 PromptStarterGrid 页内。
 */
export const PROPS: Record<string, PropDoc[]> = {
  ChatMessage: [
    { name: 'id', type: 'string', required: true, description: '消息的标识，会作为 `data-message-id` 渲染在根元素上。' },
    { name: 'role', type: "'user' | 'assistant'", required: true, description: '用户消息是靠右的气泡，只显示其中的文本分段；助手消息显示全部分段，并带复制操作；除非传入 `avatar`，否则不显示头像。' },
    { name: 'parts', type: 'ChatMessagePart[]', description: '消息正文：一个有序的分段列表，每段是 `{ type: \'text\', text }` 或 `{ type: \'process\', status, durationSeconds?, steps }`。`process` 分段渲染成 `ProcessTimeline`。' },
    { name: 'content', type: 'string', description: '单个文本分段的简写。给了 `parts` 时会被忽略。' },
    { name: 'modelName', type: 'string', description: '显示在助手消息上方的名称。`timestamp` 只会与它一起显示。' },
    { name: 'timestamp', type: 'string', description: '显示在 `modelName` 旁的小号等宽文字。' },
    { name: 'streaming', type: 'boolean', default: 'false', description: '在最后一个文本分段的末尾追加光标，把 `process` 分段强制显示为进行中，并在变为 false 之前不显示复制操作。' },
    { name: 'avatar', type: 'ReactNode', description: '把该节点渲染为助手头像。默认没有头像。' },
    { name: 'renderText', type: '(part: TextPart) => ReactNode', description: '渲染文本分段。助手文本默认按 GFM Markdown 渲染，围栏代码块交给 `CodeBlock`；用户文本按纯文本渲染，保留换行。传入它会同时接管两种角色。' },
    { name: 'onCopy', type: '() => void', description: '每次复制成功后调用。' },
    { name: 'onCopyError', type: '(error: unknown) => void', description: '剪贴板不可用或写入被拒绝时调用。' },
    { name: 'processLabels', type: '{ running?: ReactNode formatDone?: (info: { durationSeconds: number | null; stepCount: number }) => ReactNode }', description: '覆盖每个过程分段的标签。省略的键保留英文默认值。' },
    { name: 'renderStepDetail', type: '(step: ProcessStep) => ReactNode', description: '转发给每个过程分段时间线的 `renderDetail`。不设置时步骤主体为纯文本。' },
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
  ProcessTimeline: [
    { name: 'status', type: "'running' | 'done'", required: true, description: '`running` 显示闪动的标签并保持展开；`done` 显示完成后的标签并收起过程块，读者手动切换过则保持原样。' },
    { name: 'durationSeconds', type: 'number | null', required: true, description: '完成标签使用的耗时（秒）。`null` 表示未知，此时标签不带时间。' },
    { name: 'steps', type: 'ProcessStep[]', required: true, description: '步骤，每项为 `{ id, kind, label, detail?, status? }`。`kind` 取 `thinking`、`search`、`open`、`command`、`tool` 或 `note`；`status` 取 `running`、`done` 或 `error`。' },
    { name: 'open', type: 'boolean', description: '步骤是否展开，用于受控模式。' },
    { name: 'defaultOpen', type: 'boolean', description: '非受控模式下的初始状态。`status` 为 `running` 时展开，为 `done` 时收起。' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: '点击头部时调用。' },
    { name: 'runningLabel', type: 'ReactNode', default: "'Working…'", description: '替换 `status` 为 `running` 时显示的标签。' },
    { name: 'formatDoneLabel', type: '(info: { durationSeconds: number | null; stepCount: number }) => ReactNode', description: '替换完成标签。接收秒数（未知时为 `null`）和步骤数。默认给出“Done”或“Worked for 47s”。' },
    { name: 'renderDetail', type: '(step: ProcessStep) => ReactNode', description: '渲染步骤的 `detail` 主体。返回空值时保留纯文本主体，包括换行与颜色，适合 JSON 或错误文本。' },
  ],
  PromptComposer: [
    { name: 'value', type: 'string', required: true, description: '输入框中的文字。输入框始终是受控的。' },
    { name: 'onChange', type: '(value: string) => void', required: true, description: '每次编辑都会以新文字调用。' },
    { name: 'onSubmit', type: '() => void', required: true, description: '由发送按钮和 Enter 触发。Shift+Enter 插入换行；文字为空白或 `isStreaming` 为 true 时，Enter 不会触发。' },
    { name: 'onStop', type: '() => void', description: '由停止按钮触发；`isStreaming` 为 true 时，它会取代发送按钮。' },
    { name: 'isStreaming', type: 'boolean', default: 'false', description: '把发送按钮换成停止按钮。' },
    { name: 'placeholder', type: 'string', description: '占位文字，只是提示：输入框的无障碍名称始终是 “Message”。' },
    { name: 'modes', type: 'ComposerModes', description: '两个模式标签的状态：`{ think, web }`。只有同时传入 `onModesChange` 时才会渲染标签。' },
    { name: 'onModesChange', type: '(next: ComposerModes) => void', description: '切换某个标签时，以完整的 modes 对象调用。不传则不渲染任何标签。' },
    { name: 'toolbar', type: 'ReactNode', description: '渲染在底部工具栏、模式标签之后，可放选择器或其他你自己的控件。' },
  ],
  PromptStarterGrid: [
    { name: 'starters', type: 'PromptStarter[]', default: 'DEFAULT_STARTERS', description: '起点列表，每项为 `{ id, title, prompt, tag?, icon? }`。`DEFAULT_STARTERS` 只是中性的示例数据。' },
    { name: 'onSelect', type: '(starter: PromptStarter) => void', required: true, description: '以被点击的起点调用。通常是把它的 `prompt` 放进输入框。' },
    { name: 'variant', type: "'cards' | 'pills'", default: "'cards'", description: '卡片显示标签、标题和两行提示词预览；胶囊只显示图标和标题。' },
  ],
}
