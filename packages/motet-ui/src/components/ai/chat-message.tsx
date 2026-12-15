'use client'

import { Check, Copy, FileText, RefreshCw, ThumbsDown, ThumbsUp, Volume2 } from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'
import { BrandGlyph } from '../foundation/brand-glyph'
import { CodeBlock } from './code-block'
import { Markdown } from './markdown'
import { StreamingCursor } from './streaming-text'
import { SourceCitations, type CitationSource } from './source-citations'
import { ThinkingAccordion, type ThinkingStep } from './thinking-accordion'
import { ProcessTimeline, type ProcessStep } from './process-timeline'
import { ToolCallCard, type ToolCallData } from './tool-call-card'

export type ChatMessagePart =
  | { type: 'text'; text: string }
  | {
      type: 'reasoning'
      status: 'thinking' | 'done'
      durationSeconds?: number
      steps?: ThinkingStep[]
      /** Shown as a single step when `steps` is absent. */
      text?: string
    }
  | { type: 'tool'; tool: ToolCallData }
  | {
      type: 'process'
      status: 'running' | 'done'
      durationSeconds?: number | null
      steps: ProcessStep[]
    }
  | { type: 'sources'; sources: CitationSource[] }
  | { type: 'code'; code: string; language: string; filename?: string; runnable?: boolean }
  | { type: 'file'; name: string; size?: string }
  | { type: 'data'; data: unknown }

type TextPart = Extract<ChatMessagePart, { type: 'text' }>
type FilePart = Extract<ChatMessagePart, { type: 'file' }>
type DataPart = Extract<ChatMessagePart, { type: 'data' }>

export interface ChatMessageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'content'> {
  id: string
  role: 'user' | 'assistant'
  parts?: ChatMessagePart[]
  /** Shorthand for a single text part. Ignored when `parts` is given. */
  content?: string
  modelName?: string
  timestamp?: string
  /** Appends a cursor to the text and holds back actions, code and sources. */
  streaming?: boolean
  /** Replaces the default assistant glyph. */
  avatar?: ReactNode
  /** Renders a text part. The default renders Markdown for assistant messages and plain text for user messages. */
  renderText?: (part: TextPart) => ReactNode
  /** Renders a `data` part. Data parts render nothing by default. */
  renderData?: (part: DataPart) => ReactNode
  vote?: 'up' | 'down' | null
  onVoteChange?: (vote: 'up' | 'down' | null) => void
  /** Fires after each successful copy. */
  onCopy?: () => void
  /** Fires when the clipboard is unavailable or the write is rejected. */
  onCopyError?: (error: unknown) => void
  /** Overrides the labels of every reasoning part. Omitted keys keep the English defaults. */
  reasoningLabels?: {
    thinking?: ReactNode
    formatDone?: (seconds: number | null) => ReactNode
  }
  /** Overrides the labels of every process part. Omitted keys keep the English defaults. */
  processLabels?: {
    running?: ReactNode
    formatDone?: (info: { durationSeconds: number | null; stepCount: number }) => ReactNode
  }
  /** Forwarded to every process part's timeline, to render step bodies. */
  renderStepDetail?: (step: ProcessStep) => ReactNode
  onRegenerate?: () => void
  onSpeak?: () => void
  speaking?: boolean
}

const defaultRenderText = (part: TextPart) => (
  <span className="whitespace-pre-line">{part.text}</span>
)

export const ChatMessage = forwardRef<HTMLDivElement, ChatMessageProps>(function ChatMessage(
  {
    id,
    role,
    parts: partsProp,
    content,
    modelName,
    timestamp,
    streaming = false,
    avatar,
    renderText,
    renderData,
    vote: voteProp,
    onVoteChange,
    onCopy,
    onCopyError,
    reasoningLabels,
    processLabels,
    renderStepDetail,
    onRegenerate,
    onSpeak,
    speaking = false,
    className,
    ...props
  },
  ref,
) {
  const [vote, setVote] = useControllableState<'up' | 'down' | null>({
    value: voteProp,
    defaultValue: null,
    onChange: onVoteChange,
  })
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const renderPartText =
    renderText ??
    (role === 'assistant' ? (part: TextPart) => <Markdown text={part.text} /> : defaultRenderText)

  const parts: ChatMessagePart[] = partsProp ?? (content ? [{ type: 'text', text: content }] : [])
  const copyText = parts
    .filter((p): p is TextPart => p.type === 'text')
    .map((p) => p.text)
    .join('\n\n')

  const hasActions = Boolean(copyText || onVoteChange || onSpeak || onRegenerate)

  const handleCopy = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) {
      onCopyError?.(new Error('Clipboard is not available'))
      return
    }
    clipboard.writeText(copyText).then(
      () => {
        if (mounted.current) {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), 1800)
        }
        onCopy?.()
      },
      (error: unknown) => onCopyError?.(error),
    )
  }

  if (role === 'user') {
    const texts = parts.filter((p): p is TextPart => p.type === 'text')
    const files = parts.filter((p): p is FilePart => p.type === 'file')
    return (
      <div
        ref={ref}
        data-message-id={id}
        className={cn('flex flex-col items-end gap-2 motet-animate-fade-in', className)}
        {...props}
      >
        {files.map((part, i) => (
          <FileChip key={i} name={part.name} size={part.size} />
        ))}
        {texts.length > 0 && (
          <div className="max-w-[82%] rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]">
            {texts.map((part, i) => (
              <div key={i}>{renderPartText(part)}</div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const lastTextIndex = parts.map((p) => p.type).lastIndexOf('text')

  const renderPart = (part: ChatMessagePart, index: number): ReactNode => {
    switch (part.type) {
      case 'text':
        return (
          <div
            key={index}
            className={cn(
              'text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]',
              streaming && index === lastTextIndex && 'motet-markdown-streaming',
            )}
          >
            {renderPartText(part)}
            {streaming && index === lastTextIndex && <StreamingCursor />}
          </div>
        )
      case 'reasoning':
        return (
          <ThinkingAccordion
            key={index}
            status={part.status}
            durationSeconds={part.durationSeconds ?? null}
            steps={part.steps ?? (part.text ? [{ id: 'text', label: part.text }] : [])}
            defaultOpen={part.status === 'thinking'}
            thinkingLabel={reasoningLabels?.thinking}
            formatDoneLabel={reasoningLabels?.formatDone}
          />
        )
      case 'tool':
        return <ToolCallCard key={index} tool={part.tool} />
      case 'process':
        return (
          <ProcessTimeline
            key={index}
            status={part.status}
            durationSeconds={part.durationSeconds ?? null}
            steps={part.steps}
            runningLabel={processLabels?.running}
            formatDoneLabel={processLabels?.formatDone}
            renderDetail={renderStepDetail}
          />
        )
      case 'code':
        return streaming ? null : (
          <CodeBlock
            key={index}
            code={part.code}
            language={part.language}
            filename={part.filename}
            runnable={part.runnable}
          />
        )
      case 'sources':
        return streaming || part.sources.length === 0 ? null : (
          <SourceCitations key={index} sources={part.sources} />
        )
      case 'file':
        return <FileChip key={index} name={part.name} size={part.size} />
      case 'data':
        return renderData ? <div key={index}>{renderData(part)}</div> : null
    }
  }

  return (
    <div
      ref={ref}
      data-message-id={id}
      className={cn('flex items-start gap-3.5 motet-animate-fade-in', className)}
      {...props}
    >
      <div
        data-slot="avatar"
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] text-[var(--mt-text-primary)]',
          // The 2px nudge lines the avatar up with a text part's line box.
          // With a modelName header the first row is the 28px header itself.
          !modelName && 'mt-0.5',
        )}
      >
        {avatar ?? <BrandGlyph size={15} spinning={streaming} />}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {modelName && (
          <div className="flex h-7 items-center gap-2">
            <span className="text-xs font-semibold text-[var(--mt-text-primary)]">{modelName}</span>
            {timestamp && (
              <span className="font-mono text-[11px] text-[var(--mt-text-tertiary)]">
                {timestamp}
              </span>
            )}
          </div>
        )}

        {parts.map(renderPart)}

        {!streaming && hasActions && (
          <div
            role="group"
            aria-label="Message actions"
            className="flex items-center gap-0.5 pt-0.5 text-[var(--mt-text-tertiary)]"
          >
            {copyText && (
              <ActionButton
                onClick={handleCopy}
                label={copied ? 'Copied' : 'Copy'}
                icon={
                  copied ? (
                    <Check className="h-3.5 w-3.5 text-[var(--mt-status-success)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
              />
            )}
            {onVoteChange && (
              <>
                <ActionButton
                  onClick={() => setVote(vote === 'up' ? null : 'up')}
                  label="Good response"
                  pressed={vote === 'up'}
                  icon={<ThumbsUp className="h-3.5 w-3.5" />}
                />
                <ActionButton
                  onClick={() => setVote(vote === 'down' ? null : 'down')}
                  label="Bad response"
                  pressed={vote === 'down'}
                  icon={<ThumbsDown className="h-3.5 w-3.5" />}
                />
              </>
            )}
            {onSpeak && (
              <ActionButton
                onClick={onSpeak}
                label={speaking ? 'Stop reading' : 'Read aloud'}
                pressed={speaking}
                icon={<Volume2 className="h-3.5 w-3.5" />}
              />
            )}
            {onRegenerate && (
              <ActionButton
                onClick={onRegenerate}
                label="Regenerate"
                icon={<RefreshCw className="h-3.5 w-3.5" />}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
})

function FileChip({ name, size }: { name: string; size?: string }) {
  return (
    <div className="inline-flex max-w-full items-center gap-2 self-start rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-subtle)] px-2.5 py-1 text-xs text-[var(--mt-text-primary)]">
      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--mt-text-secondary)]" aria-hidden="true" />
      <span className="max-w-[160px] truncate font-medium">{name}</span>
      {size && (
        <span className="font-mono text-[10px] text-[var(--mt-text-tertiary)]">{size}</span>
      )}
    </div>
  )
}

function ActionButton({
  icon,
  label,
  pressed,
  onClick,
}: {
  icon: ReactNode
  label: string
  /** Set for toggles; leaves `aria-pressed` off plain actions. */
  pressed?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
        pressed
          ? 'bg-[var(--mt-bg-subtle)] text-[var(--mt-text-primary)]'
          : 'hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)]',
      )}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  )
}
