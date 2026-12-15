import type { DynamicToolUIPart, UIDataTypes, UIMessage, UIMessagePart, UITools } from 'ai'
import { describe, expect, it } from 'vitest'
import * as adapter from '../../src/ai-sdk'
import { toMotetParts, type ChatUIMessage } from '../../src/ai-sdk'

type Part = UIMessagePart<UIDataTypes, UITools>

function message(...parts: Part[]): UIMessage {
  return { id: 'm1', role: 'assistant', parts }
}

function withMetadata(metadata: unknown, ...parts: Part[]): UIMessage {
  return { id: 'm1', role: 'assistant', metadata, parts }
}

function toolPart(state: DynamicToolUIPart['state'], toolName = 'runQuery'): DynamicToolUIPart {
  const base = { type: 'dynamic-tool', toolName, toolCallId: 't1', title: 'Look it up' } as const
  switch (state) {
    case 'approval-requested':
    case 'approval-responded':
      return {
        ...base,
        state,
        input: { q: 1 },
        approval: { id: 'a1', approved: true },
      } as DynamicToolUIPart
    case 'output-available':
      return { ...base, state, input: { q: 1 }, output: { rows: 2 } } as DynamicToolUIPart
    case 'output-error':
      return { ...base, state, input: { q: 1 }, errorText: 'query failed' } as DynamicToolUIPart
    case 'output-denied':
      return { ...base, state, input: { q: 1 } } as DynamicToolUIPart
    default:
      return { ...base, state, input: { q: 1 } } as DynamicToolUIPart
  }
}

describe('toMotetParts', () => {
  it('keeps every text part intact', () => {
    const parts = toMotetParts(
      message({ type: 'text', text: 'One' }, { type: 'text', text: 'Two' }, { type: 'text', text: 'Three' }),
    )
    expect(parts).toEqual([
      { type: 'text', text: 'One' },
      { type: 'text', text: 'Two' },
      { type: 'text', text: 'Three' },
    ])
  })

  it('emits a process part for a reasoning-only turn', () => {
    const parts = toMotetParts(message({ type: 'reasoning', text: 'Hmm', state: 'done' }))
    expect(parts).toEqual([
      {
        type: 'process',
        status: 'done',
        durationSeconds: null,
        steps: [{ id: 'reasoning-0', kind: 'thinking', label: 'Thinking', detail: 'Hmm', status: 'done' }],
      },
    ])
  })

  it('maps reasoning to thinking steps and tools by name', () => {
    const parts = toMotetParts(
      message(
        { type: 'reasoning', text: 'Plan', state: 'streaming' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com' },
        { type: 'text', text: 'Answer' },
        { ...toolPart('output-available', 'searchDocs'), toolCallId: 'a', title: undefined },
        { ...toolPart('output-available', 'openPage'), toolCallId: 'b' },
        { ...toolPart('output-available', 'browse'), toolCallId: 'c' },
        { ...toolPart('output-available', 'runCommand'), toolCallId: 'd' },
        { ...toolPart('output-available', 'bash'), toolCallId: 'e' },
        { ...toolPart('output-available', 'exec'), toolCallId: 'f' },
        { ...toolPart('output-error', 'runQuery'), toolCallId: 'g' },
        { ...toolPart('output-denied', 'runQuery'), toolCallId: 'h' },
        { ...toolPart('input-available', 'runQuery'), toolCallId: 'i' },
      ),
    )

    expect(parts.map((part) => part.type)).toEqual(['process', 'text'])
    const process = parts[0]
    if (process.type !== 'process') throw new Error('expected process part')
    expect(process.steps.map((s) => [s.id, s.kind, s.status])).toEqual([
      ['reasoning-0', 'thinking', 'done'],
      ['a', 'search', 'done'],
      ['b', 'open', 'done'],
      ['c', 'open', 'done'],
      ['d', 'command', 'done'],
      ['e', 'command', 'done'],
      ['f', 'command', 'done'],
      ['g', 'tool', 'error'],
      ['h', 'tool', 'error'],
      ['i', 'tool', 'done'],
    ])
    expect(process.steps[1]).toMatchObject({
      label: 'searchDocs',
      detail: '{"q":1}\n\n{"rows":2}',
    })
    expect(process.steps[2].label).toBe('Look it up')
    expect(process.steps[7].detail).toContain('query failed')
    expect(process.steps[8].detail).toContain('Denied by the user.')
  })

  it('omits the process part when there are no reasoning or tool parts', () => {
    const parts = toMotetParts(
      message(
        { type: 'step-start' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com/a' },
        { type: 'file', mediaType: 'image/png', url: 'https://example.com/x.png' },
        { type: 'data-progress', data: { percent: 20 } },
        { type: 'text', text: 'Answer' },
      ),
    )
    expect(parts).toEqual([{ type: 'text', text: 'Answer' }])
  })

  it('always emits a done process part, even while reasoning streams', () => {
    // An aborted or failed stream leaves reasoning at `streaming`; `ChatMessage`'s
    // `streaming` flag owns liveness, so the adapter never reports `running`.
    const cases: Part[][] = [
      [{ type: 'reasoning', text: 'x', state: 'streaming' }],
      [{ type: 'reasoning', text: 'x', state: 'streaming' }, toolPart('input-streaming')],
      [{ type: 'reasoning', text: 'x', state: 'done' }, toolPart('output-available')],
    ]
    for (const p of cases) {
      const first = toMotetParts(message(...p))[0]
      if (first.type !== 'process') throw new Error('expected process part')
      expect(first.status).toBe('done')
      expect(first.steps.some((step) => step.status === 'running')).toBe(false)
    }
  })

  it('rests non-terminal tool states as done', () => {
    for (const state of ['input-streaming', 'input-available', 'approval-requested', 'approval-responded'] as const) {
      const first = toMotetParts(message(toolPart(state)))[0]
      if (first.type !== 'process') throw new Error('expected process part')
      expect(first.status).toBe('done')
      expect(first.steps[0].status).toBe('done')
    }
  })

  it('uses thoughtFor from options or metadata', () => {
    const reasoning: Part = { type: 'reasoning', text: 'x', state: 'done' }
    const duration = (parts: ReturnType<typeof toMotetParts>) =>
      parts[0].type === 'process' ? parts[0].durationSeconds : undefined

    expect(duration(toMotetParts(withMetadata({ thoughtFor: 12 }, reasoning)))).toBe(12)
    expect(duration(toMotetParts(withMetadata({ thoughtFor: 12 }, reasoning), { thoughtFor: 3 }))).toBe(3)
    expect(duration(toMotetParts(message(reasoning)))).toBeNull()
  })

  it('tolerates unknown metadata and unknown part types', () => {
    const reasoning: Part = { type: 'reasoning', text: 'x', state: 'done' }
    const duration = (parts: ReturnType<typeof toMotetParts>) =>
      parts[0].type === 'process' ? parts[0].durationSeconds : undefined

    expect(duration(toMotetParts(withMetadata({ thoughtFor: '12' }, reasoning)))).toBeNull()
    expect(duration(toMotetParts(withMetadata(null, reasoning)))).toBeNull()
    const unknown = { type: 'something-new' } as unknown as Part
    expect(toMotetParts(message(unknown, { type: 'text', text: 'Hi' }))).toEqual([
      { type: 'text', text: 'Hi' },
    ])
  })

  it('exports ChatUIMessage for hosts with thoughtFor metadata', () => {
    const typed: ChatUIMessage = {
      id: 'm2',
      role: 'assistant',
      metadata: { thoughtFor: 4 },
      parts: [{ type: 'text', text: 'Hi' }],
    }
    expect(toMotetParts(typed)[0]).toEqual({ type: 'text', text: 'Hi' })
  })

  it('exports only toMotetParts at runtime', () => {
    expect(Object.keys(adapter)).toEqual(['toMotetParts'])
  })
})
