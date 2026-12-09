import { ChatMessage, PromptComposer, type ChatMessagePart, type ComposerModes } from 'motet-ui'
import { useEffect, useState } from 'react'

const TEXT =
  'The production key made 1.28M requests this week, about 92% of the total. Staging and CI together made under 110K.'

// Every piece of a turn is a typed ChatMessagePart: reasoning, tool, text, sources.
// In a real app a mapper turns AI SDK / useChat() parts into exactly these objects.
const THINKING: ChatMessagePart = {
  type: 'reasoning',
  status: 'thinking',
  steps: [{ id: 'scope', label: 'Checking usage…' }],
}
const REASONED: ChatMessagePart = {
  type: 'reasoning',
  status: 'done',
  durationSeconds: 1.8,
  steps: [
    { id: 'scope', label: 'Limit to the last 7 days' },
    { id: 'group', label: 'Group requests by key' },
  ],
}
const RUNNING_TOOL: ChatMessagePart = {
  type: 'tool',
  tool: { id: 'usage', name: 'query_usage', kind: 'api', status: 'running' },
}
const DONE_TOOL: ChatMessagePart = {
  type: 'tool',
  tool: {
    id: 'usage',
    name: 'query_usage',
    kind: 'api',
    description: 'requests by key, 7 days',
    status: 'success',
    durationMs: 238,
    input: '{ "groupBy": "key", "range": "7d" }',
    output: 'production  1,284,019\nstaging       96,442\nci            12,870',
  },
}
const SOURCES: ChatMessagePart = {
  type: 'sources',
  sources: [
    { id: 's1', title: 'Usage API reference', url: 'https://example.com/docs/usage' },
    { id: 's2', title: 'Rate limits', url: 'https://example.com/docs/limits' },
  ],
}
const ANSWER: ChatMessagePart[] = [REASONED, DONE_TOOL, { type: 'text', text: TEXT }, SOURCES]

const TICKS = 12
const TICK_MS = 260

// One scripted progression: reasoning -> tool call -> streamed text -> sources.
function partsAt(tick: number): ChatMessagePart[] {
  if (tick >= TICKS) return ANSWER
  const parts: ChatMessagePart[] = []
  if (tick >= 1) parts.push(tick < 3 ? THINKING : REASONED)
  if (tick >= 3) parts.push(tick < 5 ? RUNNING_TOOL : DONE_TOOL)
  if (tick >= 5) {
    const shown = Math.ceil(((tick - 5) / (TICKS - 5)) * TEXT.length)
    parts.push({ type: 'text', text: TEXT.slice(0, shown) })
  }
  return parts
}

export function ChatView() {
  const [tick, setTick] = useState(0)
  const [question, setQuestion] = useState('Which API key made the most requests this week?')
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ deepSearch: false, think: true, web: false })

  // Timer only: no API key, no network, no `ai` package. Replace this with useChat().
  useEffect(() => {
    if (tick >= TICKS) return
    const id = window.setTimeout(() => setTick((t) => t + 1), TICK_MS)
    return () => window.clearTimeout(id)
  }, [tick])

  const streaming = tick < TICKS
  const send = () => {
    const text = value.trim()
    if (!text || streaming) return
    setQuestion(text)
    setValue('')
    setTick(0) // replay the same scripted answer for any prompt
  }

  return (
    <section className="stack" aria-label="Chat surface">
      <div className="panel">
        <ChatMessage id="user" role="user" parts={[{ type: 'text', text: question }]} />
        <ChatMessage
          id="assistant"
          role="assistant"
          modelName="motet-demo"
          parts={partsAt(tick)}
          streaming={streaming}
        />
      </div>
      <PromptComposer
        value={value}
        onChange={setValue}
        onSubmit={send}
        onStop={() => setTick(TICKS)}
        isStreaming={streaming}
        modes={modes}
        onModesChange={setModes}
        placeholder="Ask anything — the demo replays a scripted answer…"
      />
      <p className="note">
        Scripted turns only. Swap partsAt(tick) for toMotetParts(message) from useChat() to go live.
      </p>
    </section>
  )
}
