// @ts-check
// A deliberately tiny HTTP server: no framework, no router, one endpoint.
// The API key is read here, on the server, and never sent to the browser.
import { createServer } from 'node:http'
import { createDeepSeek } from '@ai-sdk/deepseek'
import { createOpenAI } from '@ai-sdk/openai'
import { convertToModelMessages, streamText } from 'ai'

const provider = process.env.AI_PROVIDER ?? 'openai'
if (provider !== 'openai' && provider !== 'deepseek') {
  console.error(`AI_PROVIDER must be "openai" or "deepseek", got ${JSON.stringify(provider)}.`)
  process.exit(1)
}

const keyEnv = provider === 'deepseek' ? 'DEEPSEEK_API_KEY' : 'OPENAI_API_KEY'
const apiKey = process.env[keyEnv]
if (!apiKey) {
  console.error(`${keyEnv} is not set. Export it before running \`pnpm dev\` (or switch AI_PROVIDER).`)
  process.exit(1)
}

// Both providers speak Chat Completions through .chat(). DeepSeek V4 reasoning
// arrives as `reasoning` parts, which this example's mapper already renders.
const model =
  provider === 'deepseek'
    ? (process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash')
    : (process.env.OPENAI_MODEL ?? 'gpt-4o-mini')
const languageModel =
  provider === 'deepseek'
    ? createDeepSeek({
        apiKey,
        // Optional: point at a gateway or an OpenAI-compatible local endpoint.
        baseURL: process.env.DEEPSEEK_BASE_URL,
      }).chat(model)
    : createOpenAI({ apiKey }).chat(model)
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
      model: languageModel,
      messages: await convertToModelMessages(messages),
    })

    // Time the reasoning phase on the server and report it as message metadata.
    /** @type {number | null} */
    let thinkingSince = null
    // AI SDK 7 returns a standard Response with a UI message stream body.
    const response = result.toUIMessageStreamResponse({
      messageMetadata: ({ part }) => {
        if (part.type === 'reasoning-start') {
          thinkingSince = Date.now()
        } else if (part.type === 'reasoning-end' && thinkingSince !== null) {
          const thoughtFor = (Date.now() - thinkingSince) / 1000
          thinkingSince = null
          return { thoughtFor }
        }
        return undefined
      },
    })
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
  console.log(`[api] /api/chat ready on http://127.0.0.1:${port} (${provider}: ${model})`)
})
