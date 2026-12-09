import { act, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatDemo, ChatDemoView } from '@/components/home/chat-demo'
import {
  DEMO_SCRIPT,
  useSimulatedTurn,
  type DemoPhase,
  type DemoScript,
  type SimulatedTurn,
} from '@/lib/demo'

/** The scripted reply's first sentence, spelled out so a script edit has to update it here. */
const FIRST_SENTENCE = 'Render once per frame, not once per token.'

const EMPTY_SCRIPT: DemoScript = {
  prompt: '',
  reasoning: { steps: [], durationSeconds: 0 },
  sources: [],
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
  it('walks idle → typing → thinking → tool → citations → done, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    expect(result.current.phase).toBe('idle')

    const phases = walk(result)

    expect(collapse(phases)).toEqual(['idle', 'typing', 'thinking', 'tool', 'citations', 'done'])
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
    expect([...byPhase.get('citations')!]).toEqual(['streaming'])
    expect([...byPhase.get('done')!]).toEqual(['ready'])
  })

  it('builds the reply as reasoning, tool call, text, sources and code, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    walk(result)
    expect(result.current.parts.map((p) => p.type)).toEqual([
      'reasoning',
      'tool',
      'text',
      'sources',
      'code',
    ])
    const [reasoning, tool, text] = result.current.parts
    expect(reasoning).toMatchObject({ type: 'reasoning', status: 'done' })
    expect(tool).toMatchObject({ type: 'tool', tool: { status: 'success' } })
    expect(text).toMatchObject({ type: 'text', text: DEMO_SCRIPT.reply })
  })

  it('runs the tool before it succeeds', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    const statuses: string[] = []
    until(
      () => result.current.phase === 'citations',
      () => result.current.advance(),
      () => {
        const tool = result.current.parts.find((p) => p.type === 'tool')
        if (tool?.type === 'tool') statuses.push(tool.tool.status)
      },
    )
    expect(collapse(statuses)).toEqual(['running', 'success'])
  })

  it('reset() mid-stream goes back to an empty idle turn', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    stepTo(result, 'citations')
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
      'citations',
      'done',
    ])
  })

  it('finish() jumps straight to the finished turn', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    act(() => result.current.advance())
    act(() => result.current.finish())
    expect(result.current.phase).toBe('done')
    expect(result.current.parts.at(-1)).toMatchObject({ type: 'code' })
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
      expect(collapse(seen)).toEqual(['idle', 'typing', 'thinking', 'tool', 'citations', 'done'])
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
    expect(screen.getByRole('button', { name: /Thinking and verifying steps/ })).toBeInTheDocument()

    step('tool')
    expect(screen.getByText(DEMO_SCRIPT.tool!.name)).toBeInTheDocument()

    step('citations')
    act(() => turn.current.advance())
    expect(container.textContent).toContain('Render')

    step('done')
    expect(container.textContent).toContain(FIRST_SENTENCE)
    expect(screen.getByRole('button', { name: /3 sources/ })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: DEMO_SCRIPT.code!.filename! })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Source \d$/ })).toHaveLength(3)
  })

  it('renders nothing in the thread for an empty script', () => {
    const { container, turn } = renderDemo(EMPTY_SCRIPT)
    act(() => turn.current.finish())
    expect(container.querySelectorAll('[data-message-id]')).toHaveLength(0)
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
