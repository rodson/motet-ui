// @ts-check
// A deliberately tiny HTTP server: no framework, no router, one endpoint.
// The API key is read here, on the server, and never sent to the browser.
import { createServer } from 'node:http'
import { createOpenAI } from '@ai-sdk/openai'
import { convertToModelMessages, streamText } from 'ai'

const apiKey = process.env.OPENAI_API_KEY
if (!apiKey) {
  console.error('OPENAI_API_KEY is not set. Export it before running `pnpm dev`.')
  process.exit(1)
}

const openai = createOpenAI({ apiKey })
const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'
const port = Number(process.env.PORT ?? 8787)

const server = createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/api/chat') {
    res.writeHead(404).end('Not found')
    return
  }

  try {
    let body = ''
    for await (const chunk of req) body += chunk
    const { messages } = JSON.parse(body)

    const result = streamText({
      // `.chat()` uses the Chat Completions API, which every `gpt-*` model supports.
      model: openai.chat(model),
      messages: await convertToModelMessages(messages),
    })

    // AI SDK 7 returns a standard Response with a UI message stream body.
    const response = result.toUIMessageStreamResponse()
    res.writeHead(response.status, Object.fromEntries(response.headers))
    if (response.body) {
      const reader = response.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        res.write(value)
      }
    }
    res.end()
  } catch (error) {
    console.error('[/api/chat]', error)
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'Chat request failed; see the server log.' }))
  }
})

server.listen(port, () => {
  console.log(`[api] /api/chat ready on http://127.0.0.1:${port} (model: ${model})`)
})
