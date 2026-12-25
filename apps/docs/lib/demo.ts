import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ChatMessagePart, PlanStep, ProcessStep } from 'motet-ui'
import { DEMO_SCRIPT, type DemoScript } from './demo-script'

// The scripts live in a hook-free module so the (server) home page can import
// them; they are re-exported here, next to the driver that plays them.
export { DEMO_SCRIPT, DEMO_SCRIPT_ZH, getDemoScript, type DemoScript } from './demo-script'

/**
 * The home page's scripted chat turn.
 *
 * The script compiles to a fixed list of frames. `advance()` moves one frame
 * forward and is the only thing that ever changes the turn, so the turn is
 * fully deterministic: tests call `advance()` inside `act()`, and `auto` just
 * schedules `advance()` on a timer, using each frame's `hold` as the delay.
 */

export type DemoPhase = 'idle' | 'typing' | 'thinking' | 'tool' | 'approval' | 'answer' | 'done'

export const DEMO_PHASES: readonly DemoPhase[] = [
  'idle',
  'typing',
  'thinking',
  'tool',
  'approval',
  'answer',
  'done',
]

export interface SimulatedTurn {
  phase: DemoPhase
  /** `streaming` while the assistant is working (thinking, tool, approval, answer). */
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
  /** Defaults to `DEMO_SCRIPT`. See `getDemoScript` for the per-locale choice. */
  script?: DemoScript
}

/**
 * The one script source for both the turn's frames and the approval card.
 * `ChatDemoView` reads the same value as `useSimulatedTurn`, so a caller that
 * omits `script` cannot show approval data from a different script.
 */
export function resolveDemoScript(script?: DemoScript): DemoScript {
  return script ?? DEMO_SCRIPT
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
const STREAMING = new Set<DemoPhase>(['thinking', 'tool', 'approval', 'answer'])

/** Typing rhythm: a beat longer after spaces and punctuation, never random. */
function typingHold(chunk: string): number {
  const last = chunk.at(-1) ?? ''
  if (/[.?!,。？！，]/.test(last)) return 140
  if (last === ' ') return 46
  return 28
}

/** CJK ideographs, kana, CJK punctuation and full-width forms: written without spaces. */
const CJK = '\\u2E80-\\u9FFF\\uF900-\\uFAFF\\uFE30-\\uFE4F\\uFF00-\\uFFEF'

/**
 * How the reply streams: a word at a time, keeping its trailing space. CJK text
 * has no spaces to split on, so it streams two characters at a time instead;
 * otherwise a Chinese paragraph would arrive as one block.
 */
const STREAM_CHUNK = new RegExp(`[${CJK}]{1,2}\\s*|[^\\s${CJK}]+\\s*|\\s+`, 'g')

/** Splits text into the chunks it streams in: words, or character pairs for CJK. */
export function splitStreamChunks(text: string): string[] {
  return text.match(STREAM_CHUNK) ?? []
}

/** The nested `waiting` child that anchors the approval UI, wherever it sits. */
export function findApprovalChild(steps: ProcessStep[]): ProcessStep | undefined {
  for (const step of steps) {
    const child = step.children?.find((item) => item.status === 'waiting')
    if (child) return child
  }
  return undefined
}

/** Index of the step holding that child, or -1 when the script has no approval. */
function approvalStepIndex(steps: ProcessStep[]): number {
  return steps.findIndex((step) => step.children?.some((child) => child.status === 'waiting'))
}

/** Settled frames finish the waiting child, so no "Waiting" badge survives. */
function settleSteps(steps: ProcessStep[]): ProcessStep[] {
  return steps.map((step) =>
    step.children?.some((child) => child.status === 'waiting')
      ? {
          ...step,
          children: step.children.map((child) =>
            child.status === 'waiting' ? { ...child, status: 'done' as const } : child,
          ),
        }
      : step,
  )
}

/** Settled frames finish the in-progress plan row too. */
function settlePlanSteps(steps: PlanStep[]): PlanStep[] {
  return steps.map((step) =>
    step.status === 'in_progress' ? { ...step, status: 'completed' as const } : step,
  )
}

/** The reply with the script's code block appended as fenced Markdown, which
 * `ChatMessage` draws through `CodeBlock`. */
function replyWithCode(script: DemoScript): string {
  if (!script.code) return script.reply
  return `${script.reply}\n\n\`\`\`${script.code.language}\n${script.code.code}\n\`\`\``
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
  const { steps, durationSeconds } = script.process
  const plan: ChatMessagePart[] = script.planSteps.length
    ? [{ type: 'plan', steps: script.planSteps }]
    : []
  const settled: ChatMessagePart[] = []
  if (script.artifacts.length) settled.push({ type: 'artifact', artifacts: script.artifacts })
  if (script.sources.length) settled.push({ type: 'sources', sources: script.sources })
  // The approval frame is anchored on the nested `waiting` child: neither its
  // position in the step list nor `approval.title` decides where it lands.
  const approvalAt = approvalStepIndex(steps)
  const beforeApproval = approvalAt < 0 ? steps.length : approvalAt
  // One `process` part holds the whole turn, the way ChatMessage maps an AI
  // SDK turn's reasoning and tool parts (see ProcessTimeline). Answer and done
  // frames show every step settled, including the former waiting child.
  const processDone: ChatMessagePart[] = steps.length
    ? [{ type: 'process', status: 'done', durationSeconds, steps: settleSteps(steps) }]
    : []
  const settledPlan: ChatMessagePart[] = script.planSteps.length
    ? [{ type: 'plan', steps: settlePlanSteps(script.planSteps) }]
    : []
  const processRunning = (count: number): ChatMessagePart[] => [
    ...plan,
    { type: 'process', status: 'running', durationSeconds: null, steps: steps.slice(0, count) },
  ]

  // thinking: the plan part lands first, then the thought steps one at a time.
  if (plan.length) {
    frames.push({ phase: 'thinking', input: '', prompt, parts: plan, hold: 760 })
  }
  for (let i = 1; i <= Math.min(3, beforeApproval); i++) {
    frames.push({
      phase: 'thinking',
      input: '',
      prompt,
      parts: processRunning(i),
      hold: 760,
    })
  }

  // tool: the search and page steps land in two beats.
  if (beforeApproval > 3) {
    frames.push(
      {
        phase: 'tool',
        input: '',
        prompt,
        parts: processRunning(Math.min(4, beforeApproval)),
        hold: 1000,
      },
      { phase: 'tool', input: '', prompt, parts: processRunning(beforeApproval), hold: 420 },
    )
  }

  // approval: the nested agent step asks before writing, and the files and
  // citations land. A later frame settles the approval without a click.
  if (approvalAt >= 0) {
    frames.push({
      phase: 'approval',
      input: '',
      prompt,
      parts: [...processRunning(steps.length), ...settled],
      hold: 1200,
    })
  }

  // answer: the reply streams a chunk at a time under the finished timeline.
  const tail = [...settledPlan, ...processDone, ...settled]
  const words = splitStreamChunks(script.reply)
  let text = ''
  for (const word of words) {
    text += word
    frames.push({
      phase: 'answer',
      input: '',
      prompt,
      parts: [...tail, { type: 'text', text }],
      hold: /\n/.test(word) ? 260 : 38,
    })
  }

  // done: the reply settles, its code block included.
  const reply: ChatMessagePart[] = script.reply
    ? [{ type: 'text', text: replyWithCode(script) }]
    : []
  const parts = [...tail, ...reply]
  frames.push({
    phase: 'done',
    input: '',
    prompt,
    parts: parts.length ? parts : EMPTY_PARTS,
    hold: 0,
  })

  return frames
}

export function useSimulatedTurn({ auto = true, script }: SimulatedTurnOptions = {}): SimulatedTurn {
  const activeScript = resolveDemoScript(script)
  const frames = useMemo(() => buildFrames(activeScript), [activeScript])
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
