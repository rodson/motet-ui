import { getToolName, isToolUIPart, type DynamicToolUIPart, type ToolUIPart, type UIMessage } from 'ai'
import type { ChatMessagePart } from '../../components/ai/chat-message'
import type { ProcessStep } from '../../components/ai/process-timeline'

interface ToMotetPartsOptions {
  /** Overrides a `thoughtFor` duration carried in the message metadata. */
  thoughtFor?: number
}

/** Convenience alias for hosts that attach reasoning time to assistant messages;
 * a plain `UIMessage` with any other metadata type works too — only `thoughtFor` is read. */
export type ChatUIMessage = UIMessage<{ thoughtFor?: number }>

/** Metadata is host-defined, so only a numeric `thoughtFor` is trusted. */
function readThoughtFor(metadata: unknown): number | undefined {
  if (typeof metadata === 'object' && metadata !== null && 'thoughtFor' in metadata) {
    const value = (metadata as { thoughtFor?: unknown }).thoughtFor
    return typeof value === 'number' ? value : undefined
  }
  return undefined
}

function stepKind(name: string): ProcessStep['kind'] {
  const lower = name.toLowerCase()
  if (lower.includes('search')) return 'search'
  if (lower.includes('open') || lower.includes('browse')) return 'open'
  if (lower.includes('command') || lower.includes('bash') || lower.includes('exec')) return 'command'
  return 'tool'
}

function json(value: unknown): string | undefined {
  return value === undefined ? undefined : JSON.stringify(value, null, 2)
}

/** One tool part becomes one step; detail is the input followed by the outcome. */
function toolStep(part: ToolUIPart | DynamicToolUIPart): ProcessStep {
  const name = getToolName(part)
  const outcome =
    part.state === 'output-available'
      ? json(part.output)
      : part.state === 'output-error'
        ? part.errorText
        : part.state === 'output-denied'
          ? 'Denied by the user.'
          : undefined
  const detail = [json(part.input), outcome].filter((s) => s !== undefined).join('\n\n')
  return {
    id: part.toolCallId,
    kind: stepKind(name),
    label: part.title ?? name,
    detail: detail || undefined,
    status:
      part.state === 'output-available'
        ? 'done'
        : part.state === 'output-error' || part.state === 'output-denied'
          ? 'error'
          : part.state === 'input-streaming'
            ? 'running'
            : 'done',
  }
}

/** Turns an AI SDK UI message into the parts `ChatMessage` renders. */
export function toMotetParts<METADATA = unknown>(
  message: UIMessage<METADATA>,
  options: ToMotetPartsOptions = {},
): ChatMessagePart[] {
  const parts: ChatMessagePart[] = []
  const steps: ProcessStep[] = []

  for (const part of message.parts) {
    // Tool parts carry `tool-<name>` types, so they cannot go through the switch.
    if (isToolUIPart(part)) {
      steps.push(toolStep(part))
      continue
    }
    switch (part.type) {
      case 'text':
        parts.push({ type: 'text', text: part.text })
        break
      case 'reasoning':
        steps.push({
          id: `reasoning-${steps.length}`,
          kind: 'thinking',
          label: 'Thinking',
          detail: part.text || undefined,
          status: part.state === 'streaming' ? 'running' : 'done',
        })
        break
      // step-start, source, file, data-* and the rest are not drawn.
    }
  }

  if (steps.length > 0) {
    parts.unshift({
      type: 'process',
      // Only a streaming reasoning part is live; other tool states rest as done once the
      // stream ends, and the host's `streaming` flag carries the live state.
      status: message.parts.some((p) => p.type === 'reasoning' && p.state === 'streaming')
        ? 'running'
        : 'done',
      durationSeconds: options.thoughtFor ?? readThoughtFor(message.metadata) ?? null,
      steps,
    })
  }
  return parts
}
