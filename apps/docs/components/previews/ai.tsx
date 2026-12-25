'use client'

/**
 * Live examples for the AI component pages. One client module: nearly every
 * example holds state, which an MDX page (a server component) cannot pass in.
 *
 * Prose and sample data follow the page locale. On zh, the examples use the
 * library's label overrides where it has them (`ChatMessage.processLabels` /
 * `actionLabels` / `errorLabels`, `ToolApproval.labels`,
 * `ProcessTimeline.runningLabel` / `formatDoneLabel`), so the labels are Chinese;
 * on en they use the defaults, so the defaults stay documented. Code, prop
 * values and the library's fixed labels (button names such as "Copy") stay
 * English.
 *
 * Timers: every `setInterval`/`setTimeout` here is created in an effect and
 * cleared in its cleanup, so nothing runs after unmount or during export.
 */

import {
  Button,
  ChatMessage,
  CodeBlock,
  Conversation,
  FilePreviewPane,
  ProcessTimeline,
  ModelSelector,
  PromptComposer,
  PromptStarterGrid,
  ToolApproval,
  Typography,
  DEFAULT_MODELS,
  DEFAULT_STARTERS,
  type AIModelOption,
  type ChatMessagePart,
  type ComposerAttachment,
  type ComposerModes,
  type MessageActionLabels,
  type PreviewFile,
  type ProcessStep,
  type PromptStarter,
  type ToolApprovalLabels,
} from 'motet-ui'
import { useEffect, useRef, useState, type ReactNode } from 'react'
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

/** The label overrides of a process part: Chinese on zh, the defaults on en. */
interface ProcessLabels {
  running: ReactNode
  formatDone: (info: { durationSeconds: number | null; stepCount: number }) => ReactNode
}

function processLabelsFor(lang: DocsLang): ProcessLabels | undefined {
  if (lang !== 'zh') return undefined
  return {
    running: '正在处理…',
    formatDone: ({ durationSeconds }) =>
      durationSeconds === null ? '已完成' : `用时 ${durationSeconds} 秒`,
  }
}

/** Chinese visible labels on zh; the library's English defaults stay on en. */
const ACTION_LABELS_ZH: MessageActionLabels = {
  copy: '复制',
  copied: '已复制',
  regenerate: '重新生成',
  edit: '编辑',
  save: '保存',
  cancel: '取消',
  goodResponse: '有帮助',
  badResponse: '没帮助',
  previousBranch: '上一个分支',
  nextBranch: '下一个分支',
}

const APPROVAL_LABELS_ZH: ToolApprovalLabels = {
  approve: '批准',
  deny: '拒绝',
  approved: '已批准',
  denied: '已拒绝',
  arguments: '参数',
}

function approvalLabelsFor(lang: DocsLang): ToolApprovalLabels | undefined {
  return lang === 'zh' ? APPROVAL_LABELS_ZH : undefined
}

/* ------------------------------------------------------------------------ */
/* ChatMessage                                                               */
/* ------------------------------------------------------------------------ */

export function ChatMessageDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      ask: 'How do I show a streamed reply together with the steps behind it?',
      model: 'Balanced',
      step1: 'Find the message component',
      detail1: 'ChatMessage takes typed parts instead of one string.',
      step2: 'Searched the docs: message parts',
      step3: 'Opened the process timeline page',
      detail3: 'A process part renders through ProcessTimeline, step by step.',
      interjection: 'Wait — check the docs tests before answering.',
      answer:
        'Pass the turn to ChatMessage as parts. Reasoning and tool calls share one process part, the answer is a text part, and the streaming cursor goes at the end of the last text part.',
      state: 'Shows both states: finish the turn to close the timeline.',
      finish: 'Finish the turn',
      again: 'Run it again',
      note: 'Click to collapse the timeline.',
    },
    zh: {
      ask: '怎样把流式回复连同它背后的步骤一起展示出来？',
      model: '均衡',
      step1: '找到消息组件',
      detail1: 'ChatMessage 接收带类型的分段，而不是单个字符串。',
      step2: '已搜索文档：消息分段',
      step3: '已打开过程时间线页面',
      detail3: '过程分段由 ProcessTimeline 渲染，逐条展开。',
      interjection: '等等，先检查文档测试再回答。',
      answer:
        '把这一轮对话以 parts 传给 ChatMessage。推理与工具调用合成一个过程分段，回答是文本分段，流式光标出现在最后一个文本分段末尾。',
      state: '两种状态都展示：点击“完成”可以收起时间线。',
      finish: '完成这一轮',
      again: '重新运行',
      note: '点击可收起时间线。',
    },
  })
  const [status, setStatus] = useState<'running' | 'done'>('running')
  const steps = [
    { id: 'r1', kind: 'thinking' as const, label: t.step1, detail: t.detail1 },
    { id: 'r2', kind: 'search' as const, label: t.step2 },
    { id: 'r3', kind: 'open' as const, label: t.step3, detail: t.detail3 },
  ]
  // One process part holds the whole turn, the way an AI SDK turn's reasoning
  // and tool parts map onto it; the answer follows as a text part.
  const parts: ChatMessagePart[] = [
    {
      type: 'process',
      status,
      durationSeconds: status === 'done' ? 4 : null,
      steps,
    },
    { type: 'interjection', id: 'i1', text: t.interjection, state: 'delivered' },
    { type: 'text', text: t.answer },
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
        processLabels={processLabelsFor(lang)}
        renderStepDetail={(step) => (
          <span className="text-[var(--mt-text-secondary)]">{step.detail}</span>
        )}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setStatus(status === 'running' ? 'done' : 'running')}
        >
          {status === 'running' ? t.finish : t.again}
        </Button>
        <Typography variant="caption" aria-live="polite">
          {status === 'running' ? t.state : t.note}
        </Typography>
      </div>
    </div>
  )
}

/** The default interactive citation list, driven by a `sources` part. */
export function ChatMessageSourcesDemo() {
  const parts: ChatMessagePart[] = [
    { type: 'text', text: 'Here is what the sources say.' },
    {
      type: 'sources',
      sources: [
        { id: 's1', title: 'Message parts', url: 'https://example.com/docs/message', domain: 'example.com' },
        { id: 's2', title: 'Process timeline', url: 'https://example.com/docs/timeline', domain: 'example.com' },
        { id: 's3', title: 'AI SDK adapter', url: 'https://example.com/docs/ai-sdk', domain: 'example.com' },
        { id: 's4', title: 'Theming tokens', url: 'https://example.com/docs/tokens', domain: 'example.com' },
      ],
    },
  ]
  return <ChatMessage id="sources-demo" role="assistant" parts={parts} />
}

/** The `plan` and `artifact` parts: declarative states, a plain-text diff and host callbacks. */
export function PlanArtifactDemo() {
  const t = useText({
    en: { action: 'Last action:', none: 'No action yet.' },
    zh: { action: '最近一次操作：', none: '尚未操作。' },
  })
  const [action, setAction] = useState<string | null>(null)
  const parts: ChatMessagePart[] = [
    {
      type: 'plan',
      steps: [
        { id: '1', label: 'Read the input files', status: 'completed', assignee: 'researcher' },
        { id: '2', label: 'Write the summary', status: 'in_progress', assignee: 'writer' },
        { id: '3', label: 'Check the diff', status: 'pending' },
      ],
    },
    {
      type: 'artifact',
      artifacts: [
        {
          id: 'reports/summary.md',
          name: 'summary.md',
          mediaType: 'text/markdown',
          size: 2048,
          diff: { before: '# Summary\n\nold text\n', after: '# Summary\n\nnew text\n' },
        },
      ],
    },
  ]
  return (
    <div className={col}>
      <ChatMessage
        id="plan-artifact"
        role="assistant"
        parts={parts}
        onOpenArtifact={(artifact) => setAction(`Open ${artifact.name}`)}
        onDownloadArtifact={(artifact) => setAction(`Download ${artifact.name}`)}
      />
      <Typography variant="caption" aria-live="polite">
        {action ? `${t.action} ${action}` : t.none}
      </Typography>
    </div>
  )
}

export function ChatMessageStreamingDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      model: 'Balanced',
      text: 'While the reply is arriving, the message shows a cursor after the last text part and holds back the copy action until it is done. The process part reads as running for the whole time.',
      replay: 'Replay',
      step: 'Reading the question',
    },
    zh: {
      model: '均衡',
      text: '回复到达期间，消息会在最后一个文本分段后显示光标，并在完成前暂不显示复制按钮；过程分段在这段时间里一直显示为运行中。',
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
        modelName={t.model}
        streaming={streaming}
        parts={[
          {
            type: 'process',
            status: 'done',
            durationSeconds: 2,
            steps: [{ id: 's', kind: 'thinking', label: t.step }],
          },
          { type: 'text', text: shown },
        ]}
        processLabels={processLabelsFor(lang)}
      />
      <div>
        <Button size="sm" variant="outline" onClick={restart}>
          {t.replay}
        </Button>
      </div>
    </div>
  )
}

/** The host-owned action bar: edit, feedback, branches, custom actions and an error line. */
export function ChatMessageActionsDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      ask: 'Summarize the release notes.',
      answer: 'The release adds a scrollable conversation and a tool approval card.',
      pin: 'Pin',
      toggle: 'Toggle error',
      clear: 'Clear error',
      message: 'The reply could not be loaded.',
      retry: 'Retry',
      regenerated: 'Regenerate requests:',
      hint: 'Feedback, the branch indicator and the edited text are host state. error hides the whole action bar.',
    },
    zh: {
      ask: '总结一下发布说明。',
      answer: '这个版本加入了可滚动的对话容器和工具审批卡片。',
      pin: '置顶',
      toggle: '切换错误态',
      clear: '清除错误态',
      message: '回复加载失败。',
      retry: '重试',
      regenerated: '重新生成请求次数：',
      hint: '反馈、分支指示器与编辑后的文字都由宿主持有状态；error 会隐藏整条操作栏。',
    },
  })
  const [text, setText] = useState(t.ask)
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null)
  const [branch, setBranch] = useState(0)
  const [failed, setFailed] = useState(false)
  const [regenerations, setRegenerations] = useState(0)
  const actionLabels = lang === 'zh' ? ACTION_LABELS_ZH : undefined
  return (
    <div className={col}>
      <ChatMessage
        id="actions-user"
        role="user"
        content={text}
        onEdit={setText}
        actions={
          <button
            type="button"
            aria-label={t.pin}
            className="inline-flex h-7 items-center rounded-lg px-2 text-xs text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            {t.pin}
          </button>
        }
        actionLabels={actionLabels}
        error={failed ? { message: t.message, onRetry: () => setFailed(false) } : undefined}
        errorLabels={lang === 'zh' ? { retry: t.retry } : undefined}
      />
      <ChatMessage
        id="actions-assistant"
        role="assistant"
        content={t.answer}
        onRegenerate={() => setRegenerations((n) => n + 1)}
        feedback={feedback}
        onFeedback={setFeedback}
        branch={{
          index: branch,
          count: 3,
          onNavigate: (direction) =>
            setBranch((index) =>
              direction === 'next' ? Math.min(index + 1, 2) : Math.max(index - 1, 0),
            ),
        }}
        actionLabels={actionLabels}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setFailed((value) => !value)}>
          {failed ? t.clear : t.toggle}
        </Button>
        <Typography variant="caption">{t.hint}</Typography>
      </div>
      <Typography variant="caption" aria-live="polite">
        {t.regenerated} {regenerations}
      </Typography>
    </div>
  )
}

/** A waiting step whose body is a ToolApproval, drawn through renderStepDetail. */
export function ToolApprovalWaitingDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      title: 'Run shell command',
      detail: 'Waiting for approval to run pnpm test.',
      description: 'Runs the docs test suite in the workspace.',
      answer: 'The step waits for a decision before the tool runs.',
      hint: 'Expand the waiting step to see the approval card.',
    },
    zh: {
      title: '运行 shell 命令',
      detail: '等待批准后运行 pnpm test。',
      description: '在工作区里运行文档测试。',
      answer: '这个步骤会等待决定，然后才运行工具。',
      hint: '展开等待中的步骤可以看到审批卡片。',
    },
  })
  // The preview's local state stands in for the host's runtime: a decision
  // changes the step's status, and the card disappears on the next render.
  const [status, setStatus] = useState<'waiting' | 'done' | 'error'>('waiting')
  const parts: ChatMessagePart[] = [
    {
      type: 'process',
      status: 'running',
      durationSeconds: null,
      steps: [
        { id: 'approval', kind: 'toolCall', badge: 'run-command', status, detail: t.detail },
      ],
    },
    { type: 'text', text: t.answer },
  ]
  return (
    <div className={col}>
      <ChatMessage
        id="waiting-step"
        role="assistant"
        parts={parts}
        processLabels={processLabelsFor(lang)}
        // Only the waiting step owns its body; the rest use ProcessTimeline's
        // plain-text fallback when renderStepDetail returns undefined.
        renderStepDetail={(step) =>
          step.status === 'waiting' ? (
            <ToolApproval
              title={t.title}
              description={t.description}
              args={{ command: 'pnpm test', cwd: 'apps/docs' }}
              status="pending"
              labels={approvalLabelsFor(lang)}
              onApprove={() => setStatus('done')}
              onDeny={() => setStatus('error')}
            />
          ) : undefined
        }
      />
      <Typography variant="caption">{t.hint}</Typography>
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
/* PromptComposer                                                            */
/* ------------------------------------------------------------------------ */

const COMPOSER_MODELS = ['Fast', 'Balanced', 'Deep'] as const

export function PromptComposerDemo() {
  const t = useText({
    en: {
      placeholder: 'Ask anything, or type / for commands…',
      sent: 'Sent',
      none: 'Nothing sent yet.',
      model: 'Model',
    },
    zh: {
      placeholder: '随便问点什么，或输入 / 查看命令…',
      sent: '已发送',
      none: '尚未发送任何内容。',
      model: '模型',
    },
  })
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ think: false, web: false })
  const [streaming, setStreaming] = useState(false)
  const [sent, setSent] = useState<string[]>([])
  const [model, setModel] = useState<string>('Fast')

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
        isStreaming={streaming}
        toolbar={
          // The toolbar slot is host-owned; this plain button group shows one
          // way a host can fill it. The library also ships ModelSelector.
          <div
            role="group"
            aria-label={t.model}
            className="inline-flex items-center rounded-full border border-[var(--mt-border-default)] p-0.5"
          >
            {COMPOSER_MODELS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={model === name}
                onClick={() => setModel(name)}
                className={
                  'inline-flex h-7 items-center rounded-full px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] ' +
                  (model === name
                    ? 'bg-[var(--mt-bg-hover)] font-medium text-[var(--mt-text-primary)]'
                    : 'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)]')
                }
              >
                {name}
              </button>
            ))}
          </div>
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

export function PromptComposerControlsDemo() {
  const t = useText({
    en: { disable: 'Disable search', empty: 'Toggle empty models', plan: 'Plan mode' },
    zh: { disable: '禁用联网', empty: '切换空列表', plan: '计划模式' },
  })
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ think: false, web: false })
  const [model, setModel] = useState('deep-reasoning')
  const [webDisabled, setWebDisabled] = useState(false)
  const [empty, setEmpty] = useState(false)
  const [plan, setPlan] = useState(false)
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setWebDisabled((v) => !v)} className="text-xs text-[var(--mt-text-secondary)]">
          {t.disable}
        </button>
        <button type="button" onClick={() => setEmpty((v) => !v)} className="text-xs text-[var(--mt-text-secondary)]">
          {t.empty}
        </button>
      </div>
      <PromptComposer
        value={value}
        onChange={setValue}
        onSubmit={() => setValue('')}
        modes={modes}
        onModesChange={setModes}
        disabledModes={webDisabled ? { web: true } : undefined}
        extraModes={[{ id: 'plan', label: t.plan, active: plan, onToggle: setPlan }]}
        models={empty ? [] : DEFAULT_MODELS}
        model={model}
        onModelChange={setModel}
      />
    </div>
  )
}

export function PromptComposerAttachmentsDemo() {
  const t = useText({
    en: {
      placeholder: 'Ask anything, or attach a file…',
      hint: 'The host owns the attachment list and reads the files; the library renders the button, input, chips and remove buttons.',
    },
    zh: {
      placeholder: '随便问点什么，也可以附上文件…',
      hint: '附件列表与文件读取由宿主负责；按钮、输入框、附件条与移除按钮都由库渲染。',
    },
  })
  const [value, setValue] = useState('')
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([])
  const nextId = useRef(0)
  return (
    <div className={col}>
      <PromptComposer
        value={value}
        onChange={setValue}
        placeholder={t.placeholder}
        onSubmit={() => setValue('')}
        attachments={attachments}
        onAttach={(files) =>
          setAttachments((current) => [
            ...current,
            ...files.map((file) => {
              nextId.current += 1
              return {
                id: `file-${nextId.current}`,
                name: file.name,
                size: file.size,
                mediaType: file.type || undefined,
              }
            }),
          ])
        }
        onRemoveAttachment={(id) => setAttachments((current) => current.filter((f) => f.id !== id))}
        accept="image/*,.pdf,.md,.txt"
      />
      <Typography variant="caption">{t.hint}</Typography>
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
/* ProcessTimeline                                                           */
/* ------------------------------------------------------------------------ */

export function ProcessTimelineDemo() {
  const lang = useDocsLang()
  const t = useText<{ steps: ProcessStep[]; finish: string; again: string }>({
    en: {
      steps: [
        { id: '1', kind: 'thinking', label: 'Thought: read the two schemas', detail: 'Both define a user with an id and an email.' },
        { id: '2', kind: 'search', label: 'Searched the web: postgres unique index' },
        { id: '3', kind: 'open', label: 'Opened a page: https://www.postgresql.org/docs/current/indexes-unique.html' },
        { id: '4', kind: 'note', label: 'Checking the migration next.' },
        {
          id: '5', kind: 'tool', label: 'Ran sort', badge: 'sort', meta: 'quick · desc · 5 numbers',
          sections: [
            { label: 'Input', text: '{"values":[3,-1,2,7,0]}' },
            { label: 'Result', text: '[7, 3, 2, 0, -1]' },
          ],
        },
        {
          id: '6', kind: 'toolCall', badge: 'grepFiles', meta: 'query: "TODO" · limit: 20',
          sections: [{ label: 'Result', text: '3 matches' }],
        },
        {
          id: '7', kind: 'skill', badge: 'workspace-summary',
          sections: [{ label: 'Instructions', text: '1. Call listFiles() first.\n2. Report paths.' }],
        },
        {
          id: '8', kind: 'agent', label: 'Researcher', badge: 'subagent', meta: '2 steps',
          children: [
            { id: '8-1', kind: 'search', label: 'Searched the web: motet-ui nested' },
            { id: '8-2', kind: 'toolCall', badge: 'readFile', meta: 'package.json' },
          ],
        },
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
        {
          id: '5', kind: 'tool', label: '已运行 sort', badge: 'sort', meta: 'quick · desc · 5 个数字',
          sections: [
            { label: 'Input', text: '{"values":[3,-1,2,7,0]}' },
            { label: 'Result', text: '[7, 3, 2, 0, -1]' },
          ],
        },
        {
          id: '6', kind: 'toolCall', badge: 'grepFiles', meta: 'query: "TODO" · limit: 20',
          sections: [{ label: 'Result', text: '3 matches' }],
        },
        {
          id: '7', kind: 'skill', badge: 'workspace-summary',
          sections: [{ label: 'Instructions', text: '1. 先调用 listFiles()。\n2. 按路径汇报。' }],
        },
        {
          id: '8', kind: 'agent', label: '研究员', badge: '子代理', meta: '2 个步骤',
          children: [
            { id: '8-1', kind: 'search', label: '已搜索网页：motet-ui 嵌套' },
            { id: '8-2', kind: 'toolCall', badge: 'readFile', meta: 'package.json' },
          ],
        },
      ],
      finish: '完成',
      again: '重新运行',
    },
  })
  const [status, setStatus] = useState<'running' | 'done'>('running')
  const labels = processLabelsFor(lang)
  return (
    <div className={col}>
      <ProcessTimeline
        status={status}
        durationSeconds={47}
        steps={t.steps}
        runningLabel={labels?.running}
        formatDoneLabel={labels?.formatDone}
      />
      <div>
        <Button size="sm" variant="outline" onClick={() => setStatus(status === 'running' ? 'done' : 'running')}>
          {status === 'running' ? t.finish : t.again}
        </Button>
      </div>
    </div>
  )
}

const PREVIEW_FILES: PreviewFile[] = [
  {
    id: 'notes',
    name: 'release-notes.md',
    mediaType: 'text/markdown',
    url: 'data:text/markdown;base64,IyBSZWxlYXNlIG5vdGVzCgotIEZpbGUgcHJldmlldyBwYW5lCi0gVGFicyBmb3IgZXZlcnkgb3BlbmVkIGZpbGUK',
  },
  {
    id: 'shot',
    name: 'pixel.png',
    mediaType: 'image/png',
    url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4////fwAJ+wP+gGhIgAAAAABJRU5ErkJggg==',
  },
  {
    id: 'sheet',
    name: 'quarter.xlsx',
    mediaType: 'application/vnd.ms-excel',
    url: 'data:application/vnd.ms-excel;base64,AAAA',
  },
]

export function FilePreviewPaneDemo() {
  const [tabs, setTabs] = useState<PreviewFile[]>(PREVIEW_FILES)
  const [activeId, setActiveId] = useState<string | null>(PREVIEW_FILES[0].id)
  const close = (id: string) => {
    const next = tabs.filter((tab) => tab.id !== id)
    setTabs(next)
    if (activeId === id) setActiveId(next[0]?.id ?? null)
  }
  return (
    <div className="h-[280px] overflow-hidden rounded-2xl border border-[var(--mt-border-default)]">
      <FilePreviewPane
        tabs={tabs}
        activeId={activeId}
        onSelect={setActiveId}
        onClose={close}
        onCloseAll={() => { setTabs(PREVIEW_FILES); setActiveId(PREVIEW_FILES[0].id) }}
        renderPreview={(file, kind) =>
          kind === 'unsupported'
            ? <div className="flex h-full items-center justify-center p-6 text-sm text-[var(--mt-text-secondary)]">Custom viewer for {file.name}</div>
            : null
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Conversation                                                              */
/* ------------------------------------------------------------------------ */

export function ConversationDemo() {
  const t = useText({
    en: {
      label: 'Message list',
      turns: [
        'How do I keep a long thread in view?',
        'Wrap the list in Conversation and pass the values that mean new content as deps.',
        'Scroll up to pause following; Scroll to bottom brings you back.',
      ],
      extra: 'A new reply arrived while you were reading.',
      add: 'Add a message',
      hint: 'Scroll up, then add a message: the container leaves you where you are.',
    },
    zh: {
      label: '消息列表',
      turns: [
        '长对话怎样保持在视野里？',
        '把列表放进 Conversation，并把代表「有新内容」的值作为 deps 传入。',
        '向上滚动会暂停跟随；Scroll to bottom 可以把你带回底部。',
      ],
      extra: '你正在阅读时又收到一条新回复。',
      add: '添加一条消息',
      hint: '先上滚，再添加消息：容器不会把你拉回底部。',
    },
  })
  const [turns, setTurns] = useState<string[]>(t.turns)
  return (
    <div className={col}>
      <div className="h-[260px] w-full overflow-hidden rounded-2xl border border-[var(--mt-border-default)]">
        <Conversation aria-label={t.label} deps={[turns]} stickThreshold={48}>
          <div className="flex flex-col gap-4 p-4">
            {turns.map((text, i) => (
              <ChatMessage
                key={i}
                id={`conversation-${i}`}
                role={i % 2 === 0 ? 'user' : 'assistant'}
                content={text}
              />
            ))}
          </div>
        </Conversation>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setTurns((current) => [...current, t.extra])}>
          {t.add}
        </Button>
        <Typography variant="caption">{t.hint}</Typography>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* ToolApproval                                                              */
/* ------------------------------------------------------------------------ */

export function ToolApprovalDemo() {
  const lang = useDocsLang()
  const t = useText({
    en: {
      title: 'Run shell command',
      description: 'Runs the docs test suite in the workspace.',
      reset: 'Ask again',
      hint: 'Approve and Deny only report the click; status belongs to the host.',
    },
    zh: {
      title: '运行 shell 命令',
      description: '在工作区里运行文档测试。',
      reset: '重新询问',
      hint: 'onApprove 与 onDeny 只上报点击，status 由宿主持有。',
    },
  })
  const [status, setStatus] = useState<'pending' | 'approved' | 'denied'>('pending')
  // A scripted decision shows the pending → approved transition. The timer
  // lives only while the card is pending, and its cleanup clears it.
  useEffect(() => {
    if (status !== 'pending') return
    const id = setTimeout(() => setStatus('approved'), 2600)
    return () => clearTimeout(id)
  }, [status])
  return (
    <div className={col}>
      <ToolApproval
        title={t.title}
        description={t.description}
        args={{ command: 'pnpm test', cwd: 'apps/docs' }}
        status={status}
        labels={approvalLabelsFor(lang)}
        onApprove={() => setStatus('approved')}
        onDeny={() => setStatus('denied')}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setStatus('pending')}>
          {t.reset}
        </Button>
        <Typography variant="caption">{t.hint}</Typography>
      </div>
    </div>
  )
}
