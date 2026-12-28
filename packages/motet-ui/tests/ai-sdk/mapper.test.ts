import type { DynamicToolUIPart, UIDataTypes, UIMessage, UIMessagePart, UITools } from 'ai'
import { describe, expect, it } from 'vitest'
import type { ArtifactFile, ChatMessagePart, PlanStep } from '../../src/ai'
import * as adapter from '../../src/ai-sdk'
import { toMotetParts, type ChatUIMessage, type MotetPartRules } from '../../src/ai-sdk'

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

    expect(parts.map((part) => part.type)).toEqual(['process', 'text', 'sources'])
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
      ['g', 'toolCall', 'error'],
      ['h', 'toolCall', 'error'],
      ['i', 'toolCall', 'done'],
    ])
    expect(process.steps[1]).toMatchObject({
      label: 'searchDocs',
      detail: '{"q":1}\n\n{"rows":2}',
    })
    expect(process.steps[2].label).toBe('Look it up')
    expect(process.steps[7].detail).toContain('query failed')
    expect(process.steps[8].detail).toContain('Denied by the user.')
  })

  it('maps file parts before text', () => {
    const parts = toMotetParts(
      message(
        { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' },
        { type: 'text', text: 'What is this?' },
      ),
    )
    expect(parts).toEqual([
      { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' },
      { type: 'text', text: 'What is this?' },
    ])
  })

  it('maps a file part with only mediaType and url', () => {
    const parts = toMotetParts(
      message({ type: 'file', mediaType: 'image/png', url: 'https://example.com/x.png' }),
    )
    expect(parts).toEqual([{ type: 'file', mediaType: 'image/png', url: 'https://example.com/x.png' }])
  })

  it('keeps file parts alongside process and sources', () => {
    const parts = toMotetParts(
      message(
        { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf', url: 'https://example.com/report.pdf' },
        { type: 'reasoning', text: 'Plan', state: 'done' },
        { type: 'text', text: 'Answer.' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com/a', title: 'A' },
      ),
    )
    expect(parts).toEqual([
      { type: 'file', mediaType: 'application/pdf', filename: 'report.pdf', url: 'https://example.com/report.pdf' },
      {
        type: 'process',
        status: 'done',
        durationSeconds: null,
        steps: [{ id: 'reasoning-0', kind: 'thinking', label: 'Thinking', detail: 'Plan', status: 'done' }],
      },
      { type: 'text', text: 'Answer.' },
      { type: 'sources', sources: [{ id: 's1', title: 'A', url: 'https://example.com/a' }] },
    ])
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
    expect(parts).toEqual([
      { type: 'file', mediaType: 'image/png', url: 'https://example.com/x.png' },
      { type: 'text', text: 'Answer' },
      { type: 'sources', sources: [{ id: 's1', title: 'https://example.com/a', url: 'https://example.com/a' }] },
    ])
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

  it('emits a sources part from source-url parts', () => {
    const parts = toMotetParts(
      message(
        { type: 'text', text: 'Answer.' },
        { type: 'source-url', sourceId: 's1', url: 'https://x.test/a', title: 'A' },
        { type: 'source-url', sourceId: '', url: 'https://x.test/b' },
      ),
    )
    expect(parts.at(-1)).toEqual({
      type: 'sources',
      sources: [
        { id: 's1', title: 'A', url: 'https://x.test/a' },
        { id: 'https://x.test/b', title: 'https://x.test/b', url: 'https://x.test/b' },
      ],
    })
  })

  it('deduplicates source-url parts', () => {
    const parts = toMotetParts(
      message(
        { type: 'source-url', sourceId: 's1', url: 'https://x.test/a', title: 'A' },
        { type: 'source-url', sourceId: 's2', url: 'https://x.test/a', title: 'A again' },
      ),
    )
    expect(parts.at(-1)).toMatchObject({ type: 'sources', sources: [{ id: 's1', title: 'A', url: 'https://x.test/a' }] })
  })

  it('skips non-http source urls', () => {
    const parts = toMotetParts(
      message(
        { type: 'source-url', sourceId: 'bad', url: 'javascript:alert(1)' },
        { type: 'source-url', sourceId: 'rel', url: '/relative' },
      ),
    )
    expect(parts.some((part) => part.type === 'sources')).toBe(false)
  })

  it('passes the part index to a reasoning rule', () => {
    const parts = toMotetParts(
      message({ type: 'text', text: 'A' }, { type: 'reasoning', text: 'x', state: 'done' }),
      { rules: { reasoning: (_part, index) => ({ id: `custom-${index}`, kind: 'thinking', label: 'x' }) } },
    )
    expect(parts[0]).toMatchObject({ type: 'process', steps: [{ id: 'custom-1' }] })
  })

  it('lets rules own the reasoning step', () => {
    const parts = toMotetParts(
      message({ type: 'reasoning', text: 'First line\n\nSecond', state: 'streaming' }, { type: 'text', text: 'Answer' }),
      {
        rules: {
          reasoning: (part) => ({
            id: 'mine',
            kind: 'thinking',
            label: `Thought: ${part.text.split('\n')[0]}`,
            detail: part.text,
            status: part.state === 'streaming' ? 'running' : undefined,
          }),
        },
      },
    )
    expect(parts).toEqual([
      {
        type: 'process',
        status: 'done',
        durationSeconds: null,
        steps: [
          { id: 'mine', kind: 'thinking', label: 'Thought: First line', detail: 'First line\n\nSecond', status: 'running' },
        ],
      },
      { type: 'text', text: 'Answer' },
    ])
  })

  it('lets rules map a tool part into steps and citations', () => {
    const parts = toMotetParts(
      message({ type: 'text', text: 'Answer.' }, { ...toolPart('output-available', 'webSearch'), toolCallId: 't9' }),
      {
        rules: {
          tool: (part) => ({
            steps: [{ id: `${part.toolCallId}-q0`, kind: 'search', label: 'Searched the web: x' }],
            sources: [
              { id: '', title: 'X', url: 'https://x.test/p', favicon: 'https://cdn.test/f.ico' },
              { id: '', title: 'Bad', url: 'javascript:alert(1)' },
            ],
          }),
        },
      },
    )
    expect(parts).toEqual([
      {
        type: 'process',
        status: 'done',
        durationSeconds: null,
        steps: [{ id: 't9-q0', kind: 'search', label: 'Searched the web: x' }],
      },
      { type: 'text', text: 'Answer.' },
      {
        type: 'sources',
        sources: [{ id: 'https://x.test/p', title: 'X', url: 'https://x.test/p', favicon: 'https://cdn.test/f.ico' }],
      },
    ])
  })

  it('lets rules pick one answer and turn earlier text into notes', () => {
    const parts = toMotetParts(
      message(
        { type: 'reasoning', text: 'Plan', state: 'done' },
        { type: 'text', text: 'Looking it up.' },
        { type: 'text', text: '   ' },
        { type: 'text', text: 'Done.' },
      ),
      { rules: { answer: (texts) => texts.reduce((last, text, index) => (text.trim() ? index : last), -1) } },
    )
    expect(parts).toEqual([
      {
        type: 'process',
        status: 'done',
        durationSeconds: null,
        steps: [
          { id: 'reasoning-0', kind: 'thinking', label: 'Thinking', detail: 'Plan', status: 'done' },
          { id: 'note-1', kind: 'note', label: 'Looking it up.' },
        ],
      },
      { type: 'text', text: 'Done.' },
    ])
  })

  it('drops notes and keeps the text when a turn has no real steps', () => {
    const parts = toMotetParts(
      message({ type: 'text', text: 'One' }, { type: 'text', text: '  ' }, { type: 'text', text: 'Two' }),
      { rules: { answer: (texts) => texts.reduce((last, text, index) => (text.trim() ? index : last), -1) } },
    )
    expect(parts).toEqual([{ type: 'text', text: 'One' }, { type: 'text', text: 'Two' }])
  })

  it('normalizes urls before validation and deduplication', () => {
    const parts = toMotetParts(
      message(
        { type: 'source-url', sourceId: 'a', url: 'https://x.test/p#one', title: 'A' },
        { type: 'source-url', sourceId: 'b', url: 'https://x.test/p#two', title: 'B' },
        { type: 'source-url', sourceId: 'c', url: 'javascript:alert(1)' },
      ),
      { rules: { url: (url) => url.split('#')[0] } },
    )
    expect(parts.at(-1)).toEqual({
      type: 'sources',
      sources: [{ id: 'a', title: 'A', url: 'https://x.test/p' }],
    })
  })

  it('reads a host-defined duration from metadata', () => {
    const reasoning: Part = { type: 'reasoning', text: 'x', state: 'done' }
    const rules = {
      duration: (metadata: unknown) => {
        const seconds = (metadata as { durationSeconds?: unknown } | null | undefined)?.durationSeconds
        return typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 ? seconds : null
      },
    }
    const durationOf = (parts: ReturnType<typeof toMotetParts>) =>
      parts[0].type === 'process' ? parts[0].durationSeconds : undefined

    expect(durationOf(toMotetParts(withMetadata({ durationSeconds: 7.5 }, reasoning), { rules }))).toBe(7.5)
    expect(durationOf(toMotetParts(withMetadata({ durationSeconds: 7.5 }, reasoning), { rules, thoughtFor: 3 }))).toBe(3)
    expect(durationOf(toMotetParts(withMetadata({ durationSeconds: '7' }, reasoning), { rules }))).toBeNull()
  })

  it('treats each plan part as a full snapshot, the last one winning', () => {
    const plan: Record<string, PlanStep[]> = {
      p1: [
        { id: '1', label: 'Read the files', status: 'completed' },
        { id: '2', label: 'Write a report', status: 'pending' },
      ],
      p2: [
        { id: '2', label: 'Write a report', status: 'in_progress' },
        { id: '3', label: 'Check the report', status: 'pending' },
      ],
    }
    const parts = toMotetParts(
      message(
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p1' },
        { type: 'text', text: 'Answer.' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p2' },
      ),
      { rules: { tool: (part) => ({ parts: [{ type: 'plan', steps: plan[part.toolCallId] }] }) } },
    )

    expect(parts.filter((part) => part.type === 'plan')).toHaveLength(1)
    expect(parts).toEqual([
      {
        type: 'plan',
        // p1's step 1 was removed by p2's snapshot; nothing is merged in.
        steps: [
          { id: '2', label: 'Write a report', status: 'in_progress' },
          { id: '3', label: 'Check the report', status: 'pending' },
        ],
      },
      { type: 'text', text: 'Answer.' },
    ])
  })

  it('lets a later plan snapshot remove and replace steps without clearing artifacts', () => {
    const artifact: ArtifactFile = { id: 'report.md', name: 'report.md', mediaType: 'text/markdown' }
    const snapshots: Record<string, PlanStep[]> = {
      p1: [
        { id: '1', label: 'Read', status: 'completed' },
        { id: '2', label: 'Write', status: 'pending' },
      ],
      p2: [
        { id: '1', label: 'Read (replaced)', status: 'in_progress' },
        { id: '3', label: 'Check', status: 'pending' },
      ],
      p3: [],
    }
    const parts = toMotetParts(
      message(
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p1' },
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'w1' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p2' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p3' },
      ),
      {
        rules: {
          tool: (part) => ({
            parts:
              part.toolCallId === 'w1'
                ? [{ type: 'artifact', artifacts: [artifact] }]
                : [{ type: 'plan', steps: snapshots[part.toolCallId] }],
          }),
        },
      },
    )
    // The final (empty) snapshot clears the plan; artifacts still accumulate.
    expect(parts).toEqual([{ type: 'artifact', artifacts: [artifact] }])

    const withoutLast = toMotetParts(
      message(
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p1' },
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'w1' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'p2' },
      ),
      {
        rules: {
          tool: (part) => ({
            parts:
              part.toolCallId === 'w1'
                ? [{ type: 'artifact', artifacts: [artifact] }]
                : [{ type: 'plan', steps: snapshots[part.toolCallId] }],
          }),
        },
      },
    )
    expect(withoutLast).toEqual([
      {
        type: 'plan',
        steps: [
          { id: '1', label: 'Read (replaced)', status: 'in_progress' },
          { id: '3', label: 'Check', status: 'pending' },
        ],
      },
      { type: 'artifact', artifacts: [artifact] },
    ])
  })

  it('keeps the last plan part when one tool result declares several', () => {
    const parts = toMotetParts(message(toolPart('output-available', 'updatePlan')), {
      rules: {
        tool: () => ({
          parts: [
            { type: 'plan', steps: [{ id: '1', label: 'Old', status: 'pending' }] },
            { type: 'plan', steps: [{ id: '2', label: 'New', status: 'completed' }] },
          ],
        }),
      },
    })
    expect(parts).toEqual([
      { type: 'plan', steps: [{ id: '2', label: 'New', status: 'completed' }] },
    ])
  })

  it('merges artifact parts and keeps the unified diff', () => {
    const report: ArtifactFile = {
      id: 'report.md',
      name: 'report.md',
      mediaType: 'text/markdown',
      size: 12,
      diff: { before: '# Old\nline\n', after: '# New\nline\n' },
    }
    const notes: ArtifactFile = { id: 'notes.md', name: 'notes.md', mediaType: 'text/plain', size: 5 }
    const updated: ArtifactFile = {
      ...report,
      size: 20,
      diff: { before: '# New\nline\n', after: '# Final\nline\n' },
    }
    const parts = toMotetParts(
      message(
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'w1' },
        { ...toolPart('output-available', 'editFile'), toolCallId: 'w2' },
        { type: 'text', text: 'Answer.' },
      ),
      {
        rules: {
          tool: (part) => ({
            parts: [
              { type: 'artifact', artifacts: part.toolCallId === 'w1' ? [report] : [updated, notes] },
            ],
          }),
        },
      },
    )

    expect(parts.filter((part) => part.type === 'artifact')).toHaveLength(1)
    expect(parts[0]).toEqual({ type: 'artifact', artifacts: [updated, notes] })
    const artifact = parts[0]
    if (artifact.type !== 'artifact') throw new Error('expected artifact part')
    expect(artifact.artifacts[0].diff).toEqual({ before: '# New\nline\n', after: '# Final\nline\n' })
    expect(parts.at(-1)).toEqual({ type: 'text', text: 'Answer.' })
  })

  it('ignores tool results without parts', () => {
    const parts = toMotetParts(
      message(
        { ...toolPart('output-available', 'webSearch'), toolCallId: 'a' },
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'b' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'c' },
        { type: 'text', text: 'Answer.' },
      ),
      {
        rules: {
          tool: (part) => {
            if (part.toolCallId === 'a') {
              return {
                steps: [{ id: 'a-q0', kind: 'search', label: 'Searched the web: x' }],
                sources: [{ id: '', title: 'X', url: 'https://x.test/p' }],
              }
            }
            if (part.toolCallId === 'b') return { parts: [] }
            return { parts: [{ type: 'plan', steps: [] }, { type: 'artifact', artifacts: [] }] }
          },
        },
      },
    )

    expect(parts.map((part) => part.type)).toEqual(['process', 'text', 'sources'])
    expect(parts[0]).toMatchObject({ type: 'process', steps: [{ id: 'a-q0' }] })
    expect(toMotetParts(message(toolPart('output-available'))).map((part) => part.type)).toEqual(['process'])
  })

  it('keeps file process text sources order with new parts', () => {
    const parts = toMotetParts(
      message(
        { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' },
        { type: 'reasoning', text: 'Plan', state: 'done' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'plan' },
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'write' },
        { type: 'text', text: 'Answer.' },
        { type: 'source-url', sourceId: 's1', url: 'https://x.test/a', title: 'A' },
      ),
      {
        rules: {
          tool: (part) => ({
            steps: [{ id: `${part.toolCallId}-step`, kind: 'tool', label: 'Ran' }],
            parts:
              part.toolCallId === 'plan'
                ? [{ type: 'plan', steps: [{ id: '1', label: 'Read', status: 'completed' }] }]
                : [{ type: 'artifact', artifacts: [{ id: 'report.md', name: 'report.md', mediaType: 'text/markdown' }] }],
          }),
        },
      },
    )

    expect(parts.map((part) => part.type)).toEqual(['file', 'plan', 'artifact', 'process', 'text', 'sources'])
    expect(parts[0]).toEqual({ type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' })
    expect(parts[3]).toMatchObject({
      type: 'process',
      status: 'done',
      steps: [{ id: 'reasoning-0' }, { id: 'plan-step' }, { id: 'write-step' }],
    })
    expect(parts[4]).toEqual({ type: 'text', text: 'Answer.' })
    expect(parts.at(-1)).toEqual({ type: 'sources', sources: [{ id: 's1', title: 'A', url: 'https://x.test/a' }] })
  })

  it('existing rules and dedup behaviour unchanged', () => {
    const ignored: ChatMessagePart[] = [
      { type: 'text', text: 'Injected' },
      { type: 'sources', sources: [{ id: 'bad', title: 'bad', url: 'https://bad.test/' }] },
    ]
    const parts = toMotetParts(
      withMetadata(
        { thoughtFor: 12 },
        { type: 'reasoning', text: 'First line\n\nSecond', state: 'streaming' },
        { type: 'text', text: 'Looking it up.' },
        { ...toolPart('output-available', 'webSearch'), toolCallId: 't9' },
        { type: 'source-url', sourceId: 's1', url: 'https://x.test/p#one', title: 'A' },
        { type: 'source-url', sourceId: 's2', url: 'javascript:alert(1)' },
        { type: 'text', text: 'Done.' },
      ),
      {
        rules: {
          reasoning: (part) => ({ id: 'mine', kind: 'thinking', label: 'Thought: First line', detail: part.text }),
          tool: () => ({
            steps: [{ id: 't9-q0', kind: 'search', label: 'Searched the web: x' }],
            sources: [
              { id: '', title: 'X', url: 'https://x.test/p#two' },
              { id: '', title: 'Bad', url: 'javascript:alert(1)' },
            ],
            parts: ignored,
          }),
          answer: (texts) => texts.reduce((last, text, index) => (text.trim() ? index : last), -1),
          url: (url) => url.split('#')[0],
          duration: () => 7.5,
        },
      },
    )

    expect(parts).toEqual([
      {
        type: 'process',
        status: 'done',
        durationSeconds: 7.5,
        steps: [
          { id: 'mine', kind: 'thinking', label: 'Thought: First line', detail: 'First line\n\nSecond' },
          { id: 'note-1', kind: 'note', label: 'Looking it up.' },
          { id: 't9-q0', kind: 'search', label: 'Searched the web: x' },
        ],
      },
      { type: 'text', text: 'Done.' },
      { type: 'sources', sources: [{ id: 'https://x.test/p', title: 'X', url: 'https://x.test/p' }] },
    ])
  })

  function steeringPart(id: unknown, ...content: unknown[]): Part {
    return { type: 'steering-message', id, parts: content } as unknown as Part
  }

  it('maps steering-message text parts to a delivered interjection before the answer', () => {
    const parts = toMotetParts(
      message(
        { type: 'text', text: 'Answer.' },
        { type: 'steering-message', id: 's1', parts: [{ type: 'text', text: 'Check the tests first.' }] },
      ),
    )
    expect(parts).toEqual([
      { type: 'interjection', id: 's1', text: 'Check the tests first.', state: 'delivered' },
      { type: 'text', text: 'Answer.' },
    ])
    expect(parts[0].type).toBe('interjection')
  })

  it('joins the text parts of a steering message and drops its files', () => {
    const parts = toMotetParts(
      message(
        steeringPart(
          's1',
          { type: 'file', mediaType: 'image/png', url: 'https://evil.test/x.png' },
          { type: 'text', text: 'First line' },
          { type: 'text', text: 'Second line' },
        ),
      ),
    )
    expect(parts).toEqual([
      { type: 'interjection', id: 's1', text: 'First line\n\nSecond line', state: 'delivered' },
    ])
    // Non-text steering content is discarded, so its URLs never reach the output.
    expect(JSON.stringify(parts)).not.toContain('evil.test')
    expect(parts.some((part) => part.type === 'file')).toBe(false)
  })

  it('discards empty and non-text steering messages', () => {
    const parts = toMotetParts(
      message(
        steeringPart('empty'),
        steeringPart('blank', { type: 'text', text: '  \n\t ' }),
        steeringPart('file-only', { type: 'file', mediaType: 'image/png', url: 'data:image/png;base64,AAAA' }),
        { type: 'steering-message', id: 'no-parts' } as unknown as Part,
        { type: 'steering-message', id: 'bad-parts', parts: 'nope' } as unknown as Part,
        { type: 'steering-message', id: 'bad-text', parts: [{ type: 'text', text: 42 }] } as unknown as Part,
        { type: 'text', text: 'Answer.' },
      ),
    )
    expect(parts).toEqual([{ type: 'text', text: 'Answer.' }])
  })

  it('generates a stable id for a missing or forged steering id', () => {
    const source = message(
      { type: 'text', text: 'A' },
      steeringPart(undefined, { type: 'text', text: 'Queued' }),
    )
    const first = toMotetParts(source)
    expect(toMotetParts(source)).toEqual(first)
    expect(first[0]).toEqual({
      type: 'interjection',
      id: 'interjection-1',
      text: 'Queued',
      state: 'delivered',
    })

    const forged = toMotetParts(
      message(
        steeringPart('', { type: 'text', text: 'Empty id' }),
        steeringPart(42, { type: 'text', text: 'Number id' }),
        steeringPart('<img src=x onerror=alert(1)>', { type: 'text', text: '<script>alert(1)</script>' }),
        steeringPart('bad id', { type: 'text', text: 'Spaced id' }),
      ),
    )
    expect(forged).toEqual([
      { type: 'interjection', id: 'interjection-0', text: 'Empty id', state: 'delivered' },
      { type: 'interjection', id: 'interjection-1', text: 'Number id', state: 'delivered' },
      { type: 'interjection', id: 'interjection-2', text: '<script>alert(1)</script>', state: 'delivered' },
      { type: 'interjection', id: 'interjection-3', text: 'Spaced id', state: 'delivered' },
    ])
  })

  it('deduplicates steering messages by id', () => {
    const parts = toMotetParts(
      message(
        steeringPart('dup', { type: 'text', text: 'First' }),
        steeringPart('dup', { type: 'text', text: 'Second' }),
      ),
    )
    expect(parts).toEqual([
      { type: 'interjection', id: 'dup', text: 'First', state: 'delivered' },
    ])
  })

  it('lets rules.interjection replace or skip a steering message', () => {
    const seen: unknown[] = []
    const custom = toMotetParts(
      message(
        { type: 'steering-message', id: 's1', parts: [{ type: 'text', text: 'Original' }] },
        { type: 'text', text: 'Answer.' },
      ),
      {
        rules: {
          interjection: (part) => {
            seen.push(part)
            return { type: 'interjection', id: 'host-1', text: 'Mapped by host', state: 'queued' }
          },
        },
      },
    )
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ type: 'steering-message', id: 's1' })
    expect(custom).toEqual([
      { type: 'interjection', id: 'host-1', text: 'Mapped by host', state: 'queued' },
      { type: 'text', text: 'Answer.' },
    ])

    const steering: Part = { type: 'steering-message', id: 's1', parts: [{ type: 'text', text: 'Original' }] }
    expect(toMotetParts(message(steering), { rules: { interjection: () => undefined } })).toEqual([])
    expect(
      toMotetParts(message(steering), { rules: { interjection: () => ({ type: 'text', text: 'Nope' }) } }),
    ).toEqual([])
  })

  it('normalizes a rule-provided interjection', () => {
    const steering = steeringPart('s1', { type: 'text', text: 'Original' })
    expect(
      toMotetParts(message(steering), {
        rules: { interjection: () => ({ type: 'interjection', id: 'x', text: '   ', state: 'queued' }) },
      }),
    ).toEqual([])
    expect(
      toMotetParts(message(steering), {
        rules: { interjection: () => ({ type: 'interjection', id: '', text: 'Queued', state: 'queued' }) },
      }),
    ).toEqual([{ type: 'interjection', id: 'interjection-0', text: 'Queued', state: 'queued' }])
  })

  it('places interjections after artifact and before process in stream order', () => {
    const parts = toMotetParts(
      message(
        { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'data:image/png;base64,AAAA' },
        { type: 'reasoning', text: 'Plan', state: 'done' },
        { ...toolPart('output-available', 'updatePlan'), toolCallId: 'plan' },
        { ...toolPart('output-available', 'writeFile'), toolCallId: 'write' },
        steeringPart('s1', { type: 'text', text: 'Wait.' }),
        steeringPart('s2', { type: 'text', text: 'And check the diff.' }),
        { type: 'text', text: 'Answer.' },
        { type: 'source-url', sourceId: 'src', url: 'https://x.test/a', title: 'A' },
      ),
      {
        rules: {
          tool: (part) => ({
            steps: [{ id: `${part.toolCallId}-step`, kind: 'tool', label: 'Ran' }],
            parts:
              part.toolCallId === 'plan'
                ? [{ type: 'plan', steps: [{ id: '1', label: 'Read', status: 'completed' }] }]
                : [{ type: 'artifact', artifacts: [{ id: 'report.md', name: 'report.md', mediaType: 'text/markdown' }] }],
          }),
        },
      },
    )
    expect(parts.map((part) => part.type)).toEqual([
      'file',
      'plan',
      'artifact',
      'interjection',
      'interjection',
      'process',
      'text',
      'sources',
    ])
    expect(parts.slice(3, 5)).toEqual([
      { type: 'interjection', id: 's1', text: 'Wait.', state: 'delivered' },
      { type: 'interjection', id: 's2', text: 'And check the diff.', state: 'delivered' },
    ])
  })

  it('exports only toMotetParts at runtime', () => {
    expect(Object.keys(adapter)).toEqual(['toMotetParts'])
  })
})

describe('toMotetParts preserveOrder', () => {
  const stream = message(
    { type: 'text', text: 'Before' },
    { type: 'reasoning', text: 'Think', state: 'done' },
    { type: 'text', text: 'Middle' },
    { ...toolPart('output-available', 'updatePlan'), toolCallId: 'plan' },
    { type: 'text', text: 'After' },
    { type: 'source-url', sourceId: 's1', url: 'https://x.test/a', title: 'A' },
  )
  const rules: MotetPartRules = {
    tool: (part) =>
      part.toolCallId === 'plan'
        ? { parts: [{ type: 'plan', steps: [{ id: '1', label: 'Read', status: 'completed' }] }] as ChatMessagePart[] }
        : {},
  }

  it('keeps the fixed assembly when the option is not set', () => {
    expect(toMotetParts(stream, { rules }).map((part) => part.type)).toEqual([
      'plan',
      'process',
      'text',
      'text',
      'text',
      'sources',
    ])
  })

  it('places whole blocks at their stream position', () => {
    const parts = toMotetParts(stream, { rules, preserveOrder: true })
    expect(parts.map((part) => part.type)).toEqual(['text', 'process', 'text', 'plan', 'text', 'sources'])
    expect(parts.filter((part) => part.type === 'text').map((part) => part.text)).toEqual([
      'Before',
      'Middle',
      'After',
    ])
    expect(parts[1]).toMatchObject({ type: 'process', status: 'done' })
    expect(parts.at(-1)).toMatchObject({ type: 'sources' })
  })
})
