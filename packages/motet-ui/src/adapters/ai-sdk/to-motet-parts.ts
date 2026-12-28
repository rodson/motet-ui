import {
  getToolName,
  isToolUIPart,
  type DynamicToolUIPart,
  type Experimental_SteeringMessageUIPart,
  type ToolUIPart,
  type UIMessage,
} from 'ai'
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
  /**
   * Maps a `steering-message` part (a user message sent while the turn ran) to
   * an `interjection` part, or `undefined` to skip it. Without a rule, the
   * steering message's text parts become a `delivered` interjection; empty and
   * non-text content is dropped. Only the `interjection` branch is drawn.
   */
  interjection?: (part: Experimental_SteeringMessageUIPart) => ChatMessagePart | undefined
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
  /**
   * Places each assembled block at its position in `message.parts` instead of
   * using the fixed `file → plan → artifact → interjection → process → text →
   * sources` order. The one `process` and one `sources` part still aggregate
   * the whole turn; text parts keep their own positions. Default `false`.
   */
  preserveOrder?: boolean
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

type InterjectionPart = Extract<ChatMessagePart, { type: 'interjection' }>

/** Ids come from model-adjacent streams too, so accept only a bounded, markup-free shape. */
const INTERJECTION_ID = /^[A-Za-z0-9_.:-]{1,200}$/

/** The user-authored text of a steering message. Files and other non-text parts are dropped. */
function steeringText(part: Experimental_SteeringMessageUIPart): string {
  const content: unknown = (part as { parts?: unknown }).parts
  if (!Array.isArray(content)) return ''
  const texts: string[] = []
  for (const item of content) {
    if (typeof item !== 'object' || item === null) continue
    const candidate = item as { type?: unknown; text?: unknown }
    if (candidate.type === 'text' && typeof candidate.text === 'string' && candidate.text.trim() !== '') {
      texts.push(candidate.text)
    }
  }
  return texts.join('\n\n')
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
  origins?: { process: number; plan: number; artifact: number; sources: number },
  index = 0,
): void {
  for (const part of parts) {
    if (part.type === 'plan') {
      // Full snapshot: clear before setting, then let the array order stand.
      planSteps.clear()
      for (const step of part.steps) planSteps.set(step.id, step)
      if (origins && origins.plan === Infinity) origins.plan = index
    } else if (part.type === 'artifact') {
      for (const artifact of part.artifacts) artifacts.set(artifact.id, artifact)
      if (origins && origins.artifact === Infinity) origins.artifact = index
    }
  }
}

/** Turns an AI SDK UI message into the parts `ChatMessage` renders. */
export function toMotetParts<METADATA = unknown>(
  message: UIMessage<METADATA>,
  options: ToMotetPartsOptions<METADATA> = {},
): ChatMessagePart[] {
  const { thoughtFor, rules = {}, preserveOrder = false } = options
  const texts: string[] = []
  const textOrigins: number[] = []
  const parts: ChatMessagePart[] = []
  const files: ChatMessagePart[] = []
  const fileOrigins: number[] = []
  const steps: ProcessStep[] = []
  const sources: CitationSource[] = []
  const planSteps = new Map<string, PlanStep>()
  const artifacts = new Map<string, ArtifactFile>()
  const interjections: InterjectionPart[] = []
  const interjectionOrigins: number[] = []
  const origins = {
    process: Infinity,
    plan: Infinity,
    artifact: Infinity,
    sources: Infinity,
  }
  const seen = new Set<string>()
  const seenInterjections = new Set<string>()
  const noteStep = (index: number) => {
    if (preserveOrder) origins.process = Math.min(origins.process, index)
  }

  // Steering messages are collected in stream order. A candidate is validated
  // here whether it came from the default mapping or a host rule: empty text
  // and non-interjection parts draw nothing, a missing or malformed id becomes
  // a deterministic `interjection-<index>` id, and duplicate ids keep the first.
  const addInterjection = (candidate: ChatMessagePart | undefined, index: number) => {
    if (!candidate || candidate.type !== 'interjection') return
    if (typeof candidate.text !== 'string' || candidate.text.trim() === '') return
    let id: string
    if (typeof candidate.id === 'string' && INTERJECTION_ID.test(candidate.id)) {
      id = candidate.id
    } else {
      id = `interjection-${index}`
      let suffix = 1
      while (seenInterjections.has(id)) id = `interjection-${index}-${suffix++}`
    }
    if (seenInterjections.has(id)) return
    seenInterjections.add(id)
    interjections.push({
      type: 'interjection',
      id,
      text: candidate.text,
      state: candidate.state === 'queued' ? 'queued' : 'delivered',
    })
    if (preserveOrder) interjectionOrigins.push(index)
  }

  // An answer rule needs the whole text of the turn before any part is mapped.
  message.parts.forEach((part, index) => {
    if (!isToolUIPart(part) && part.type === 'text') {
      texts.push(part.text)
      textOrigins.push(index)
    }
  })
  const answerPolicy = rules.answer !== undefined
  const picked = answerPolicy ? rules.answer!(texts) : -1
  const answerIndex = Number.isInteger(picked) && picked >= 0 && picked < texts.length ? picked : -1

  const addSource = (source: { id?: string; title?: string; url: string; favicon?: string }, index: number) => {
    const url = rules.url?.(source.url) ?? source.url
    if (!isWebUrl(url) || seen.has(url)) return
    seen.add(url)
    const citation: CitationSource = { id: source.id || url, title: source.title || url, url }
    if (source.favicon && isWebUrl(source.favicon)) citation.favicon = source.favicon
    sources.push(citation)
    if (preserveOrder) origins.sources = Math.min(origins.sources, index)
  }

  let textCount = 0
  message.parts.forEach((part, index) => {
    // Tool parts carry `tool-<name>` types, so they cannot go through the switch.
    if (isToolUIPart(part)) {
      const mapped = rules.tool?.(part) ?? { steps: [toolStep(part)] }
      steps.push(...(mapped.steps ?? []))
      if (preserveOrder && (mapped.steps?.length ?? 0) > 0) origins.process = Math.min(origins.process, index)
      for (const source of mapped.sources ?? []) addSource(source, index)
      collectToolParts(mapped.parts ?? [], planSteps, artifacts, preserveOrder ? origins : undefined, index)
      return
    }
    if (part.type === 'source-url') {
      addSource({ id: part.sourceId, title: part.title, url: part.url }, index)
      return
    }
    switch (part.type) {
      case 'text':
        if (answerPolicy && textCount !== answerIndex && part.text.trim() !== '') {
          steps.push({ id: `note-${index}`, kind: 'note', label: part.text })
          noteStep(index)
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
        if (step) {
          steps.push(step)
          if (preserveOrder) origins.process = Math.min(origins.process, index)
        }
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
        if (preserveOrder) fileOrigins.push(index)
        break
      }
      case 'steering-message': {
        if (rules.interjection) {
          addInterjection(rules.interjection(part), index)
        } else {
          addInterjection(
            { type: 'interjection', id: part.id, text: steeringText(part), state: 'delivered' },
            index,
          )
        }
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

  // Notes alone are not a process: a turn with only text stays plain text.
  const hasProcess = steps.length > 0 && (!answerPolicy || steps.some((step) => step.kind !== 'note'))
  const processPart: ChatMessagePart | undefined = hasProcess
    ? {
        type: 'process',
        // Always `done`: `ChatMessage`'s `streaming` flag owns liveness. Part states are not
        // trusted for it — an aborted or failed stream leaves reasoning at `streaming`.
        status: 'done',
        durationSeconds: duration(),
        steps,
      }
    : undefined

  if (!preserveOrder) {
    parts.push(...files)
    // One plan and one artifact part per turn, after files and before the process.
    if (planSteps.size > 0) parts.push({ type: 'plan', steps: [...planSteps.values()] })
    if (artifacts.size > 0) parts.push({ type: 'artifact', artifacts: [...artifacts.values()] })
    parts.push(...interjections)
    if (processPart) parts.push(processPart)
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

  // Rank mirrors the fixed assembly, so parts with the same origin keep it.
  const rank: Record<ChatMessagePart['type'], number> = {
    file: 0,
    plan: 1,
    artifact: 2,
    interjection: 3,
    process: 4,
    text: 5,
    sources: 6,
  }
  const queue: { at: number; part: ChatMessagePart }[] = []
  const place = (at: number, part: ChatMessagePart) => queue.push({ at, part })
  files.forEach((part, i) => place(fileOrigins[i], part))
  if (planSteps.size > 0) place(origins.plan, { type: 'plan', steps: [...planSteps.values()] })
  if (artifacts.size > 0) place(origins.artifact, { type: 'artifact', artifacts: [...artifacts.values()] })
  interjections.forEach((part, i) => place(interjectionOrigins[i], part))
  if (processPart) place(origins.process, processPart)
  const drawnTexts =
    answerPolicy && hasProcess
      ? answerIndex !== -1
        ? [{ text: texts[answerIndex], at: textOrigins[answerIndex] }]
        : []
      : texts.flatMap((text, i) =>
          answerPolicy && text.trim() === '' ? [] : [{ text, at: textOrigins[i] }],
        )
  for (const { text, at } of drawnTexts) place(at, { type: 'text', text })
  if (sources.length > 0) place(origins.sources, { type: 'sources', sources })
  queue.sort((a, b) => a.at - b.at || rank[a.part.type] - rank[b.part.type])
  return queue.map(({ part }) => part)
}
