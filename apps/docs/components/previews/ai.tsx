'use client'

/**
 * Live examples for the AI component pages. One client module: nearly every
 * example holds state, which an MDX page (a server component) cannot pass in.
 *
 * Prose and sample data follow the page locale. On zh, the examples use the
 * library's label overrides where it has them (`ThinkingAccordion`,
 * `ChatMessage.reasoningLabels`, `ToolCallCard.labels`, `VoiceWave.labels`),
 * so the labels are Chinese; on en they use the defaults, so the defaults stay
 * documented. Code, prop values and the library's fixed labels (button names
 * such as "Copy") stay English.
 *
 * Timers: every `setInterval`/`setTimeout` here is created in an effect and
 * cleared in its cleanup, so nothing runs after unmount or during export.
 */

import { Bell, FileText, MessageSquarePlus, Moon, Sun, Trash2 } from 'lucide-react'
import {
  Button,
  ChatMessage,
  CodeBlock,
  CommandPalette,
  InlineCitation,
  ModelSelector,
  PromptComposer,
  PromptStarterGrid,
  ProcessTimeline,
  SegmentedControl,
  SourceCitations,
  StreamingCursor,
  StreamingText,
  ThinkingAccordion,
  ToolCallCard,
  Typography,
  VoiceWave,
  DEFAULT_MODELS,
  DEFAULT_STARTERS,
  type AIModelOption,
  type ChatMessagePart,
  type CitationSource,
  type CommandItem,
  type ComposerAttachment,
  type ComposerModes,
  type PromptStarter,
  type ProcessStep,
  type ToolCallData,
  type VoiceState,
} from 'motet-ui'
import { useEffect, useRef, useState } from 'react'
import { useDocsLang, type DocsLang } from '@/components/docs/strings'

/** Picks the string for the page locale. */
function useText<T>(text: Record<DocsLang, T>): T {
  return text[useDocsLang()]
}

const col = 'flex w-full max-w-xl flex-col gap-4'

/**
 * Reveals `text` a few characters at a time. Returns what is visible so far,
 * whether it is still arriving, and a restart. The interval lives only while
 * the text is arriving.
 */
function useReveal(text: string, { step = 2, ms = 45 }: { step?: number; ms?: number } = {}) {
  const [count, setCount] = useState(0)
  const [run, setRun] = useState(0)
  const done = count >= text.length
  useEffect(() => {
    if (done) return
    const id = setInterval(() => setCount((c) => Math.min(c + step, text.length)), ms)
    return () => clearInterval(id)
  }, [done, run, step, ms, text.length])
  return {
    shown: text.slice(0, count),
    streaming: !done,
    restart: () => {
      setCount(0)
      setRun((r) => r + 1)
    },
  }
}

/* ------------------------------------------------------------------------ */
/* Shared sample data                                                        */
/* ------------------------------------------------------------------------ */

const SOURCES: Record<DocsLang, CitationSource[]> = {
  en: [
    { id: 's1', title: 'Message parts', url: 'https://example.org/docs/message-parts', snippet: 'A message is a list of typed parts rather than one string.' },
    { id: 's2', title: 'Streaming responses', url: 'https://docs.example.com/guides/streaming', snippet: 'Append tokens as they arrive and mark the last text part as streaming.' },
    { id: 's3', title: 'Showing tool calls', url: 'https://example.net/blog/tool-calls', snippet: 'Surface the arguments and the result next to the answer.' },
  ],
  zh: [
    { id: 's1', title: '消息分段', url: 'https://example.org/docs/message-parts', snippet: '一条消息是由多个带类型的分段组成的列表，而不是单个字符串。' },
    { id: 's2', title: '流式响应', url: 'https://docs.example.com/guides/streaming', snippet: '收到 token 就追加，并把最后一个文本分段标记为流式。' },
    { id: 's3', title: '展示工具调用', url: 'https://example.net/blog/tool-calls', snippet: '把参数和结果显示在回答旁边。' },
  ],
}

const ZH_TOOL_LABELS = { running: '运行中', done: '完成', error: '出错', output: '输出', input: '参数' }
const zhDone = (seconds: number | null) => (seconds === null ? '已思考' : `已思考 ${seconds} 秒`)
const ZH_THINKING = '正在思考并核对步骤…'

/* ------------------------------------------------------------------------ */
/* ChatMessage                                                               */
/* ------------------------------------------------------------------------ */

export function ChatMessageDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      ask: 'How do I show a streamed reply with its reasoning and sources?',
      model: 'Balanced',
      step1: 'Find the message component',
      detail1: 'ChatMessage takes typed parts instead of one string.',
      step2: 'Check how each part renders',
      answer:
        'Pass the turn to ChatMessage as parts. Reasoning, tool calls, code and sources each have their own part type, and the text part is where the streaming cursor goes.',
      toolDesc: 'ChatMessage parts',
      regenerated: (n: number) => `Regenerated ${n} time${n === 1 ? '' : 's'}.`,
    },
    zh: {
      ask: '怎样把流式回复连同推理过程和来源一起展示出来？',
      model: 'Balanced',
      step1: '找到消息组件',
      detail1: 'ChatMessage 接收带类型的分段，而不是单个字符串。',
      step2: '查看每种分段如何渲染',
      answer:
        '把这一轮对话以 parts 传给 ChatMessage。推理、工具调用、代码和来源各有对应的分段类型，流式光标出现在文本分段末尾。',
      toolDesc: 'ChatMessage 分段',
      regenerated: (n: number) => `已重新生成 ${n} 次。`,
    },
  })
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [regenerated, setRegenerated] = useState(0)
  const parts: ChatMessagePart[] = [
    {
      type: 'reasoning',
      status: 'done',
      durationSeconds: 4,
      steps: [
        { id: 'r1', label: t.step1, detail: t.detail1 },
        { id: 'r2', label: t.step2 },
      ],
    },
    { type: 'text', text: t.answer },
    {
      type: 'tool',
      tool: {
        id: 't1',
        name: 'search_docs',
        description: t.toolDesc,
        status: 'success',
        kind: 'search',
        durationMs: 420,
        input: '{ "query": "ChatMessage parts" }',
        output: '3 results',
      },
    },
    {
      type: 'code',
      language: 'tsx',
      filename: 'reply.tsx',
      code: "export function Reply({ message }: { message: ChatMessageProps }) {\n  return <ChatMessage {...message} />\n}",
    },
    { type: 'sources', sources: SOURCES[lang] },
  ]
  return (
    <div className={col}>
      <ChatMessage id="u1" role="user" content={t.ask} />
      <ChatMessage
        id="a1"
        role="assistant"
        modelName={t.model}
        timestamp="10:42"
        parts={parts}
        vote={vote}
        onVoteChange={setVote}
        onRegenerate={() => setRegenerated((n) => n + 1)}
        reasoningLabels={lang === 'zh' ? { thinking: ZH_THINKING, formatDone: zhDone } : undefined}
      />
      <Typography variant="caption" aria-live="polite">
        {regenerated > 0 ? t.regenerated(regenerated) : ''}
      </Typography>
    </div>
  )
}

export function ChatMessageStreamingDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      text: 'While the reply is arriving, the message shows a cursor after the last text part and holds back the actions, code and sources until it is done.',
      replay: 'Replay',
      step: 'Reading the question',
    },
    zh: {
      text: '回复到达期间，消息会在最后一个文本分段后显示光标，并暂不显示操作按钮、代码和来源，直到完成。',
      replay: '重播',
      step: '阅读问题',
    },
  })
  const { shown, streaming, restart } = useReveal(t.text, { step: 3, ms: 50 })
  return (
    <div className={col}>
      <ChatMessage
        id="a2"
        role="assistant"
        modelName="Balanced"
        streaming={streaming}
        onRegenerate={() => {}}
        parts={[
          { type: 'reasoning', status: streaming ? 'thinking' : 'done', durationSeconds: 2, steps: [{ id: 's', label: t.step }] },
          { type: 'text', text: shown },
        ]}
        reasoningLabels={lang === 'zh' ? { thinking: ZH_THINKING, formatDone: zhDone } : undefined}
      />
      <div>
        <Button size="sm" variant="outline" onClick={restart}>
          {t.replay}
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* CodeBlock                                                                 */
/* ------------------------------------------------------------------------ */

const SAMPLE_CODE = `export function useStreamingReply(prompt: string) {
  const [text, setText] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    // Append each chunk as it arrives.
    streamReply(prompt, controller.signal, (chunk) => setText((t) => t + chunk))
    return () => controller.abort()
  }, [prompt])
  return text
}`

export function CodeBlockDemo() {
  const t = useText({
    en: { copied: 'Copied to the clipboard.', failed: 'Clipboard unavailable.', idle: 'Use Copy to put the code on your clipboard.' },
    zh: { copied: '已复制到剪贴板。', failed: '剪贴板不可用。', idle: '点击 Copy 把代码放入剪贴板。' },
  })
  const [status, setStatus] = useState(t.idle)
  return (
    <div className={col}>
      <CodeBlock
        language="tsx"
        filename="use-streaming-reply.ts"
        code={SAMPLE_CODE}
        onCopy={() => setStatus(t.copied)}
        onCopyError={() => setStatus(t.failed)}
      />
      <Typography variant="caption" aria-live="polite" data-testid="code-status">
        {status}
      </Typography>
    </div>
  )
}

export function CodeBlockRunnable() {
  const t = useText({
    en: { running: 'Running tests…', passed: '3 passed' },
    zh: { running: '正在运行测试…', passed: '3 passed（3 项通过）' },
  })
  const [output, setOutput] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState<{ exitCode?: number; durationMs?: number } | undefined>()
  const [running, setRunning] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => {
      setOutput(t.passed)
      setStatus({ exitCode: 0, durationMs: 812 })
    }, 800)
    return () => clearTimeout(id)
  }, [running, t.passed])
  return (
    <div className={col}>
      <CodeBlock
        language="bash"
        code={'pnpm test --filter chat'}
        runnable
        onRun={() => {
          setStatus(undefined)
          setOutput(t.running)
          setRunning((n) => n + 1)
        }}
        runOutput={output}
        runStatus={status}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* CommandPalette                                                            */
/* ------------------------------------------------------------------------ */

export function CommandPaletteDemo() {
  const t = useText({
    en: {
      open: 'Open command palette',
      idle: 'Nothing run yet.',
      ran: (label: string) => `Ran: ${label}`,
      placeholder: 'Search commands…',
      empty: 'No results found',
      newChat: 'New chat',
      clear: 'Clear conversation',
      exp: 'Export as Markdown',
      light: 'Switch to light theme',
      dark: 'Switch to dark theme',
      chat: 'Chat',
      appearance: 'Appearance',
      notif: 'Mute notifications',
      settings: 'Settings',
    },
    zh: {
      open: '打开命令面板',
      idle: '尚未执行任何命令。',
      ran: (label: string) => `已执行：${label}`,
      placeholder: '搜索命令…',
      empty: '没有找到结果',
      newChat: '新建对话',
      clear: '清空对话',
      exp: '导出为 Markdown',
      light: '切换到浅色主题',
      dark: '切换到深色主题',
      chat: '对话',
      appearance: '外观',
      notif: '静音通知',
      settings: '设置',
    },
  })
  const lang = useDocsLang()
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState<string | null>(null)
  const ic = 'h-4 w-4'
  const run = (label: string) => () => setLast(label)
  const items: CommandItem[] = [
    { id: 'new', group: t.chat, label: t.newChat, hint: 'N', icon: <MessageSquarePlus className={ic} />, onSelect: run(t.newChat) },
    { id: 'clear', group: t.chat, label: t.clear, icon: <Trash2 className={ic} />, onSelect: run(t.clear) },
    { id: 'export', group: t.chat, label: t.exp, icon: <FileText className={ic} />, onSelect: run(t.exp) },
    { id: 'light', group: t.appearance, label: t.light, icon: <Sun className={ic} />, onSelect: run(t.light) },
    { id: 'dark', group: t.appearance, label: t.dark, icon: <Moon className={ic} />, onSelect: run(t.dark) },
    { id: 'mute', group: t.settings, label: t.notif, icon: <Bell className={ic} />, onSelect: run(t.notif) },
  ]
  return (
    <div className="flex flex-col items-center gap-3">
            <Button variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {t.open}
      </Button>
      <Typography variant="caption" role="status">
        {last ? t.ran(last) : t.idle}
      </Typography>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        items={items}
        placeholder={t.placeholder}
        emptyText={lang === 'zh' ? t.empty : undefined}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* ModelSelector                                                             */
/* ------------------------------------------------------------------------ */

const ZH_MODEL_TEXT: Record<string, string> = {
  'deep-reasoning': '面向复杂分析、架构设计和数学的多步规划',
  balanced: '均衡的通用模型，适合写作、视觉和长上下文',
  compute: '为代码和结构化输出调优的高效推理',
  fast: '低延迟响应，适合搜索、编辑和日常任务',
}

function useModels(): AIModelOption[] {
  const lang = useDocsLang()
  return lang === 'zh'
    ? DEFAULT_MODELS.map((m) => ({ ...m, description: ZH_MODEL_TEXT[m.id] ?? m.description }))
    : DEFAULT_MODELS
}

export function ModelSelectorDemo() {
  const t = useText({ en: { selected: 'Selected id:' }, zh: { selected: '当前 id：' } })
  const models = useModels()
  const [value, setValue] = useState('deep-reasoning')
  return (
    <div className="flex flex-col items-center gap-3">
      <ModelSelector models={models} value={value} onChange={setValue} />
      <Typography variant="caption">
        {t.selected} <span data-testid="model-value">{value}</span>
      </Typography>
    </div>
  )
}

export function ModelSelectorVariants() {
  const models = useModels()
  const custom: AIModelOption[] = [
    { id: 'small', name: 'Small', tag: 'Cheap', icon: 'fast' },
    { id: 'large', name: 'Large', tag: 'Accurate', icon: 'reasoning' },
  ]
  // The name-only layout also shows a disabled option: it stays in the list,
  // is skipped by the keyboard and is left out of the "available" count.
  const gated: AIModelOption[] = models.map((model, index) =>
    index === 2 ? { ...model, disabled: true } : model,
  )
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ModelSelector models={models} defaultValue="fast" compact />
      <ModelSelector models={models} defaultValue="balanced" align="right" />
      <ModelSelector models={custom} />
      <ModelSelector models={gated} defaultValue="fast" itemLayout="name-only" />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* PromptComposer                                                            */
/* ------------------------------------------------------------------------ */

/** A host-owned picker for the composer's `toolbar` slot. */
const COMPOSER_MODELS: AIModelOption[] = [
  { id: 'fast', name: 'Fast' },
  { id: 'balanced', name: 'Balanced' },
  { id: 'deep', name: 'Deep' },
]

export function PromptComposerDemo() {
  const t = useText({
    en: { placeholder: 'Ask anything, or type / for commands…', sent: 'Sent', none: 'Nothing sent yet.', hide: 'Hide search', show: 'Show search' },
    zh: { placeholder: '随便问点什么，或输入 / 查看命令…', sent: '已发送', none: '尚未发送任何内容。', hide: '隐藏搜索', show: '显示搜索' },
  })
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ deepSearch: false, think: false, web: false })
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([])
  const [streaming, setStreaming] = useState(false)
  const [sent, setSent] = useState<string[]>([])
  const [hideSearch, setHideSearch] = useState(false)
  const [model, setModel] = useState('fast')
  const counter = useRef(0)

  // The scripted reply finishes by itself; Stop cuts it short. The timer
  // exists only while streaming.
  useEffect(() => {
    if (!streaming) return
    const id = setTimeout(() => setStreaming(false), 2500)
    return () => clearTimeout(id)
  }, [streaming])

  return (
    <div className={col}>
      <PromptComposer
        value={value}
        onChange={setValue}
        placeholder={t.placeholder}
        modes={modes}
        onModesChange={setModes}
        attachments={attachments}
        onAddAttachment={() => {
          counter.current += 1
          setAttachments((a) => [...a, { id: `f${counter.current}`, name: `notes-${counter.current}.pdf`, kind: 'file', size: '84 KB' }])
        }}
        onRemoveAttachment={(id) => setAttachments((a) => a.filter((x) => x.id !== id))}
        isStreaming={streaming}
        disabledModes={{ web: streaming }}
        visibleModes={hideSearch ? { web: false } : undefined}
        toolbar={
          <>
            <ModelSelector
              models={COMPOSER_MODELS}
              value={model}
              onChange={setModel}
              itemLayout="name-only"
              compact
            />
            <button
              type="button"
              aria-pressed={hideSearch}
              onClick={() => setHideSearch((v) => !v)}
              className="inline-flex h-8 items-center rounded-full border border-[var(--mt-border-default)] px-3 text-xs text-[var(--mt-text-secondary)] transition-colors hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            >
              {hideSearch ? t.show : t.hide}
            </button>
          </>
        }
        onSubmit={() => {
          setSent((s) => [...s, value.trim()])
          setValue('')
          setStreaming(true)
        }}
        onStop={() => setStreaming(false)}
      />
      <div className="text-xs text-[var(--mt-text-tertiary)]">
        <div className="mb-1 font-mono uppercase tracking-wider">{t.sent}</div>
        {sent.length === 0 ? (
          <p>{t.none}</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {sent.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* PromptStarterGrid                                                         */
/* ------------------------------------------------------------------------ */

const ZH_STARTERS: PromptStarter[] = [
  { id: 'review', title: '评审聊天界面', prompt: '评审聊天界面的布局，并就输入框、消息间距和空状态给出改进建议。', tag: '设计', icon: 'design' },
  { id: 'hook', title: '编写流式 Hook', prompt: '用 TypeScript 写一个 React Hook，把推理增量与回答 token 分开，并支持用 AbortController 取消。', tag: '工程', icon: 'code' },
  { id: 'research', title: '总结近期研究', prompt: '搜索网络并总结检索增强生成的近期研究，并为每个来源附上引用。', tag: '研究', icon: 'research' },
  { id: 'onboarding', title: '规划新手引导', prompt: '为 AI 助手设计一个极简的新手引导流程，让新用户在几秒内找到主要功能。', tag: '产品', icon: 'compare' },
]

function usePicked() {
  const t = useText({ en: { none: 'Pick a starter to see its prompt.' }, zh: { none: '选择一个起点，查看它的提示词。' } })
  const [picked, setPicked] = useState<PromptStarter | null>(null)
  return {
    picked,
    setPicked,
    note: (
      <Typography variant="caption" aria-live="polite" data-testid="starter-prompt">
        {picked ? picked.prompt : t.none}
      </Typography>
    ),
  }
}

export function PromptStarterGridDemo() {
  const lang = useDocsLang()
  const { setPicked, note } = usePicked()
  return (
    <div className={col}>
      <PromptStarterGrid starters={lang === 'zh' ? ZH_STARTERS : DEFAULT_STARTERS} onSelect={setPicked} />
      {note}
    </div>
  )
}

export function PromptStarterPills() {
  const lang = useDocsLang()
  const { setPicked, note } = usePicked()
  return (
    <div className={col}>
      <PromptStarterGrid
        variant="pills"
        starters={lang === 'zh' ? ZH_STARTERS : DEFAULT_STARTERS}
        onSelect={setPicked}
      />
      {note}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* SourceCitations and InlineCitation                                        */
/* ------------------------------------------------------------------------ */

export function SourceCitationsDemo() {
  const lang = useDocsLang()
  return (
    <div className={col}>
      <SourceCitations sources={SOURCES[lang]} />
    </div>
  )
}

export function InlineCitationDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      a: 'Messages are lists of typed parts',
      b: 'text is appended while it streams',
      c: 'and tool calls show their arguments.',
      none: 'Select a citation to see its source.',
    },
    zh: {
      a: '消息是带类型的分段列表',
      b: '文本在流式期间持续追加',
      c: '工具调用会展示它的参数。',
      none: '选择一个引用，查看它的来源。',
    },
  })
  const sources = SOURCES[lang]
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div className={col}>
      <p className="m-0 text-sm leading-relaxed text-[var(--mt-text-primary)]">
        {t.a}
        <InlineCitation index={1} onClick={() => setPicked(0)} />, {t.b}
        <InlineCitation index={2} onClick={() => setPicked(1)} /> {t.c}
        <InlineCitation index={3} onClick={() => setPicked(2)} />
      </p>
      <Typography variant="caption" aria-live="polite" data-testid="inline-source">
        {picked === null ? t.none : sources[picked].title}
      </Typography>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* StreamingText and StreamingCursor                                         */
/* ------------------------------------------------------------------------ */

export function StreamingTextDemo() {
  const t = useText({
    en: {
      text: 'Streaming text is just a string that grows. The component renders it with line breaks kept and, while more is on the way, a blinking cursor at the end.',
      restart: 'Restart',
    },
    zh: {
      text: '流式文本其实就是一个不断变长的字符串。组件会保留换行来渲染它，并在还有内容到来时于末尾显示闪烁的光标。',
      restart: '重新开始',
    },
  })
  const { shown, streaming, restart } = useReveal(t.text)
  return (
    <div className={col}>
      <StreamingText
        text={shown}
        streaming={streaming}
        data-testid="streaming-text"
        className="min-h-[4.5rem] text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]"
      />
      <div>
        <Button size="sm" variant="outline" onClick={restart}>
          {t.restart}
        </Button>
      </div>
    </div>
  )
}

export function StreamingCursorDemo() {
  const t = useText({ en: { text: 'A cursor you place yourself' }, zh: { text: '由你自己放置的光标' } })
  return (
    <p className="m-0 text-sm text-[var(--mt-text-primary)]">
      {t.text}
      <StreamingCursor />
    </p>
  )
}

/* ------------------------------------------------------------------------ */
/* ThinkingAccordion                                                         */
/* ------------------------------------------------------------------------ */

export function ThinkingAccordionDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      steps: [
        { id: '1', label: 'Read the two schemas', detail: 'Both define a user with an id and an email.' },
        { id: '2', label: 'Compare the two schemas', detail: 'The second adds a nullable display name.' },
        { id: '3', label: 'Draft the migration' },
      ],
      finish: 'Finish',
      again: 'Think again',
    },
    zh: {
      steps: [
        { id: '1', label: '阅读两份模式', detail: '两者都定义了带 id 和 email 的用户。' },
        { id: '2', label: '对比两份模式', detail: '后者多了一个可为空的显示名称。' },
        { id: '3', label: '起草迁移方案' },
      ],
      finish: '完成',
      again: '重新思考',
    },
  })
  const [status, setStatus] = useState<'thinking' | 'done'>('thinking')
  const zh = lang === 'zh'
  return (
    <div className={col}>
      <ThinkingAccordion
        status={status}
        durationSeconds={12}
        steps={t.steps}
        defaultOpen
        thinkingLabel={zh ? ZH_THINKING : undefined}
        formatDoneLabel={zh ? zhDone : undefined}
      />
      <div>
        <Button size="sm" variant="outline" onClick={() => setStatus(status === 'thinking' ? 'done' : 'thinking')}>
          {status === 'thinking' ? t.finish : t.again}
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* ProcessTimeline                                                           */
/* ------------------------------------------------------------------------ */

const zhProcessDone = ({ durationSeconds, stepCount }: { durationSeconds: number | null; stepCount: number }) =>
  durationSeconds === null ? `${stepCount} 步` : `用时 ${durationSeconds} 秒 · ${stepCount} 步`

export function ProcessTimelineDemo() {
  const lang = useDocsLang()
  const t = useText<{ steps: ProcessStep[]; finish: string; again: string }>({
    en: {
      steps: [
        { id: '1', kind: 'thinking', label: 'Thought: read the two schemas', detail: 'Both define a user with an id and an email.' },
        { id: '2', kind: 'search', label: 'Searched the web: postgres unique index' },
        { id: '3', kind: 'open', label: 'Opened a page: https://www.postgresql.org/docs/current/indexes-unique.html' },
        { id: '4', kind: 'note', label: 'Checking the migration next.' },
      ],
      finish: 'Finish',
      again: 'Run again',
    },
    zh: {
      steps: [
        { id: '1', kind: 'thinking', label: '思考：阅读两份模式', detail: '两者都定义了带 id 和 email 的用户。' },
        { id: '2', kind: 'search', label: '已搜索网页：postgres 唯一索引' },
        { id: '3', kind: 'open', label: '已打开网页：https://www.postgresql.org/docs/current/indexes-unique.html' },
        { id: '4', kind: 'note', label: '接下来检查迁移方案。' },
      ],
      finish: '完成',
      again: '重新运行',
    },
  })
  const [status, setStatus] = useState<'running' | 'done'>('running')
  const zh = lang === 'zh'
  return (
    <div className={col}>
      <ProcessTimeline
        status={status}
        durationSeconds={47}
        steps={t.steps}
        runningLabel={zh ? '处理中…' : undefined}
        formatDoneLabel={zh ? zhProcessDone : undefined}
      />
      <div>
        <Button size="sm" variant="outline" onClick={() => setStatus(status === 'running' ? 'done' : 'running')}>
          {status === 'running' ? t.finish : t.again}
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* ToolCallCard                                                              */
/* ------------------------------------------------------------------------ */

export function ToolCallCardDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: { desc: 'Look up an invoice', run: 'Run', succeed: 'Succeed', fail: 'Fail', timeout: 'TimeoutError: no response after 8s', testDesc: 'Run the unit tests' },
    zh: { desc: '查询发票', run: '设为运行中', succeed: '设为成功', fail: '设为出错', timeout: 'TimeoutError：8 秒内无响应', testDesc: '运行单元测试' },
  })
  const [status, setStatus] = useState<ToolCallData['status']>('running')
  const base = { id: 'c1', name: 'fetch_invoice', description: t.desc, kind: 'api' as const, input: '{ "id": "inv_2041" }' }
  const tool: ToolCallData =
    status === 'running'
      ? { ...base, status }
      : status === 'success'
        ? { ...base, status, durationMs: 640, output: '{\n  "total": 1280,\n  "currency": "USD"\n}' }
        : { ...base, status, durationMs: 8200, output: t.timeout }
  const labels = lang === 'zh' ? ZH_TOOL_LABELS : undefined
  return (
    <div className={col}>
      <ToolCallCard tool={tool} labels={labels} />
      <div className="flex gap-2">
        {/* Plain English state names: they are the `status` values. */}
        <Button size="sm" variant="outline" onClick={() => setStatus('running')}>{t.run}</Button>
        <Button size="sm" variant="outline" onClick={() => setStatus('success')}>{t.succeed}</Button>
        <Button size="sm" variant="outline" onClick={() => setStatus('error')}>{t.fail}</Button>
      </div>
      <ToolCallCard
        labels={labels}
        tool={{ id: 'c2', name: 'run_tests', description: t.testDesc, kind: 'code', status: 'success', durationMs: 1830, input: 'pnpm test', output: '12 passed' }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* VoiceWave                                                                 */
/* ------------------------------------------------------------------------ */

const ZH_VOICE_LABELS: Record<VoiceState, string> = {
  idle: '等待语音输入',
  listening: '正在聆听…',
  thinking: '正在思考…',
  speaking: '正在朗读…',
}

export function VoiceWaveDemo() {
  const lang = useDocsLang()
  const [state, setState] = useState<VoiceState>('idle')
  const [muted, setMuted] = useState(false)
  return (
    <div className={col}>
      <VoiceWave
        state={state}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onEnd={() => {
          setState('idle')
          setMuted(false)
        }}
        labels={lang === 'zh' ? ZH_VOICE_LABELS : undefined}
      />
      <SegmentedControl
        size="xs"
        value={state}
        onChange={setState}
        options={(['idle', 'listening', 'thinking', 'speaking'] as const).map((v) => ({ value: v, label: v }))}
      />
    </div>
  )
}
