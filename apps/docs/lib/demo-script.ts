import type { ArtifactFile, CitationSource, PlanStep, ProcessStep } from 'motet-ui'

/**
 * The home page's scripted chat turn, in both locales. Played by
 * `useSimulatedTurn` (`lib/demo.ts`, which re-exports everything here).
 *
 * This module has no React imports on purpose: the home page is a server
 * component and picks the script for its locale with `getDemoScript`, and
 * Next refuses server modules that import hooks.
 */

export interface DemoScript {
  /** Typed into the composer, then sent as the user message. */
  prompt: string
  /** Shown on the assistant's message header. */
  modelName: string
  /** The turn's to-do list, as its `plan` part. */
  planSteps: PlanStep[]
  /** The turn's reasoning and tool steps, as one `process` part. */
  process: { steps: ProcessStep[]; durationSeconds: number }
  /** Files the subagent produced, as one `artifact` part. */
  artifacts: ArtifactFile[]
  /** Citations behind the answer, as one `sources` part. */
  sources: CitationSource[]
  /** Copy and host data for the `waiting` step's approval UI. */
  approval: { title: string; description: string; args: unknown }
  /**
   * Streams a word at a time (two characters at a time for CJK text), then
   * settles as the message's text part.
   */
  reply: string
  /** Appended to the reply as a fenced block once the turn is done, so the
   * Markdown renderer draws it through `CodeBlock`. */
  code?: { code: string; language: string; filename?: string }
}

/** A file is an identifier, not prose: both locales show the same diff. */
const ARTIFACTS: ArtifactFile[] = [
  {
    id: 'frame-batch',
    name: 'frame-batch.ts',
    mediaType: 'text/typescript',
    size: 412,
    diff: {
      before: 'for await (const chunk of stream) setReply((prev) => prev + chunk)',
      after:
        'const push = frameBatch((text) => setReply((prev) => prev + text))\nfor await (const chunk of stream) push(chunk)',
    },
  },
]

export const DEMO_SCRIPT: DemoScript = {
  prompt: 'Our assistant’s replies stutter when tokens stream in fast. How do we smooth that out?',
  modelName: 'DeepSeek V4 Pro',
  planSteps: [
    { id: 'inspect', label: 'Inspect how streamed chunks reach React', status: 'completed' },
    { id: 'verify', label: 'Verify the fix against the docs', status: 'completed' },
    { id: 'example', label: 'Write a frame-batching example', status: 'in_progress' },
  ],
  process: {
    durationSeconds: 9,
    steps: [
      {
        id: 'plan',
        kind: 'thinking',
        label: 'Thought: The user asks why fast tokens make replies stutter.',
        detail: 'I need to check how React batches streamed state updates and find a reliable source.',
      },
      { id: 'search', kind: 'search', label: 'Searched the web: batch streamed text per animation frame' },
      {
        id: 'batch',
        kind: 'thinking',
        label: 'Thought: Updates in one event are batched, but streamed chunks arrive one at a time.',
        detail: 'The docs suggest buffering chunks and flushing once before each repaint.',
      },
      {
        id: 'open',
        kind: 'open',
        label: 'Opened a page: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
      },
      { id: 'answer', kind: 'note', label: 'Render once per frame, not once per token.' },
      {
        id: 'subagent',
        kind: 'agent',
        label: 'Agent: draft the frame-batching example',
        detail: 'A subagent checks the diff and asks before writing the new file.',
        children: [
          { id: 'read', kind: 'read', label: 'Read: frame-batch.ts' },
          {
            id: 'write-approval',
            kind: 'tool',
            status: 'waiting',
            label: 'Write file: frame-batch.ts',
            detail: 'Waiting for approval to write frame-batch.ts.',
          },
        ],
      },
    ],
  },
  artifacts: ARTIFACTS,
  sources: [
    {
      id: 'mdn-raf',
      title: 'requestAnimationFrame() — Web APIs',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
      domain: 'developer.mozilla.org',
    },
    {
      id: 'react-batching',
      title: 'React 18: automatic batching',
      url: 'https://react.dev/blog/2022/03/29/react-v18#automatic-batching',
      domain: 'react.dev',
    },
  ],
  approval: {
    title: 'Write frame-batch.ts',
    description: 'The subagent needs approval before adding the buffering helper.',
    args: { filename: 'frame-batch.ts', lines: 12 },
  },
  reply:
    'Render once per frame, not once per token. Every chunk that sets state asks React for another render, and at 60–100 chunks a second that is more renders than the screen can paint. React batches updates that arrive together, but streamed chunks arrive one at a time.\n\n' +
    'Buffer the text as it streams and flush it in a single update before each repaint. The reply still reads as live, and scrolling and typing stay responsive.',
  code: {
    language: 'ts',
    filename: 'frame-batch.ts',
    code: `export function frameBatch(flush: (text: string) => void) {
  let pending = ''
  let frame = 0
  return (chunk: string) => {
    pending += chunk
    frame ||= requestAnimationFrame(() => {
      flush(pending)
      pending = ''
      frame = 0
    })
  }
}

const push = frameBatch((text) => setReply((prev) => prev + text))
for await (const chunk of stream) push(chunk)`,
  },
}

/**
 * The same turn in Simplified Chinese, for the zh home page (Ruling 67). The
 * shape and ids match `DEMO_SCRIPT`; identifiers (URLs, the model name) and the
 * code block stay as they are.
 */
export const DEMO_SCRIPT_ZH: DemoScript = {
  prompt: '我们的助手在 token 快速涌入时，回复会一卡一卡的。怎样让它顺滑起来？',
  modelName: 'DeepSeek V4 Pro',
  planSteps: [
    { id: 'inspect', label: '检查流式分片如何进入 React', status: 'completed' },
    { id: 'verify', label: '对照文档验证修复方案', status: 'completed' },
    { id: 'example', label: '写一个按帧批量提交的示例', status: 'in_progress' },
  ],
  process: {
    durationSeconds: 9,
    steps: [
      {
        id: 'plan',
        kind: 'thinking',
        label: 'Thought：用户问为什么 token 太快时回复会卡顿。',
        detail: '我需要确认 React 如何合并流式的 state 更新，并找出可靠的资料。',
      },
      { id: 'search', kind: 'search', label: 'Searched the web：按动画帧批量提交流式文本' },
      {
        id: 'batch',
        kind: 'thinking',
        label: 'Thought：同一事件内的更新会合并，但流式分片是一个接一个到达的。',
        detail: '文档建议先缓冲分片，在每次重绘前统一提交一次。',
      },
      {
        id: 'open',
        kind: 'open',
        label: 'Opened a page：https://developer.mozilla.org/zh-CN/docs/Web/API/Window/requestAnimationFrame',
      },
      { id: 'answer', kind: 'note', label: '按帧渲染，而不是按 token 渲染。' },
      {
        id: 'subagent',
        kind: 'agent',
        label: 'Agent：起草按帧批量提交的示例',
        detail: '子 agent 检查改动，并在写入新文件前请求批准。',
        children: [
          { id: 'read', kind: 'read', label: 'Read：frame-batch.ts' },
          {
            id: 'write-approval',
            kind: 'tool',
            status: 'waiting',
            label: 'Write file：frame-batch.ts',
            detail: '等待批准写入 frame-batch.ts。',
          },
        ],
      },
    ],
  },
  artifacts: ARTIFACTS,
  sources: [
    {
      id: 'mdn-raf',
      title: 'requestAnimationFrame() — Web API',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
      domain: 'developer.mozilla.org',
    },
    {
      id: 'react-batching',
      title: 'React 18：自动批处理',
      url: 'https://react.dev/blog/2022/03/29/react-v18#automatic-batching',
      domain: 'react.dev',
    },
  ],
  approval: {
    title: '写入 frame-batch.ts',
    description: '子 agent 在加入缓冲辅助函数前需要获得批准。',
    args: { filename: 'frame-batch.ts', lines: 12 },
  },
  reply:
    '按帧渲染，而不是按 token 渲染。每个更新 state 的分片都会让 React 再渲染一次；每秒涌入 60 到 100 个分片时，渲染次数已经超过屏幕能绘制的次数。React 会合并同时到达的更新，可流式分片是一个接一个到达的。\n\n' +
    '流式输出时先把文本缓冲起来，在每次重绘之前用一次更新统一提交。回复读起来依然是实时的，滚动和输入也保持流畅。',
  code: DEMO_SCRIPT.code,
}

/** The home page's script for a locale: Chinese for `zh`, English otherwise. */
export function getDemoScript(lang: string): DemoScript {
  return lang === 'zh' ? DEMO_SCRIPT_ZH : DEMO_SCRIPT
}
