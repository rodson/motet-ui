import {
  ChatMessage,
  Conversation,
  PromptComposer,
  ToolApproval,
  type ChatMessagePart,
  type ComposerModes,
  type MessageBranch,
  type ProcessStep,
} from 'motet-ui'
import { useEffect, useState } from 'react'

type Decision = 'pending' | 'approved' | 'denied'
type Vote = 'up' | 'down' | null

const ANSWER_TEXTS = [
  'The production key made 1.28M requests this week, about 92% of the total. Staging and CI together made under 110K.',
  'The production key made 1.28M requests, or about 92% of this week’s total. The daily peak was Tuesday at 214K requests.',
]

// Every piece of a turn is a typed ChatMessagePart. These local constants cover
// all seven kinds; a real app builds the same objects from its own message data.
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
const WAITING_STEP: ProcessStep = {
  id: 'export',
  kind: 'command',
  badge: 'export_report',
  label: 'Write usage-report.md',
  meta: 'approval required',
  status: 'waiting',
  // A body makes the step expandable, so renderStepDetail can show the card.
  detail: 'Waiting for the host decision',
}
// The host decision writes back to the step itself, so no stale "Waiting" row
// survives the decision. `detail` keeps the row expandable once settled.
function exportStep(approval: Decision): ProcessStep {
  if (approval === 'pending') return WAITING_STEP
  return {
    ...WAITING_STEP,
    status: approval === 'approved' ? 'done' : 'error',
    meta: approval === 'approved' ? 'approved by host' : 'denied by host',
    detail:
      approval === 'approved'
        ? 'Approved by the host; usage-report.md was written.'
        : 'Denied by the host; no report was written.',
  }
}
const SUMMARY_STEP: ProcessStep = {
  id: 'summarise',
  kind: 'agent',
  label: 'Summarise the top keys',
  children: [
    { id: 'read', kind: 'read', label: 'usage-by-key.csv' },
    { id: 'write', kind: 'edit', label: 'usage-report.md' },
  ],
}
function summaryStep(approval: Decision): ProcessStep {
  if (approval !== 'denied') return SUMMARY_STEP
  return { ...SUMMARY_STEP, children: SUMMARY_STEP.children?.filter((child) => child.id !== 'write') }
}
function finalSteps(approval: Decision): ProcessStep[] {
  return [...REASONED, DONE_TOOL, exportStep(approval), summaryStep(approval)]
}

// A denial is not a hidden approval: the plan's export item reflects it too.
function planPart(approval: Decision): ChatMessagePart {
  return {
    type: 'plan',
    steps: [
      { id: 'p1', label: 'Limit to the last 7 days', status: 'completed' },
      { id: 'p2', label: 'Group requests by key', status: 'completed' },
      approval === 'denied'
        ? { id: 'p3', label: 'Export the report (denied)', status: 'pending' }
        : {
            id: 'p3',
            label: 'Export the report',
            status: approval === 'approved' ? 'completed' : 'in_progress',
          },
    ],
  }
}
const FILE: ChatMessagePart = {
  type: 'file',
  mediaType: 'text/csv',
  filename: 'usage-by-key.csv',
}
const ARTIFACT: ChatMessagePart = {
  type: 'artifact',
  artifacts: [
    {
      id: 'report',
      name: 'usage-report.md',
      mediaType: 'text/markdown',
      size: 1240,
      diff: { before: '# Usage', after: '# Usage\n\nproduction: 1,284,019' },
    },
  ],
}
const INTERJECTION: ChatMessagePart = {
  type: 'interjection',
  id: 'steer-1',
  text: 'Also break the production key down by day.',
  state: 'delivered',
}
const SOURCES: ChatMessagePart = {
  type: 'sources',
  sources: [
    { id: 's1', title: 'Usage API reference', url: 'https://example.com/docs/usage' },
    { id: 's2', title: 'Rate limits', url: 'https://example.com/docs/limits' },
  ],
}

function processPart(steps: ProcessStep[], status: 'running' | 'done'): ChatMessagePart {
  return { type: 'process', status, durationSeconds: status === 'done' ? 2.4 : null, steps }
}

const TICKS = 14
const TICK_MS = 260
const APPROVAL_TICK = 5
const TEXT_START = 7

// One scripted progression: process steps (including a waiting approval), a
// plan, streamed text, a file, an artifact, an interjection, then sources.
function partsAt(tick: number, branchIndex: number, approval: Decision): ChatMessagePart[] {
  // Denying the export suppresses its scripted output.
  const report = approval === 'denied' ? [] : [ARTIFACT]
  if (tick >= TICKS) {
    return [
      processPart(finalSteps(approval), 'done'),
      planPart(approval),
      { type: 'text', text: ANSWER_TEXTS[branchIndex] },
      FILE,
      ...report,
      INTERJECTION,
      SOURCES,
    ]
  }
  const steps: ProcessStep[] = []
  if (tick >= 1) steps.push(...(tick < 3 ? [CHECKING] : REASONED))
  if (tick >= 3) steps.push(tick < 4 ? RUNNING_TOOL : DONE_TOOL)
  if (tick >= APPROVAL_TICK) steps.push(exportStep(approval))
  if (tick >= 6) steps.push(summaryStep(approval))
  const parts: ChatMessagePart[] = steps.length ? [processPart(steps, 'running')] : []
  if (tick >= 6) parts.push(planPart(approval))
  if (tick >= TEXT_START) {
    const text = ANSWER_TEXTS[branchIndex]
    const shown = Math.ceil(((tick - TEXT_START) / (TICKS - TEXT_START)) * text.length)
    parts.push({ type: 'text', text: text.slice(0, shown) })
  }
  if (tick >= 10) parts.push(FILE, ...report)
  if (tick >= 12) parts.push(INTERJECTION)
  return parts
}

export function ChatView() {
  const [tick, setTick] = useState(0)
  const [question, setQuestion] = useState('Which API key made the most requests this week?')
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ think: true, web: false })
  // Host-owned state: the approval decision, feedback and branch are never
  // decided by the library. Nothing is sent anywhere.
  const [approval, setApproval] = useState<Decision>('pending')
  const [feedback, setFeedback] = useState<Vote>(null)
  const [branchIndex, setBranchIndex] = useState(0)

  // Timer only: no API key, no network, no `ai` package. Replace this with useChat().
  useEffect(() => {
    if (tick >= TICKS) return
    // The single scripted timer waits for the local approval decision.
    if (tick >= APPROVAL_TICK && approval === 'pending') return
    const id = window.setTimeout(() => setTick((t) => t + 1), TICK_MS)
    return () => window.clearTimeout(id)
  }, [tick, approval])

  const streaming = tick < TICKS
  const replay = () => {
    setTick(0)
    setApproval('pending')
    setFeedback(null)
    setBranchIndex(0)
  }
  const send = () => {
    const text = value.trim()
    if (!text || streaming) return
    setQuestion(text)
    setValue('')
    replay() // replay the same scripted answer for any prompt
  }

  // The action bar is controlled: `‹ 1/2 ›` comes from this MessageBranch.
  const branch: MessageBranch = {
    index: branchIndex,
    count: 2,
    onNavigate: (direction) =>
      setBranchIndex((index) =>
        direction === 'next' ? Math.min(index + 1, 1) : Math.max(index - 1, 0),
      ),
  }

  return (
    <section className="stack" aria-label="Chat surface">
      <Conversation className="panel" style={{ maxHeight: 520 }} deps={[tick, question, branchIndex, approval]}>
        <ChatMessage
          id="user"
          role="user"
          parts={[{ type: 'text', text: question }]}
          onEdit={setQuestion}
        />
        <ChatMessage
          id="assistant"
          role="assistant"
          modelName="motet-demo"
          parts={partsAt(tick, branchIndex, approval)}
          streaming={streaming}
          renderStepDetail={(step) =>
            step.id === 'export' ? (
              <ToolApproval
                title="export_report"
                description="Write usage-report.md. The decision stays in local state."
                args={{ filename: 'usage-report.md', groupBy: 'key', range: '7d' }}
                status={approval}
                onApprove={() => setApproval('approved')}
                onDeny={() => setApproval('denied')}
              />
            ) : undefined
          }
          onRegenerate={replay}
          feedback={feedback}
          onFeedback={setFeedback}
          branch={branch}
        />
      </Conversation>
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
        Scripted turns only. Expand the waiting step to decide, then use the message actions. Swap
        partsAt(tick, branchIndex, approval) for toMotetParts(message) from useChat() to go live.
      </p>
    </section>
  )
}
