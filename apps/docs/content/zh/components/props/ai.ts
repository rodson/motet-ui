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
    { name: 'role', type: "'user' | 'assistant'", required: true, description: '用户消息是靠右的气泡，只显示其中的文本与文件分段；助手消息显示全部分段，并带复制操作；除非传入 `avatar`，否则不显示头像。' },
    { name: 'parts', type: 'ChatMessagePart[]', description: '消息正文：一个有序的分段列表，每段是 `{ type: \'text\', text }`、`{ type: \'process\', status, durationSeconds?, steps }`、`{ type: \'sources\', sources }` 或 `{ type: \'file\', mediaType, filename?, url? }`。`process` 分段渲染成 `ProcessTimeline`；`file` 分段绘制与 composer 相同的彩色类型图标和截断文件名（缺省用 `mediaType`），本地 `data:image/*` 显示缩略图，远程 `url` 不加载。' },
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
  ModelSelector: [
    { name: 'models', type: 'AIModelOption[]', default: 'DEFAULT_MODELS', description: '可选项，每项为 `{ id, name, description?, family?, tag?, contextWindow?, latency?, icon?, disabled? }`。`disabled` 项仍显示在列表中，但不能被选中，键盘导航也会跳过；“N available”计数不含它们。`DEFAULT_MODELS` 只是中性的示例数据。' },
    { name: 'value', type: 'string', description: '当前选中的模型 id，用于受控模式。' },
    { name: 'defaultValue', type: 'string', description: '非受控模式下的初始 id，默认为第一个模型。' },
    { name: 'onChange', type: '(id: string) => void', description: '以所选模型的 id 调用。' },
    { name: 'align', type: "'left' | 'right'", default: "'left'", description: '菜单与按钮的哪一侧边缘对齐。' },
    { name: 'compact', type: 'boolean', default: 'false', description: '更小的按钮，不显示标签。' },
    { name: 'itemLayout', type: "'detailed' | 'name-only'", default: "'detailed'", description: '选项行的布局：完整显示图标、说明与标签，或只显示模型名称并在选中行加勾。仅名称的菜单更窄，列表较长时可滚动。' },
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
    { name: 'onSubmit', type: '() => void', required: true, description: '由发送按钮和 Enter 触发。Shift+Enter 插入换行；文字为空白、`isStreaming` 为 true 或 `canSubmit` 为 false 时，Enter 不会触发。' },
    { name: 'onStop', type: '() => void', description: '由停止按钮触发；`isStreaming` 为 true 时，它会取代发送按钮。' },
    { name: 'isStreaming', type: 'boolean', default: 'false', description: '把发送按钮换成停止按钮。' },
    { name: 'placeholder', type: 'string', description: '占位文字，只是提示：输入框的无障碍名称始终是 “Message”。' },
    { name: 'modes', type: 'ComposerModes', description: '两个模式标签的状态：`{ think, web }`。只有同时传入 `onModesChange` 时才会渲染标签。' },
    { name: 'onModesChange', type: '(next: ComposerModes) => void', description: '切换某个标签时，以完整的 modes 对象调用。不传则不渲染任何标签。' },
    { name: 'models', type: 'AIModelOption[]', description: '与 `onModelChange` 同时给出时，用这些选项渲染 `ModelSelector`；内置选择器默认紧凑、只显示名称。空数组显示带 `noModelsLabel` 的禁用按钮，非空但没有可用项时自动禁用触发器。列表和哪些选项 `disabled` 都由宿主决定。' },
    { name: 'model', type: 'string', description: '受控选择器当前选中的模型 id。' },
    { name: 'onModelChange', type: '(id: string) => void', description: '以所选模型的 id 调用。不传则不渲染选择器。' },
    { name: 'disabledModes', type: 'Partial<Record<keyof ComposerModes, boolean>>', description: '按键禁用某个模式 chip，并阻止它上报切换。' },
    { name: 'noModelsLabel', type: 'string', default: "'No models configured'", description: '`models` 为空数组时禁用按钮上的文案，也是唯一可本地化的控件文案。' },
    { name: 'canSubmit', type: 'boolean', default: 'true', description: '由宿主决定的发送开关。为 false 时发送按钮禁用、Enter 不触发，但输入框和 chip 仍可使用。' },
    { name: 'attachments', type: 'ComposerAttachment[]', description: '宿主已选好的附件列表：`{ id, name, size?, mediaType?, url? }`。与 `onAttach` 同时给出时才渲染回形针按钮、隐藏的文件输入框和附件区；缺一都不渲染。带 `data:image/*` `url` 的图片在上方显示 64px 缩略图，其余附件在下方渲染带彩色类型图标（`data-mt-file-kind`）的 chip：宽度上限 240px、长名截断（完整名在 `title`）。库只加载本地 `data:image/*` URL。`size` 保留在数据类型里供宿主使用但不显示。列表与文件读取都由宿主自己负责。' },
    { name: 'onAttach', type: '(files: File[]) => void', description: '通过回形针按钮选中文件时以这些文件调用。与 `attachments` 同时给出时显示回形针按钮与隐藏的 `<input type="file" multiple>`。组件不保存列表也不读取文件内容，请在此回调里更新你的 `attachments`。' },
    { name: 'onRemoveAttachment', type: '(id: string) => void', description: '给出后，每个附件 chip 会带一个移除按钮，点击时以附件 id 调用。请从你自己的列表里过滤掉该文件。' },
    { name: 'accept', type: 'string', description: '透传给隐藏文件输入框的可接受文件类型，例如 `image/*,.pdf`。仅在附件控件渲染时生效。' },
    { name: 'toolbar', type: 'ReactNode', description: '可选插槽，渲染在 chip 与选择器之后，用于再放一个你自己的控件；声明式 props 覆盖不到的东西仍可放这里。' },
  ],
  PromptStarterGrid: [
    { name: 'starters', type: 'PromptStarter[]', default: 'DEFAULT_STARTERS', description: '起点列表，每项为 `{ id, title, prompt, tag?, icon? }`。`DEFAULT_STARTERS` 只是中性的示例数据。' },
    { name: 'onSelect', type: '(starter: PromptStarter) => void', required: true, description: '以被点击的起点调用。通常是把它的 `prompt` 放进输入框。' },
    { name: 'variant', type: "'cards' | 'pills'", default: "'cards'", description: '卡片显示标签、标题和两行提示词预览；胶囊只显示图标和标题。' },
  ],
}
