import type { CitationSource, ThinkingStep, ToolCallData } from 'motet-ui'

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
  reasoning: { steps: ThinkingStep[]; durationSeconds: number }
  /** The finished call; it is shown as `running` first. */
  tool?: ToolCallData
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
  reasoning: {
    durationSeconds: 2.4,
    steps: [
      {
        id: 'renders',
        label: 'Count the renders',
        detail: 'Each streamed chunk sets state, so React renders on every token.',
      },
      {
        id: 'budget',
        label: 'Compare with the frame budget',
        detail: 'The screen paints at most once per frame; renders beyond that are wasted.',
      },
      {
        id: 'batch',
        label: 'Batch chunks per animation frame',
        detail: 'Buffer the text and flush it in one update before each paint.',
      },
    ],
  },
  tool: {
    id: 'search',
    name: 'search_docs',
    kind: 'search',
    description: 'frame-aligned rendering',
    status: 'success',
    durationMs: 412,
    input: '{\n  "query": "batch streamed text per animation frame",\n  "limit": 3\n}',
    output: '3 results\ndeveloper.mozilla.org\nreact.dev\nhtml.spec.whatwg.org',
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
 * shape and ids match `DEMO_SCRIPT`; identifiers (the tool name) and the code
 * block stay as they are, because code is code. Citations point at the
 * official Chinese editions where they exist (MDN, react.dev); the HTML
 * Standard has none.
 */
export const DEMO_SCRIPT_ZH: DemoScript = {
  prompt: '我们的助手在 token 快速涌入时，回复会一卡一卡的。怎样让它顺滑起来？',
  reasoning: {
    durationSeconds: 2.4,
    steps: [
      {
        id: 'renders',
        label: '统计渲染次数',
        detail: '每个流入的分片都会更新一次 state，于是每个 token 都触发一次 React 渲染。',
      },
      {
        id: 'budget',
        label: '对照帧预算',
        detail: '屏幕每帧最多绘制一次，超出的渲染都是白费。',
      },
      {
        id: 'batch',
        label: '按动画帧合并分片',
        detail: '先把文本缓冲起来，在每次绘制之前用一次更新统一提交。',
      },
    ],
  },
  tool: {
    id: 'search',
    name: 'search_docs',
    kind: 'search',
    description: '按帧对齐的渲染',
    status: 'success',
    durationMs: 412,
    input: '{\n  "query": "按动画帧批量提交流式文本",\n  "limit": 3\n}',
    output: '3 条结果\ndeveloper.mozilla.org\nzh-hans.react.dev\nhtml.spec.whatwg.org',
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
