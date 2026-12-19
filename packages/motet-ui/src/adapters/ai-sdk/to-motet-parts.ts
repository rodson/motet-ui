import { getToolName, isToolUIPart, type DynamicToolUIPart, type ToolUIPart, type UIMessage } from 'ai'
import type { ArtifactFile, ChatMessagePart, CitationSource, PlanStep } from '../../components/ai/chat-message'
import type { ProcessStep } from '../../components/ai/process-timeline'

/** What one tool part contributes. Empty `steps` or `parts` mean "draw nothing". */
export interface ToolPartMapping {
  steps?: ProcessStep[]
  sources?: CitationSource[]
  /**
   * Extra parts this tool contributes. Only the `plan` and `artifact` branches
   * are drawn: the adapter owns text, process, sources and file assembly.
   * A `plan` part is a full snapshot (the last one wins); `artifact` entries
   * merge latest-wins-by-id. Empty arrays draw nothing.
   */
  parts?: ChatMessagePart[]
}

/**
 * Host-owned content policy. Every rule is optional: without rules the adapter
 * keeps every text part, labels reasoning "Thinking" and gives each tool one
 * generic step. Rules replace those decisions, not the assembly around them
 * (one process part, one sources part, http(s) validation and dedup). A tool
 * rule may also declare `plan` / `artifact` parts: each `plan` is a snapshot of
 * the whole plan, while artifacts merge latest-wins-by-id.
 */
export interface MotetPartRules<METADATA = unknown> {
  /** Step for a reasoning part; `undefined` skips it. The index is its position in `message.parts`. */
  reasoning?: (part: { id?: string; text: string; state?: 'streaming' | 'done' }, index: number) => ProcessStep | undefined
  /** Steps, citations and extra plan/artifact parts for a tool part. */
  tool?: (part: ToolUIPart | DynamicToolUIPart) => ToolPartMapping
  /** Index of the text that answers the turn; earlier text becomes `note` steps.
   * Return -1 for "no answer". */
  answer?: (texts: string[]) => number
  /** Normalizes a URL before validation and deduplication. */
  url?: (url: string) => string
  /** Turn duration from host-defined metadata. */
  duration?: (metadata: METADATA | undefined) => number | null | undefined
}

export interface ToMotetPartsOptions<METADATA = unknown> {
  /** Overrides a `thoughtFor` duration carried in the message metadata. */
  thoughtFor?: number
  /** Host-owned content policy; see `MotetPartRules`. */
  rules?: MotetPartRules<METADATA>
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
  return 'toolCall'
}

function json(value: unknown): string | undefined {
  return value === undefined ? undefined : JSON.stringify(value)
}

/** Model output can carry arbitrary URLs; only web URLs may become citations. */
function isWebUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/** One tool part becomes one step; detail is the input followed by the outcome.
 * Only failures differ from `done`: liveness comes from the host's `streaming` flag. */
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
    status: part.state === 'output-error' || part.state === 'output-denied' ? 'error' : 'done',
  }
}

/**
 * Collects the parts a tool rule declares. Only the agent-style `plan` and
 * `artifact` branches are drawn: text, process, sources and file assembly stay
 * the adapter's job. Each `plan` part is a FULL snapshot (an `updatePlan` result
 * already carries the whole plan), so it replaces the plan entirely: removed or
 * replaced steps do not linger. Artifacts accumulate in first-appearance order
 * with the latest result for an id winning.
 */
function collectToolParts(
  parts: ChatMessagePart[],
  planSteps: Map<string, PlanStep>,
  artifacts: Map<string, ArtifactFile>,
): void {
  for (const part of parts) {
    if (part.type === 'plan') {
      // Full snapshot: clear before setting, then let the array order stand.
      planSteps.clear()
      for (const step of part.steps) planSteps.set(step.id, step)
    } else if (part.type === 'artifact') {
      for (const artifact of part.artifacts) artifacts.set(artifact.id, artifact)
    }
  }
}

/** Turns an AI SDK UI message into the parts `ChatMessage` renders. */
export function toMotetParts<METADATA = unknown>(
  message: UIMessage<METADATA>,
  options: ToMotetPartsOptions<METADATA> = {},
): ChatMessagePart[] {
  const { thoughtFor, rules = {} } = options
  const texts: string[] = []
  const parts: ChatMessagePart[] = []
  const files: ChatMessagePart[] = []
  const steps: ProcessStep[] = []
  const sources: CitationSource[] = []
  const planSteps = new Map<string, PlanStep>()
  const artifacts = new Map<string, ArtifactFile>()
  const seen = new Set<string>()

  // An answer rule needs the whole text of the turn before any part is mapped.
  for (const part of message.parts) {
    if (!isToolUIPart(part) && part.type === 'text') texts.push(part.text)
  }
  const answerPolicy = rules.answer !== undefined
  const picked = answerPolicy ? rules.answer!(texts) : -1
  const answerIndex = Number.isInteger(picked) && picked >= 0 && picked < texts.length ? picked : -1

  const addSource = (source: { id?: string; title?: string; url: string; favicon?: string }) => {
    const url = rules.url?.(source.url) ?? source.url
    if (!isWebUrl(url) || seen.has(url)) return
    seen.add(url)
    const citation: CitationSource = { id: source.id || url, title: source.title || url, url }
    if (source.favicon && isWebUrl(source.favicon)) citation.favicon = source.favicon
    sources.push(citation)
  }

  let textCount = 0
  message.parts.forEach((part, index) => {
    // Tool parts carry `tool-<name>` types, so they cannot go through the switch.
    if (isToolUIPart(part)) {
      const mapped = rules.tool?.(part) ?? { steps: [toolStep(part)] }
      steps.push(...(mapped.steps ?? []))
      for (const source of mapped.sources ?? []) addSource(source)
      collectToolParts(mapped.parts ?? [], planSteps, artifacts)
      return
    }
    if (part.type === 'source-url') {
      addSource({ id: part.sourceId, title: part.title, url: part.url })
      return
    }
    switch (part.type) {
      case 'text':
        if (answerPolicy && textCount !== answerIndex && part.text.trim() !== '') {
          steps.push({ id: `note-${index}`, kind: 'note', label: part.text })
        }
        textCount++
        break
      case 'reasoning': {
        const step = rules.reasoning
          ? rules.reasoning(part, index)
          : {
              id: `reasoning-${steps.length}`,
              kind: 'thinking' as const,
              label: 'Thinking',
              detail: part.text || undefined,
              status: 'done' as const,
            }
        if (step) steps.push(step)
        break
      }
      case 'file': {
        const file: Extract<ChatMessagePart, { type: 'file' }> = {
          type: 'file',
          mediaType: part.mediaType,
          ...(part.filename !== undefined ? { filename: part.filename } : {}),
          ...(part.url !== undefined ? { url: part.url } : {}),
        }
        files.push(file)
        break
      }
      // step-start, source, data-* and the rest are not drawn.
    }
  })

  const duration = (): number | null => {
    if (typeof thoughtFor === 'number') return thoughtFor
    const fromRules = rules.duration?.(message.metadata as METADATA | undefined)
    if (typeof fromRules === 'number' && Number.isFinite(fromRules) && fromRules >= 0) return fromRules
    return readThoughtFor(message.metadata) ?? null
  }

  parts.push(...files)
  // One plan and one artifact part per turn, after files and before the process.
  if (planSteps.size > 0) parts.push({ type: 'plan', steps: [...planSteps.values()] })
  if (artifacts.size > 0) parts.push({ type: 'artifact', artifacts: [...artifacts.values()] })

  // Notes alone are not a process: a turn with only text stays plain text.
  const hasProcess = steps.length > 0 && (!answerPolicy || steps.some((step) => step.kind !== 'note'))
  if (hasProcess) {
    parts.push({
      type: 'process',
      // Always `done`: `ChatMessage`'s `streaming` flag owns liveness. Part states are not
      // trusted for it — an aborted or failed stream leaves reasoning at `streaming`.
      status: 'done',
      durationSeconds: duration(),
      steps,
    })
  }
  if (answerPolicy && hasProcess) {
    if (answerIndex !== -1) parts.push({ type: 'text', text: texts[answerIndex] })
  } else {
    for (const text of texts) {
      if (answerPolicy && text.trim() === '') continue
      parts.push({ type: 'text', text })
    }
  }

  if (sources.length > 0) parts.push({ type: 'sources', sources })
  return parts
}
