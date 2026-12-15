import { useChat } from '@ai-sdk/react'
import { ChatMessage, MotetProvider, PromptComposer, useStickyScroll } from 'motet-ui'
import { useLayoutEffect, useState } from 'react'
import { toMotetParts } from 'motet-ui/ai-sdk'

// No mode chips: this example does not implement search, thinking or web modes.

// Same rounding as the library's default label: whole seconds stay whole, else one decimal.
const formatSeconds = (seconds: number) => (Number.isInteger(seconds) ? seconds : seconds.toFixed(1))

export function App() {
  const { messages, sendMessage, status, stop, error } = useChat()
  const [input, setInput] = useState('')
  const { ref: thread, follow } = useStickyScroll<HTMLDivElement>()

  const busy = status === 'submitted' || status === 'streaming'
  const last = messages.at(-1)

  useLayoutEffect(() => {
    follow()
  }, [messages, status, error, follow])

  const send = () => {
    const text = input.trim()
    if (!text || busy) return
    void sendMessage({ text })
    follow(true)
    setInput('')
  }

  return (
    <MotetProvider theme="obsidian" className="app">
      <header className="header">
        <h1>motet-ui + AI SDK 7</h1>
        <p>One real streamed turn — OpenAI or DeepSeek via <code>AI_PROVIDER</code>. The key stays in <code>server/index.mjs</code>.</p>
      </header>

      {/* The full-width wrapper scrolls, so its scrollbar sits at the window edge. */}
      <div className="thread" ref={thread}>
        <main className="messages">
          {messages.length === 0 && (
            <p className="hint">Ask something — the answer streams from the model, not a timer.</p>
          )}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              id={message.id}
              role={message.role === 'user' ? 'user' : 'assistant'}
              parts={toMotetParts(message)}
              processLabels={{
                formatDone: ({ durationSeconds }) =>
                  durationSeconds === null ? '思考完成' : `思考了 ${formatSeconds(durationSeconds)} 秒`,
              }}
              streaming={busy && message.role === 'assistant' && message.id === last?.id}
            />
          ))}
          {error && (
            <p className="error" role="alert">
              {error.message}
            </p>
          )}
        </main>
      </div>

      <footer className="composer">
        <PromptComposer
          value={input}
          onChange={setInput}
          onSubmit={send}
          onStop={() => void stop()}
          isStreaming={busy}
          placeholder="Ask the model anything…"
        />
      </footer>
    </MotetProvider>
  )
}
