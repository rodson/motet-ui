import type { CitationSource, ProcessStep } from 'motet-ui'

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
  /** Shown on the assistant's header and in the composer's model picker. */
  modelName: string
  /** The turn's reasoning and tool steps, as one `process` part. */
  process: { steps: ProcessStep[]; durationSeconds: number }
  sources: CitationSource[]
  /**
   * Streams a word at a time (two characters at a time for CJK text). `[n]`
   * marks a citation of `sources[n - 1]`.
   */
  reply: string
  code?: { code: string; language: string; filename?: string }
}

export const DEMO_SCRIPT: DemoScript = {
  prompt: 'Our assistant’s replies stutter when tokens stream in fast. How do we smooth that out?',
  modelName: 'DeepSeek V4 Pro',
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
    ],
  },
  sources: [
    {
      id: 'raf',
      title: 'Window: requestAnimationFrame() method',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
      snippet: 'Runs a callback once, right before the browser’s next repaint.',
    },
    {
      id: 'batching',
      title: 'Queueing a Series of State Updates',
      url: 'https://react.dev/learn/queueing-a-series-of-state-updates',
      snippet: 'Updates made in the same event are batched into a single render.',
    },
    {
      id: 'event-loop',
      title: 'HTML Standard: event loop processing model',
      url: 'https://html.spec.whatwg.org/multipage/webappapis.html#event-loop-processing-model',
      snippet: 'Rendering is updated at most once per turn of the event loop.',
    },
  ],
  reply:
    'Render once per frame, not once per token. Every chunk that sets state asks React for another render, and at 60–100 chunks a second that is more renders than the screen can paint.[1] React batches updates that arrive together, but streamed chunks arrive one at a time.[2]\n\n' +
    'Buffer the text as it streams and flush it in a single update before each repaint.[3] The reply still reads as live, and scrolling and typing stay responsive.',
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
 * code block stay as they are. Citations point at the official Chinese
 * editions where they exist (MDN, react.dev); the HTML Standard has none.
 */
export const DEMO_SCRIPT_ZH: DemoScript = {
  prompt: '我们的助手在 token 快速涌入时，回复会一卡一卡的。怎样让它顺滑起来？',
  modelName: 'DeepSeek V4 Pro',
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
    ],
  },
  sources: [
    {
      id: 'raf',
      title: 'Window：requestAnimationFrame() 方法',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Window/requestAnimationFrame',
      snippet: '在浏览器下一次重绘之前执行一次回调。',
    },
    {
      id: 'batching',
      title: '把一系列 state 更新加入队列',
      url: 'https://zh-hans.react.dev/learn/queueing-a-series-of-state-updates',
      snippet: '同一事件中的多次更新会合并成一次渲染。',
    },
    {
      id: 'event-loop',
      title: 'HTML 标准：事件循环处理模型',
      url: 'https://html.spec.whatwg.org/multipage/webappapis.html#event-loop-processing-model',
      snippet: '事件循环每转一轮，渲染最多更新一次。',
    },
  ],
  reply:
    '按帧渲染，而不是按 token 渲染。每个更新 state 的分片都会让 React 再渲染一次；每秒涌入 60 到 100 个分片时，渲染次数已经超过屏幕能绘制的次数。[1] React 会合并同时到达的更新，可流式分片是一个接一个到达的。[2]\n\n' +
    '流式输出时先把文本缓冲起来，在每次重绘之前用一次更新统一提交。[3] 回复读起来依然是实时的，滚动和输入也保持流畅。',
  code: DEMO_SCRIPT.code,
}

/** The home page's script for a locale: Chinese for `zh`, English otherwise. */
export function getDemoScript(lang: string): DemoScript {
  return lang === 'zh' ? DEMO_SCRIPT_ZH : DEMO_SCRIPT
}
