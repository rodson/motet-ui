'use client'

import { MessageSquarePlus } from 'lucide-react'
import {
  ChatMessage,
  PromptComposer,
  type ChatMessagePart,
  type ComposerModes,
} from 'motet-ui'
import { useEffect, useRef, useState } from 'react'

const MODELS = ['Atlas Deep', 'Atlas', 'Atlas Fast']

const THREADS = ['Usage by key', 'Retry policy', 'Webhook signing']

/** A finished assistant turn: the steps it took, then the answer. */
const ANSWER: ChatMessagePart[] = [
  {
    type: 'process',
    status: 'done',
    durationSeconds: 2.4,
    steps: [
      { id: 'scope', kind: 'thinking', label: 'Limit to the last 7 days' },
      { id: 'group', kind: 'thinking', label: 'Group requests by key' },
      {
        id: 'query',
        kind: 'command',
        label: 'Ran query_usage: requests by key, 7 days',
        detail: 'production  1,284,019\nstaging       96,442\nci            12,870',
      },
    ],
  },
  {
    type: 'text',
    text: 'The production key made 1.28M requests this week, about 92% of the total. Staging and CI together made under 110K.\n\n```ts\nconst rows = await usage.query({ groupBy: \'key\', range: \'7d\' })\nconsole.table(rows)\n```',
  },
]

const STREAMED_REPLY =
  'Sure. Rotate the key from the API keys page, update your deploy secret, and revoke the old one after traffic has moved.'

interface Turn {
  id: string
  role: 'user' | 'assistant'
  parts: ChatMessagePart[]
}

const INITIAL: Turn[] = [
  { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Which of our API keys made the most requests this week?' }] },
  { id: 'a1', role: 'assistant', parts: ANSWER },
]

export function ChatPageBlock() {
  const [turns, setTurns] = useState<Turn[]>(INITIAL)
  const [model, setModel] = useState('Atlas')
  const [value, setValue] = useState('')
  const [modes, setModes] = useState<ComposerModes>({ think: false, web: false })
  const [thread, setThread] = useState(0)
  const [shown, setShown] = useState<number | null>(null) // characters of the reply shown; null = idle
  const scrollRef = useRef<HTMLDivElement>(null)

  const commit = (text: string) =>
    setTurns((t) => [...t, { id: `a${t.length}`, role: 'assistant', parts: [{ type: 'text', text }] }])

  // Reveal the reply a few characters at a time. The timer lives only while streaming.
  useEffect(() => {
    if (shown === null) return
    if (shown >= STREAMED_REPLY.length) {
      // The streaming timer advances the reveal, so finishing it commits the reply from this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      commit(STREAMED_REPLY)
      setShown(null)
      return
    }
    const id = setTimeout(() => setShown((n) => (n === null ? null : n + 3)), 35)
    return () => clearTimeout(id)
  }, [shown])

  // Keep the newest text in view. Scroll the thread itself: scrollIntoView would scroll the page too.
  useEffect(() => {
    const thread = scrollRef.current
    if (!thread || (turns === INITIAL && shown === null)) return // leave the first answer at its top
    thread.scrollTop = thread.scrollHeight
  }, [turns, shown])

  const send = () => {
    const text = value.trim()
    if (!text || shown !== null) return
    setTurns((t) => [...t, { id: `u${t.length}`, role: 'user', parts: [{ type: 'text', text }] }])
    setValue('')
    setShown(0)
  }

  const streaming = shown !== null

  return (
    <div className="flex h-[680px] w-full overflow-hidden rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-canvas)] text-[var(--mt-text-primary)]">
      <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] p-3 md:flex">
        <button
          type="button"
          onClick={() => setTurns([])}
          className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--mt-border-default)] px-3 py-2 text-left text-[13px] hover:bg-[var(--mt-bg-hover)]"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          New chat
        </button>
        {THREADS.map((title, i) => (
          <button
            key={title}
            type="button"
            aria-current={thread === i ? 'true' : undefined}
            onClick={() => setThread(i)}
            className={
              'truncate rounded-lg px-3 py-2 text-left text-[13px] ' +
              (thread === i ? 'bg-[var(--mt-bg-hover)] text-[var(--mt-text-primary)]' : 'text-[var(--mt-text-secondary)] hover:bg-[var(--mt-bg-elevated)]')
            }
          >
            {title}
          </button>
        ))}
      </aside>

      <section className="flex min-w-0 flex-1 flex-col" aria-label="Chat">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--mt-border-subtle)] px-4 py-2.5">
          <h2 className="truncate text-sm font-semibold">{THREADS[thread]}</h2>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto flex max-w-2xl flex-col gap-6">
            {turns.length === 0 && (
              <p className="py-16 text-center text-sm text-[var(--mt-text-tertiary)]">Ask something to start a chat.</p>
            )}
            {turns.map((turn) => (
              <ChatMessage
                key={turn.id}
                id={turn.id}
                role={turn.role}
                parts={turn.parts}
                modelName={turn.role === 'assistant' ? model : undefined}
              />
            ))}
            {streaming && (
              <ChatMessage
                id="streaming"
                role="assistant"
                modelName={model}
                streaming
                parts={[{ type: 'text', text: STREAMED_REPLY.slice(0, shown) }]}
              />
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-2xl px-4 pb-4">
          <PromptComposer
            value={value}
            onChange={setValue}
            onSubmit={send}
            onStop={() => {
              if (shown) commit(STREAMED_REPLY.slice(0, shown))
              setShown(null)
            }}
            isStreaming={streaming}
            modes={modes}
            onModesChange={setModes}
            toolbar={
              // No model picker ships with the library: the toolbar slot is
              // host-owned, so a plain select does the job here.
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--mt-text-tertiary)]">
                <span className="sr-only">Model</span>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="h-8 rounded-full border border-[var(--mt-border-default)] bg-transparent px-2.5 text-xs text-[var(--mt-text-secondary)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
                >
                  {MODELS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            }
          />
        </div>
      </section>
    </div>
  )
}
