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
  modelName: 'DeepSeek V4 Pro',
  process: { steps: [], durationSeconds: 0 },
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
  it('walks idle → typing → thinking → tool → answer → done, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    expect(result.current.phase).toBe('idle')

    const phases = walk(result)

    expect(collapse(phases)).toEqual(['idle', 'typing', 'thinking', 'tool', 'answer', 'done'])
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
    expect([...byPhase.get('answer')!]).toEqual(['streaming'])
    expect([...byPhase.get('done')!]).toEqual(['ready'])
  })

  it('builds the reply as one process part and one text part, in that order', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    walk(result)
    expect(result.current.parts.map((p) => p.type)).toEqual(['process', 'text'])
    const [process, text] = result.current.parts
    expect(process).toMatchObject({ type: 'process', status: 'done', durationSeconds: 9 })
    expect(process?.type === 'process' && process.steps).toHaveLength(5)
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
    expect(Math.max(...counts)).toBe(5)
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
      'answer',
      'done',
    ])
  })

  it('finish() jumps straight to the finished turn', () => {
    const { result } = renderHook(() => useSimulatedTurn({ auto: false }))
    act(() => result.current.advance())
    act(() => result.current.finish())
    expect(result.current.phase).toBe('done')
    expect(result.current.parts.map((p) => p.type)).toEqual(['process', 'text'])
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
      expect(collapse(seen)).toEqual(['idle', 'typing', 'thinking', 'tool', 'answer', 'done'])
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
    expect(screen.queryByRole('button', { name: /sources/ })).toBeNull()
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
