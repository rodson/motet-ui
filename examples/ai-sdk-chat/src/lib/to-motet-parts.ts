import type { UIMessage } from 'ai'
import type { ChatMessagePart } from 'motet-ui'

/**
 * Minimal version of the `toMotetParts` mapper from the AI SDK guide
 * (https://rodson.github.io/motet-ui/en/docs/ai-sdk/#mapper).
 * A plain text model only produces `text` and `step-start` parts; reasoning is
 * mapped too so `OPENAI_MODEL` can point at a reasoning model. Tools and sources
 * are intentionally left out — see the full mapper in the guide.
 */
export function toMotetParts(message: UIMessage): ChatMessagePart[] {
  const parts: ChatMessagePart[] = []

  for (const part of message.parts) {
    switch (part.type) {
      case 'text':
        parts.push({ type: 'text', text: part.text })
        break
      case 'reasoning':
        parts.push({
          type: 'reasoning',
          status: part.state === 'streaming' ? 'thinking' : 'done',
          text: part.text,
        })
        break
      // step-start, tool-*, source-* and the rest are not drawn here.
    }
  }

  return parts
}
