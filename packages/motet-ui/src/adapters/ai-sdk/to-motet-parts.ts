import {
  getToolName,
  isDataUIPart,
  isToolUIPart,
  type DataUIPart,
  type DynamicToolUIPart,
  type ToolUIPart,
  type UIDataTypes,
  type UIMessage,
} from 'ai'
import type { ChatMessagePart } from '../../components/ai/chat-message'
import type { CitationSource } from '../../components/ai/source-citations'
import type { ToolCallData } from '../../components/ai/tool-call-card'

/** Host-supplied tool icon choices: a name lookup or a callback. Anything else gets `'api'`. */
export type ToolKinds =
  | Record<string, ToolCallData['kind']>
  | ((name: string) => ToolCallData['kind'] | undefined)

export interface ToolKindOptions {
  toolKinds?: ToolKinds
}

export interface ToMotetPartsOptions extends ToolKindOptions {
  /** Overrides a `thoughtFor` duration carried in the message metadata. */
  thoughtFor?: number
  /** Turns a `data-*` part into the payload of a `{ type: 'data' }` part. Data parts are dropped when omitted. */
  mapData?: (part: DataUIPart<UIDataTypes>) => unknown
}

/** Convenience alias for hosts that attach reasoning time to assistant messages;
 * a plain `UIMessage` with any other metadata type works too — only `thoughtFor` is read. */
export type ChatUIMessage = UIMessage<{ thoughtFor?: number }>

function toolKind(name: string, options?: ToolKindOptions): ToolCallData['kind'] {
  const kinds = options?.toolKinds
  const resolved = typeof kinds === 'function' ? kinds(name) : kinds?.[name]
  return resolved ?? 'api'
}

/** Metadata is host-defined, so only a numeric `thoughtFor` is trusted. */
function readThoughtFor(metadata: unknown): number | undefined {
  if (typeof metadata === 'object' && metadata !== null && 'thoughtFor' in metadata) {
    const value = (metadata as { thoughtFor?: unknown }).thoughtFor
    return typeof value === 'number' ? value : undefined
  }
  return undefined
}

/** Turns an AI SDK UI message into the parts `ChatMessage` renders. */
export function toMotetParts<METADATA = unknown>(
  message: UIMessage<METADATA>,
  options: ToMotetPartsOptions = {},
): ChatMessagePart[] {
  const parts: ChatMessagePart[] = []
  const sources: CitationSource[] = []

  for (const part of message.parts) {
    // Tool parts carry `tool-<name>` types, so they cannot go through the switch.
    if (isToolUIPart(part)) {
      parts.push({ type: 'tool', tool: toToolCall(part, options) })
      continue
    }
    if (isDataUIPart(part)) {
      if (options.mapData) parts.push({ type: 'data', data: options.mapData(part) })
      continue
    }
    switch (part.type) {
      case 'text':
        parts.push({ type: 'text', text: part.text })
        break
      case 'reasoning':
        parts.push({
          type: 'reasoning',
          status: part.state === 'streaming' ? 'thinking' : 'done',
          durationSeconds: options.thoughtFor ?? readThoughtFor(message.metadata),
          text: part.text,
        })
        break
      case 'source-url':
        sources.push({ id: part.sourceId, title: part.title ?? part.url, url: part.url })
        break
      case 'file':
        parts.push({ type: 'file', name: part.filename ?? part.mediaType })
        break
      // step-start, source-document, data-* and the rest are not drawn.
    }
  }

  // ChatMessage shows one source list per message, after the text.
  if (sources.length > 0) parts.push({ type: 'sources', sources })
  return parts
}

/** Turns one static or dynamic tool part into the data `ToolCallCard` takes. */
export function toToolCall(
  part: ToolUIPart | DynamicToolUIPart,
  options: ToolKindOptions = {},
): ToolCallData {
  const name = getToolName(part)
  return {
    id: part.toolCallId,
    name,
    description: part.title,
    kind: toolKind(name, options),
    status:
      part.state === 'output-available'
        ? 'success'
        : part.state === 'output-error' || part.state === 'output-denied'
          ? 'error'
          : 'running',
    input: part.input === undefined ? undefined : JSON.stringify(part.input, null, 2),
    output:
      part.state === 'output-available'
        ? JSON.stringify(part.output, null, 2)
        : part.state === 'output-error'
          ? part.errorText
          : part.state === 'output-denied'
            ? 'Denied by the user.'
            : undefined,
  }
}
