import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ChatMessagePart, CitationSource, ThinkingStep, ToolCallData } from 'motet-ui'

/**
 * The home page's scripted chat turn.
 *
 * The script compiles to a fixed list of frames. `advance()` moves one frame
 * forward and is the only thing that ever changes the turn, so the turn is
 * fully deterministic: tests call `advance()` inside `act()`, and `auto` just
 * schedules `advance()` on a timer, using each frame's `hold` as the delay.
 */

export type DemoPhase = 'idle' | 'typing' | 'thinking' | 'tool' | 'citations' | 'done'

export const DEMO_PHASES: readonly DemoPhase[] = [
  'idle',
  'typing',
  'thinking',
  'tool',
  'citations',
  'done',
]

export interface DemoScript {
  /** Typed into the composer, then sent as the user message. */
  prompt: string
  reasoning: { steps: ThinkingStep[]; durationSeconds: number }
  /** The finished call; it is shown as `running` first. */
  tool?: ToolCallData
  sources: CitationSource[]
  /** Streams word by word. `[n]` marks a citation of `sources[n - 1]`. */
  reply: string
  code?: { code: string; language: string; filename?: string }
}

export interface SimulatedTurn {
  phase: DemoPhase
  /** `streaming` while the assistant is replying (thinking, tool, citations). */
  status: 'ready' | 'streaming'
  /** What the composer shows: the prompt as it is being typed. */
  input: string
  /** The sent user message, once sent. */
  prompt: string | null
  /** The assistant message so far. */
  parts: ChatMessagePart[]
  /** One frame forward. A no-op once done. */
  advance: () => void
  /** Back to an empty idle turn. */
  reset: () => void
  /** Straight to the finished turn. */
  finish: () => void
}

export interface SimulatedTurnOptions {
  /** Play the turn on a timer. Defaults to `true`. */
  auto?: boolean
  /** Defaults to `DEMO_SCRIPT`. */
  script?: DemoScript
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

interface Frame {
  phase: DemoPhase
  input: string
  prompt: string | null
  parts: ChatMessagePart[]
  /** How long `auto` stays on this frame, in ms. */
  hold: number
}

const EMPTY_PARTS: ChatMessagePart[] = []
const STREAMING = new Set<DemoPhase>(['thinking', 'tool', 'citations'])

/** Typing rhythm: a beat longer after spaces and punctuation, never random. */
function typingHold(chunk: string): number {
  const last = chunk.at(-1) ?? ''
  if (/[.?!,]/.test(last)) return 140
  if (last === ' ') return 46
  return 28
}

export function buildFrames(script: DemoScript): Frame[] {
  const frames: Frame[] = [
    { phase: 'idle', input: '', prompt: null, parts: EMPTY_PARTS, hold: 900 },
  ]

  // typing: two characters at a time, then a pause before sending.
  for (let i = 2; i < script.prompt.length + 2; i += 2) {
    const input = script.prompt.slice(0, i)
    const complete = input.length >= script.prompt.length
    frames.push({
      phase: 'typing',
      input,
      prompt: null,
      parts: EMPTY_PARTS,
      hold: complete ? 520 : typingHold(input),
    })
  }

  const prompt = script.prompt || null
  const { steps, durationSeconds } = script.reasoning
  const reasoningDone: ChatMessagePart[] = steps.length
    ? [{ type: 'reasoning', status: 'done', durationSeconds, steps }]
    : []

  // thinking: one step at a time.
  for (let i = 1; i <= steps.length; i++) {
    frames.push({
      phase: 'thinking',
      input: '',
      prompt,
      parts: [{ type: 'reasoning', status: 'thinking', steps: steps.slice(0, i) }],
      hold: 760,
    })
  }

  // tool: running, then done.
  const toolDone: ChatMessagePart[] = script.tool ? [{ type: 'tool', tool: script.tool }] : []
  if (script.tool) {
    const running: ToolCallData = {
      ...script.tool,
      status: 'running',
      durationMs: undefined,
      output: undefined,
    }
    frames.push(
      {
        phase: 'tool',
        input: '',
        prompt,
        parts: [...reasoningDone, { type: 'tool', tool: running }],
        hold: 1000,
      },
      { phase: 'tool', input: '', prompt, parts: [...reasoningDone, ...toolDone], hold: 420 },
    )
  }

  // citations: the reply streams a word at a time, citing as it goes.
  const sources: ChatMessagePart[] = script.sources.length
    ? [{ type: 'sources', sources: script.sources }]
    : []
  const words = script.reply.match(/\S+\s*/g) ?? []
  let text = ''
  for (const word of words) {
    text += word
    frames.push({
      phase: 'citations',
      input: '',
      prompt,
      parts: [...reasoningDone, ...toolDone, { type: 'text', text }, ...sources],
      hold: /\n/.test(word) ? 260 : 38,
    })
  }

  // done: the code block, sources and actions settle in.
  const reply: ChatMessagePart[] = script.reply ? [{ type: 'text', text: script.reply }] : []
  const code: ChatMessagePart[] = script.code ? [{ type: 'code', ...script.code }] : []
  const parts = [...reasoningDone, ...toolDone, ...reply, ...sources, ...code]
  frames.push({
    phase: 'done',
    input: '',
    prompt,
    parts: parts.length ? parts : EMPTY_PARTS,
    hold: 0,
  })

  return frames
}

export function useSimulatedTurn({
  auto = true,
  script = DEMO_SCRIPT,
}: SimulatedTurnOptions = {}): SimulatedTurn {
  const frames = useMemo(() => buildFrames(script), [script])
  const last = frames.length - 1
  const [index, setIndex] = useState(0)
  const at = Math.min(index, last)
  const frame = frames[at]

  const advance = useCallback(() => setIndex((i) => Math.min(i + 1, last)), [last])
  const reset = useCallback(() => setIndex(0), [])
  const finish = useCallback(() => setIndex(last), [last])

  useEffect(() => {
    if (!auto || at >= last) return
    const timer = setTimeout(advance, frames[at].hold)
    return () => clearTimeout(timer)
  }, [auto, at, last, frames, advance])

  return {
    phase: frame.phase,
    status: STREAMING.has(frame.phase) ? 'streaming' : 'ready',
    input: frame.input,
    prompt: frame.prompt,
    parts: frame.parts,
    advance,
    reset,
    finish,
  }
}
