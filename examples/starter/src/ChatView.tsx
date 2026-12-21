import { ChatMessage, PromptComposer, type ChatMessagePart, type ComposerModes, type ProcessStep } from 'motet-ui'
import { useEffect, useState } from 'react'

const TEXT =
  'The production key made 1.28M requests this week, about 92% of the total. Staging and CI together made under 110K.'

// Every piece of a turn is a typed ChatMessagePart: process, text, sources.
// In a real app a mapper turns AI SDK / useChat() parts into exactly these objects.
const CHECKING: ProcessStep = { id: 'scope', kind: 'thinking', label: 'Checking usage…', status: 'running' }
const REASONED: ProcessStep[] = [
  { id: 'scope', kind: 'thinking', label: 'Limit to the last 7 days' },
  { id: 'group', kind: 'thinking', label: 'Group requests by key' },
]
const RUNNING_TOOL: ProcessStep = {
  id: 'usage',
  kind: 'toolCall',
  badge: 'query_usage',
  meta: 'requests by key, 7 days',
  status: 'running',
}
const DONE_TOOL: ProcessStep = {
  id: 'usage',
  kind: 'toolCall',
  badge: 'query_usage',
  meta: 'requests by key, 7 days',
  sections: [
    { label: 'Input', text: '{ "groupBy": "key", "range": "7d" }' },
    { label: 'Result', text: 'production  1,284,019\nstaging       96,442\nci            12,870' },
  ],
}
const SOURCES: ChatMessagePart = {
  type: 'sources',
  sources: [
    { id: 's1', title: 'Usage API reference', url: 'https://example.com/docs/usage' },
    { id: 's2', title: 'Rate limits', url: 'https://example.com/docs/limits' },
  ],
}
function processPart(steps: ProcessStep[], status: 'running' | 'done'): ChatMessagePart {
  return { type: 'process', status, durationSeconds: status === 'done' ? 1.8 : null, steps }
}
const ANSWER: ChatMessagePart[] = [
  processPart([...REASONED, DONE_TOOL], 'done'),
  { type: 'text', text: TEXT },
  SOURCES,
]

const TICKS = 12
const TICK_MS = 260

// One scripted progression: a process part (reasoning, then a tool call), streamed text, then sources.
function partsAt(tick: number): ChatMessagePart[] {
  if (tick >= TICKS) return ANSWER
  const steps: ProcessStep[] = []
  if (tick >= 1) steps.push(...(tick < 3 ? [CHECKING] : REASONED))
  if (tick >= 3) steps.push(tick < 5 ? RUNNING_TOOL : DONE_TOOL)
  const parts: ChatMessagePart[] = steps.length ? [processPart(steps, 'running')] : []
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
  const [modes, setModes] = useState<ComposerModes>({ think: true, web: false })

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
