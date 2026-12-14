import type { DynamicToolUIPart, UIDataTypes, UIMessage, UIMessagePart, UITools } from 'ai'
import { describe, expect, it } from 'vitest'
import { toMotetParts, toToolCall, type ChatUIMessage } from '../../src/ai-sdk'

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
  it('maps text, reasoning, file and aggregates sources at the end', () => {
    const parts = toMotetParts(
      message(
        { type: 'text', text: 'Answer' },
        { type: 'reasoning', text: 'Still thinking', state: 'streaming' },
        { type: 'reasoning', text: 'Done thinking', state: 'done' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com/a', title: 'A' },
        { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'https://example.com/shot.png' },
        { type: 'text', text: 'More answer' },
        { type: 'source-url', sourceId: 's2', url: 'https://example.com/b' },
      ),
    )

    expect(parts).toEqual([
      { type: 'text', text: 'Answer' },
      { type: 'reasoning', status: 'thinking', text: 'Still thinking', durationSeconds: undefined },
      { type: 'reasoning', status: 'done', text: 'Done thinking', durationSeconds: undefined },
      { type: 'file', name: 'shot.png' },
      { type: 'text', text: 'More answer' },
      {
        type: 'sources',
        sources: [
          { id: 's1', title: 'A', url: 'https://example.com/a' },
          { id: 's2', title: 'https://example.com/b', url: 'https://example.com/b' },
        ],
      },
    ])
  })

  it('maps every tool state to the card status', () => {
    const states = [
      'input-streaming',
      'input-available',
      'approval-requested',
      'approval-responded',
      'output-available',
      'output-error',
      'output-denied',
    ] as const
    const statuses = ['running', 'running', 'running', 'running', 'success', 'error', 'error']

    const parts = toMotetParts(message(...states.map((state) => toolPart(state))))
    expect(parts.map((part) => part.type === 'tool' && part.tool.status)).toEqual(statuses)
  })

  it('pretty-prints tool input and output and shows the denied text', () => {
    const parts = toMotetParts(
      message(toolPart('output-available'), toolPart('output-error'), toolPart('output-denied')),
    )
    const tools = parts.map((part) => (part.type === 'tool' ? part.tool : undefined))

    expect(tools[0]).toMatchObject({
      id: 't1',
      name: 'runQuery',
      description: 'Look it up',
      kind: 'api',
      input: '{\n  "q": 1\n}',
      output: '{\n  "rows": 2\n}',
    })
    expect(tools[1]?.output).toBe('query failed')
    expect(tools[2]?.output).toBe('Denied by the user.')
  })

  it('uses a toolKinds map or callback', () => {
    const built = toMotetParts(message(toolPart('output-available', 'searchDocs')), {
      toolKinds: { searchDocs: 'search' },
    })
    expect(built[0]).toMatchObject({ type: 'tool', tool: { kind: 'search' } })

    const custom = toToolCall(toolPart('output-available', 'runQuery'), {
      toolKinds: (name) => (name === 'runQuery' ? 'code' : undefined),
    })
    expect(custom.kind).toBe('code')
  })

  it('falls back to api kind and keeps denied/error states', () => {
    const parts = toMotetParts(
      message(toolPart('output-denied', 'unknownTool'), toolPart('output-error', 'unknownTool')),
      { toolKinds: { searchDocs: 'search' } },
    )
    expect(parts.map((part) => part.type === 'tool' && part.tool.kind)).toEqual(['api', 'api'])
    expect(parts.map((part) => part.type === 'tool' && part.tool.status)).toEqual(['error', 'error'])

    const viaCallback = toToolCall(toolPart('output-available', 'unknownTool'), {
      toolKinds: () => undefined,
    })
    expect(viaCallback.kind).toBe('api')
  })

  it('ignores non-renderable parts without dropping tool or source parts', () => {
    const parts = toMotetParts(
      message(
        { type: 'step-start' },
        { type: 'source-document', sourceId: 'd1', mediaType: 'application/pdf', title: 'Doc' },
        { type: 'data-progress', data: { percent: 20 } },
        toolPart('output-available'),
        { type: 'text', text: 'Answer' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com/a', title: 'A' },
      ),
    )

    expect(parts.map((part) => part.type)).toEqual(['tool', 'text', 'sources'])
    expect(parts[0]).toMatchObject({ type: 'tool', tool: { id: 't1', name: 'runQuery' } })
    expect(parts[2]).toMatchObject({ type: 'sources', sources: [{ id: 's1', title: 'A' }] })
  })

  it('tolerates unknown or malformed message metadata', () => {
    const reasoning: Part = { type: 'reasoning', text: 'Thinking', state: 'done' }
    const duration = (parts: ReturnType<typeof toMotetParts>) =>
      parts[0].type === 'reasoning' ? parts[0].durationSeconds : undefined

    expect(duration(toMotetParts(message(reasoning)))).toBeUndefined()
    expect(duration(toMotetParts(withMetadata({ thoughtFor: 12 }, reasoning)))).toBe(12)
    expect(duration(toMotetParts(withMetadata({ thoughtFor: '12' }, reasoning)))).toBeUndefined()
    expect(duration(toMotetParts(withMetadata(null, reasoning)))).toBeUndefined()
  })

  it('takes thoughtFor from options before metadata', () => {
    const parts = toMotetParts(withMetadata({ thoughtFor: 12 }, { type: 'reasoning', text: 'X' }), {
      thoughtFor: 3,
    })
    expect(parts[0]).toMatchObject({ type: 'reasoning', durationSeconds: 3 })
  })

  it('maps data parts only when mapData is supplied', () => {
    const data: Part = { type: 'data-progress', data: { percent: 20 } }
    expect(toMotetParts(message(data))).toEqual([])
    expect(toMotetParts(message({ type: 'text', text: 'Answer' }, data), {
      mapData: (part) => part.data,
    })).toEqual([
      { type: 'text', text: 'Answer' },
      { type: 'data', data: { percent: 20 } },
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
})
