import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatDemo, ChatDemoView } from '@/components/home/chat-demo'
import {
  DEMO_SCRIPT,
  DEMO_SCRIPT_ZH,
  buildFrames,
  useSimulatedTurn,
  type DemoPhase,
  type DemoScript,
  type SimulatedTurn,
} from '@/lib/demo'

/** The scripted reply's first sentence, spelled out so a script edit has to update it here. */
const FIRST_SENTENCE = 'Render once per frame, not once per token.'

const EMPTY_SCRIPT: DemoScript = {
  prompt: '',
  modelName: 'DeepSeek V4 Pro',
  planSteps: [],
  process: { steps: [], durationSeconds: 0 },
  artifacts: [],
  sources: [],
  approval: { title: '', description: '', args: {} },
  reply: '',
}

/** Calls `advance()` until `done`, recording the phase after every step (and the start). */
function walk(result: { current: SimulatedTurn }): DemoPhase[] {
  const seen: DemoPhase[] = [result.current.phase]
  until(
    () => result.current.phase === 'done',
    () => result.current.advance(),
    () => seen.push(result.current.phase),
  )
  return seen
}

const collapse = <T,>(items: T[]) => items.filter((p, i) => p !== items[i - 1])

/**
 * Runs `step` (inside `act`) until `done()` holds, calling `after` once the
 * step's updates have flushed. Fails instead of spinning forever.
 */
function until(done: () => boolean, step: () => void, after?: () => void, limit = 2000) {
  for (let i = 0; i < limit && !done(); i++) {
    act(step)
    after?.()
  }
  if (!done()) throw new Error(`condition not reached after ${limit} steps`)
}

/** Advances the turn until it reaches `phase`. */
const stepTo = (turn: { current: SimulatedTurn }, phase: DemoPhase) =>
  until(
    () => turn.current.phase === phase,
    () => turn.current.advance(),
  )

/** Renders the home page's demo view, driven by the hook, and hands back the live turn. */
function renderDemo(script?: DemoScript) {
  const ref: { current: SimulatedTurn } = { current: undefined as unknown as SimulatedTurn }
  function Harness() {
    const turn = useSimulatedTurn({ auto: false, script })
    ref.current = turn
    return <ChatDemoView turn={turn} lang="en" />
  }
  const view = render(<Harness />)
  return { ...view, turn: ref }
}

describe('useSimulatedTurn', () => {
  it('walks idle → typing → thinking → tool → approval → answer → done, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    expect(result.current.phase).toBe('idle')

    const phases = walk(result)

    expect(collapse(phases)).toEqual(['idle', 'typing', 'thinking', 'tool', 'approval', 'answer', 'done'])
  })

  it('stays on done once it gets there', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    walk(result)
    const parts = result.current.parts
    act(() => result.current.advance())
    expect(result.current.phase).toBe('done')
    expect(result.current.parts).toBe(parts)
  })

  it('types the prompt into the composer, then submits it', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    expect(result.current.input).toBe('')
    expect(result.current.prompt).toBeNull()

    act(() => result.current.advance())
    expect(result.current.phase).toBe('typing')
    expect(DEMO_SCRIPT.prompt.startsWith(result.current.input)).toBe(true)
    expect(result.current.input.length).toBeGreaterThan(0)

    until(
      () => result.current.phase !== 'typing',
      () => result.current.advance(),
    )
    expect(result.current.prompt).toBe(DEMO_SCRIPT.prompt)
    expect(result.current.input).toBe('')
  })

  it('reports streaming between submit and done, and ready otherwise', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    const byPhase = new Map<DemoPhase, Set<string>>()
    const record = () => {
      const set = byPhase.get(result.current.phase) ?? new Set()
      set.add(result.current.status)
      byPhase.set(result.current.phase, set)
    }
    record()
    until(
      () => result.current.phase === 'done',
      () => result.current.advance(),
      record,
    )
    expect([...byPhase.get('idle')!]).toEqual(['ready'])
    expect([...byPhase.get('typing')!]).toEqual(['ready'])
    expect([...byPhase.get('thinking')!]).toEqual(['streaming'])
    expect([...byPhase.get('tool')!]).toEqual(['streaming'])
    expect([...byPhase.get('approval')!]).toEqual(['streaming'])
    expect([...byPhase.get('answer')!]).toEqual(['streaming'])
    expect([...byPhase.get('done')!]).toEqual(['ready'])
  })

  it('builds the finished turn from five parts, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    walk(result)
    expect(result.current.parts.map((p) => p.type)).toEqual([
      'plan',
      'process',
      'artifact',
      'sources',
      'text',
    ])
    const [, process, , , text] = result.current.parts
    expect(process).toMatchObject({ type: 'process', status: 'done', durationSeconds: 9 })
    expect(process?.type === 'process' && process.steps).toHaveLength(DEMO_SCRIPT.process.steps.length)
    // The code block is appended to the reply as fenced Markdown, so the answer
    // stays a single text part.
    expect(text?.type === 'text' && text.text.startsWith(DEMO_SCRIPT.reply)).toBe(true)
    expect(text?.type === 'text' && text.text).toContain(
      `\`\`\`${DEMO_SCRIPT.code!.language}\n${DEMO_SCRIPT.code!.code}`,
    )
  })

  it('streams process steps into one running timeline, then marks it done', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    const statuses: string[] = []
    const counts: number[] = []
    until(
      () => result.current.phase === 'answer',
      () => result.current.advance(),
      () => {
        const process = result.current.parts.find((p) => p.type === 'process')
        if (process?.type === 'process') {
          statuses.push(process.status)
          counts.push(process.steps.length)
        }
      },
    )
    expect(collapse(statuses)).toEqual(['running', 'done'])
    expect(counts[0]).toBe(1)
    expect(Math.max(...counts)).toBe(DEMO_SCRIPT.process.steps.length)
  })

  it('lands plan, artifact and sources parts before the answer', () => {
    const frames = buildFrames(DEMO_SCRIPT)
    const answerAt = frames.findIndex((f) => f.phase === 'answer')
    expect(answerAt).toBeGreaterThan(0)

    const before = frames.slice(0, answerAt)
    expect(before.at(-1)?.phase).toBe('approval')
    expect(before.at(-1)?.parts.map((p) => p.type)).toEqual([
      'plan',
      'process',
      'artifact',
      'sources',
    ])
    // The plan part lands on its own frame before the process steps start.
    expect(before.slice(0, -1).some((f) => f.parts.map((p) => p.type).join() === 'plan')).toBe(true)
    expect(before.some((f) => f.parts.some((p) => p.type === 'text'))).toBe(false)

    const streamingText = frames[answerAt].parts.find((p) => p.type === 'text')
    expect(streamingText?.type === 'text' && streamingText.text.length).toBeGreaterThan(0)
    expect(frames.at(-1)?.parts.map((p) => p.type)).toEqual([
      'plan',
      'process',
      'artifact',
      'sources',
      'text',
    ])
  })

  it('shows the waiting step inside nested agent children', () => {
    const frames = buildFrames(DEMO_SCRIPT)
    const processStatus = (frame: (typeof frames)[number]) => {
      const process = frame.parts.find((p) => p.type === 'process')
      return process?.type === 'process' ? process.status : undefined
    }
    const waitingChild = (step: { children?: { status?: string; detail?: string }[] }) =>
      step.children?.find((child) => child.status === 'waiting' && child.detail !== undefined)
    const agentOf = (frame: (typeof frames)[number]) => {
      const process = frame.parts.find((p) => p.type === 'process')
      return process?.type === 'process'
        ? process.steps.find((step) => step.kind === 'agent')
        : undefined
    }

    const approval = frames.find((f) => f.phase === 'approval')
    expect(approval).toBeDefined()
    expect(processStatus(approval!)).toBe('running')
    expect(waitingChild(agentOf(approval!) ?? {})).toBeDefined()

    expect(processStatus(frames.at(-1)!)).toBe('done')
    expect(waitingChild(agentOf(frames.at(-1)!) ?? {})).toBeDefined()
  })

  it('emits the same part shape in both locales', () => {
    // The reply streams in different numbers of chunks per locale, so compare
    // the shapes it settles into, not every streaming frame.
    const shape = (frames: ReturnType<typeof buildFrames>) => ({
      phases: collapse(frames.map((f) => f.phase)),
      parts: collapse(frames.map((f) => f.parts.map((p) => p.type).join('|'))),
      done: frames.at(-1)?.parts.map((p) => p.type),
    })
    expect(shape(buildFrames(DEMO_SCRIPT_ZH))).toEqual(shape(buildFrames(DEMO_SCRIPT)))

    expect(DEMO_SCRIPT_ZH.planSteps.map((s) => s.id)).toEqual(DEMO_SCRIPT.planSteps.map((s) => s.id))
    expect(DEMO_SCRIPT_ZH.artifacts.map((a) => a.id)).toEqual(DEMO_SCRIPT.artifacts.map((a) => a.id))
    expect(DEMO_SCRIPT_ZH.sources.map((s) => s.id)).toEqual(DEMO_SCRIPT.sources.map((s) => s.id))
    expect(DEMO_SCRIPT_ZH.process.steps.map((s) => s.id)).toEqual(
      DEMO_SCRIPT.process.steps.map((s) => s.id),
    )
    expect(DEMO_SCRIPT_ZH.process.steps.map((s) => s.children?.map((c) => c.id))).toEqual(
      DEMO_SCRIPT.process.steps.map((s) => s.children?.map((c) => c.id)),
    )
    expect(DEMO_SCRIPT_ZH.approval.args).toEqual(DEMO_SCRIPT.approval.args)
    // Prose is translated, while identifiers stay as they are.
    expect(DEMO_SCRIPT_ZH.approval.description).not.toBe(DEMO_SCRIPT.approval.description)
    expect(DEMO_SCRIPT_ZH.planSteps[0].label).not.toBe(DEMO_SCRIPT.planSteps[0].label)
  })

  it('reset() mid-stream goes back to an empty idle turn', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    stepTo(result, 'answer')
    act(() => result.current.advance())

    act(() => result.current.reset())

    expect(result.current.phase).toBe('idle')
    expect(result.current.status).toBe('ready')
    expect(result.current.parts).toEqual([])
    expect(result.current.input).toBe('')
    expect(result.current.prompt).toBeNull()
    expect(collapse(walk(result))).toEqual([
      'idle',
      'typing',
      'thinking',
      'tool',
      'approval',
      'answer',
      'done',
    ])
  })

  it('finish() jumps straight to the finished turn', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    act(() => result.current.advance())
    act(() => result.current.finish())
    expect(result.current.phase).toBe('done')
    expect(result.current.parts.map((p) => p.type)).toEqual([
      'plan',
      'process',
      'artifact',
      'sources',
      'text',
    ])
    expect(result.current.parts.at(-1)).toMatchObject({ type: 'text' })
  })

  it('treats an empty script as idle → done', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false, script: EMPTY_SCRIPT }))
    expect(collapse(walk(result))).toEqual(['idle', 'done'])
    expect(result.current.parts).toEqual([])
    expect(result.current.prompt).toBeNull()
  })

  describe('auto', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('plays the whole turn on its own', () => {
      vi.useFakeTimers()
      const { result } = renderHook(() => useSimulatedTurn())
      expect(result.current.phase).toBe('idle')
      const seen: DemoPhase[] = [result.current.phase]
      until(
        () => result.current.phase === 'done',
        () => vi.advanceTimersToNextTimer(),
        () => seen.push(result.current.phase),
      )
      expect(collapse(seen)).toEqual(['idle', 'typing', 'thinking', 'tool', 'approval', 'answer', 'done'])
      expect(vi.getTimerCount()).toBe(0)
    })

    it('reset() mid-stream restarts from idle without a second timer', () => {
      vi.useFakeTimers()
      const { result } = renderHook(() => useSimulatedTurn())
      until(
        () => result.current.phase === 'tool',
        () => vi.advanceTimersToNextTimer(),
      )

      act(() => result.current.reset())

      expect(result.current.phase).toBe('idle')
      expect(vi.getTimerCount()).toBe(1)
    })

    it('does nothing with auto off', () => {
      vi.useFakeTimers()
      const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
      act(() => vi.advanceTimersByTime(60_000))
      expect(result.current.phase).toBe('idle')
      expect(vi.getTimerCount()).toBe(0)
    })
  })
})

describe('home page chat demo', () => {
  it("renders the scripted reply's first sentence once the turn is done", () => {
    const { container, turn } = renderDemo()
    expect(container.textContent).not.toContain(FIRST_SENTENCE)

    act(() => turn.current.finish())

    expect(container.textContent).toContain(FIRST_SENTENCE)
  })

  it('shows each phase with the matching Motet component', () => {
    const { container, turn } = renderDemo()
    const step = (to: DemoPhase) => stepTo(turn, to)

    step('typing')
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue(turn.current.input)

    step('thinking')
    expect(screen.getByText(DEMO_SCRIPT.prompt)).toBeInTheDocument()
    // The plan part lands on the first thinking frame; one more beat starts the timeline.
    act(() => turn.current.advance())
    expect(screen.getByRole('button', { name: /Working/ })).toBeInTheDocument()
    expect(screen.getAllByText('DeepSeek V4 Pro').length).toBeGreaterThan(0)

    step('tool')
    expect(screen.getByText(/Searched the web/)).toBeInTheDocument()

    step('answer')
    expect(container.textContent).toContain('Render')
    // The reply is still arriving: the cursor sits at the end of the text part.
    expect(container.querySelector('.motet-streaming-cursor')).not.toBeNull()

    step('done')
    expect(container.textContent).toContain(FIRST_SENTENCE)
    expect(screen.getByRole('button', { name: /Worked for 9s/ })).toBeInTheDocument()
    expect(container.querySelector('.motet-streaming-cursor')).toBeNull()
    // The script's code block arrives as fenced Markdown: a bare fence names no
    // file, so CodeBlock labels the region by language.
    const code = screen.getByRole('region', { name: `${DEMO_SCRIPT.code!.language} code` })
    expect(code).toHaveTextContent('export function frameBatch')
    // The script's sources part settles into a citation popover on the done frame.
    expect(screen.getByRole('button', { name: /sources/ })).toBeInTheDocument()
  })

  it('leaves the composer toolbar to the host: mode chips only, no picker or extra chip', () => {
    const { turn } = renderDemo()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'DeepSeek V4 Pro' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Deep search' })).toBeNull()
    for (const name of ['Think', 'Search']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
    }

    stepTo(turn, 'thinking')
    // Streaming never disables a mode chip.
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled()
  })

  it('renders nothing in the thread for an empty script', () => {
    const { container, turn } = renderDemo(EMPTY_SCRIPT)
    act(() => turn.current.finish())
    expect(container.querySelectorAll('[data-message-id]')).toHaveLength(0)
  })

  it('renders the waiting step as a pending ToolApproval during approval', () => {
    const { container, turn } = renderDemo()
    stepTo(turn, 'approval')

    // A step's body is mounted only when its row is expanded.
    fireEvent.click(screen.getByRole('button', { name: /Write file: frame-batch.ts/ }))

    const card = container.querySelector('[data-slot="tool-approval"]')
    expect(card).toHaveAttribute('data-status', 'pending')
    expect(card).toHaveTextContent(DEMO_SCRIPT.approval.title)
    expect(card).toHaveTextContent(DEMO_SCRIPT.approval.description)
    expect(container.querySelector('[data-slot="tool-approval-args"]')).toHaveTextContent(
      'frame-batch.ts',
    )
    for (const name of ['Approve', 'Deny']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('shows approved status without clickable actions once done', () => {
    const { container, turn } = renderDemo()
    stepTo(turn, 'done')

    // The timeline auto-collapses on done, so expand its header and the
    // waiting row before asserting: the card must really be on screen.
    fireEvent.click(screen.getByRole('button', { name: /Worked for 9s/ }))
    fireEvent.click(screen.getByRole('button', { name: /Write file: frame-batch.ts/ }))

    const card = container.querySelector('[data-slot="tool-approval"]')
    expect(card).toHaveAttribute('data-status', 'approved')
    expect(card).toHaveTextContent('Approved')
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Deny' })).toBeNull()
  })

  it('keeps ordinary step details visible (renderDetail fallback)', () => {
    const { container, turn } = renderDemo()
    stepTo(turn, 'approval')
    fireEvent.click(screen.getByRole('button', { name: /Write file: frame-batch.ts/ }))
    expect(container.querySelector('[data-slot="tool-approval"]')).toBeInTheDocument()

    // Returning undefined for a non-waiting step leaves the timeline's
    // default step body in place.
    fireEvent.click(screen.getByRole('button', { name: /The user asks why fast tokens/ }))
    expect(
      screen.getByText(
        'I need to check how React batches streamed state updates and find a reliable source.',
      ),
    ).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="tool-approval"]')).toHaveLength(1)
  })

  it('only the thread scrolls', () => {
    const { container } = renderDemo()
    const thread = screen.getByRole('log')
    expect(thread).toHaveAttribute('data-slot', 'conversation')
    expect(thread).toHaveClass('overflow-y-auto', 'overscroll-contain')
    expect(container.querySelector('.motet')).toHaveClass('overflow-hidden')

    // Scrolling away from the bottom offers a follow button inside the log.
    Object.defineProperty(thread, 'scrollHeight', { configurable: true, writable: true, value: 1000 })
    Object.defineProperty(thread, 'clientHeight', { configurable: true, writable: true, value: 400 })
    Object.defineProperty(thread, 'scrollTop', { configurable: true, writable: true, value: 0 })
    thread.scrollTop = 100
    fireEvent.scroll(thread)
    expect(within(thread).getByRole('button', { name: 'Scroll to bottom' })).toBeInTheDocument()
  })

  describe('ChatDemo (the component the home page mounts)', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('plays the same scripted turn through to the first sentence', () => {
      vi.useFakeTimers()
      const { container } = render(<ChatDemo lang="en" />)
      until(
        () => Boolean(container.textContent?.includes(FIRST_SENTENCE)),
        () => vi.advanceTimersToNextTimer(),
      )
      expect(container.textContent).toContain(FIRST_SENTENCE)
    })

    it('renders inside a .motet surface', () => {
      const { container } = render(<ChatDemo lang="en" />)
      expect(container.querySelector('.motet')).toHaveAttribute('data-mt-theme', 'obsidian')
    })
  })
})
