'use client'

import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  PenLine,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, labelText, useMotetLabels } from '../../lib/motet-labels'
import { MotetPortal } from '../../lib/portal'
import { usePosition } from '../../lib/position'
import { useEscape } from '../../lib/use-escape'
import { useOutsideClick } from '../../lib/use-outside-click'
import { usePaintLayer } from '../../lib/use-paint-layer'
import { Markdown } from './markdown'
import { AttachmentChip } from './attachment-chip'
import { FileReference } from './file-reference'
import { AttachmentThumbnail, isImagePreview } from './attachment-thumbnail'
import { ProcessTimeline, type ProcessDoneInfo, type ProcessStep } from './process-timeline'
import { StreamingCursor } from './streaming-cursor'
import { PlanList, type PlanStep } from './plan-list'
import { ArtifactCard, type ArtifactFile } from './artifact-card'

export type { PlanStep } from './plan-list'
export type { ArtifactFile } from './artifact-card'

export interface CitationSource {
  id: string
  title: string
  url: string
  /** Browser-loaded only when it is an http(s) URL; a letter badge stands in otherwise. */
  favicon?: string
  /** Shown instead of the URL hostname when given. */
  domain?: string
}

export type ChatMessagePart =
  | { type: 'text'; text: string }
  | { type: 'sources'; sources: CitationSource[] }
  | {
      type: 'process'
      status: 'running' | 'done'
      durationSeconds?: number | null
      steps: ProcessStep[]
    }
  | { type: 'file'; mediaType: string; filename?: string; url?: string }
  | { type: 'plan'; steps: PlanStep[] }
  | { type: 'artifact'; artifacts: ArtifactFile[] }
  | { type: 'interjection'; id: string; text: string; state: 'queued' | 'delivered' }

type TextPart = Extract<ChatMessagePart, { type: 'text' }>
type FilePart = Extract<ChatMessagePart, { type: 'file' }>

/** Optional overrides for the short action-bar labels. Omitted keys keep English. */
export interface MessageActionLabels {
  copy?: ReactNode
  copied?: ReactNode
  regenerate?: ReactNode
  edit?: ReactNode
  save?: ReactNode
  cancel?: ReactNode
  goodResponse?: ReactNode
  badResponse?: ReactNode
  previousBranch?: ReactNode
  nextBranch?: ReactNode
}

/** A controlled branch indicator. The host supplies the current index and handles navigation. */
export interface MessageBranch {
  index: number
  count: number
  onNavigate?: (direction: 'previous' | 'next') => void
}

/** A failed message. The host owns the text and decides what Retry does. */
export interface MessageError {
  message: string
  onRetry?: () => void
}

export interface ChatMessageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'content'> {
  id: string
  role: 'user' | 'assistant'
  parts?: ChatMessagePart[]
  /** Shorthand for a single text part. Ignored when `parts` is given. */
  content?: string
  modelName?: string
  timestamp?: string
  /** Appends a cursor to the last text part and holds back the action bar. */
  streaming?: boolean
  /** Optional leading avatar for assistant messages. None is rendered by default. */
  avatar?: ReactNode
  /** Renders a text part. The default renders Markdown for assistant messages and plain text for user messages. */
  renderText?: (part: TextPart) => ReactNode
  /** Asks the host to open a `file` part when its chip is clicked. */
  onOpenFile?: (part: FilePart) => void
  /** Asks the host to open an `artifact` part's file. The component loads nothing itself. */
  onOpenArtifact?: (artifact: ArtifactFile) => void
  /** Asks the host to download an `artifact` part's file. No link is rendered. */
  onDownloadArtifact?: (artifact: ArtifactFile) => void
  /** Fires after each successful copy. */
  onCopy?: () => void
  /** Fires when the clipboard is unavailable or the write is rejected. */
  onCopyError?: (error: unknown) => void
  /** Overrides the labels of every process part. Omitted keys keep the English defaults. */
  processLabels?: {
    running?: ReactNode
    formatDone?: (info: ProcessDoneInfo) => ReactNode
  }
  /** Rendered in each process part's header once the turn is done. */
  processIcon?: ReactNode
  /** Fires after a process step's copy text was written to the clipboard. */
  onCopyStep?: (step: ProcessStep) => void
  /** Fires when a process step's clipboard is unavailable or the write is rejected. */
  onCopyStepError?: (error: unknown) => void
  /** Forwarded to every process part's timeline, to render step bodies. */
  renderStepDetail?: (step: ProcessStep) => ReactNode
  /** Assistant only: asks the host to generate this reply again. */
  onRegenerate?: () => void
  /** User only: opens a local editor and reports the saved text. `parts` stays untouched. */
  onEdit?: (text: string) => void
  /** Assistant only: the current feedback value. The host owns this state. */
  feedback?: 'up' | 'down' | null
  /** Assistant only: reports a new feedback value, or `null` when the current one is cleared. */
  onFeedback?: (value: 'up' | 'down' | null) => void
  /** Assistant only: a `‹ index + 1/count ›` indicator with boundary-disabled buttons. */
  branch?: MessageBranch
  /** Host-supplied controls appended after the default buttons. Rendered for both roles. */
  actions?: ReactNode
  /** Overrides action labels. Omitted keys keep the English defaults. */
  actionLabels?: MessageActionLabels
  /** Shows one error line and hides this message's action bar. Supported by both roles. */
  error?: MessageError
  /** Overrides the Retry label. Omitted keys keep the English default. */
  errorLabels?: { retry?: ReactNode }
}

type ActionLabelKey = keyof MessageActionLabels

/** Shared by the editor's Save and Cancel buttons. */
const textButtonClass =
  'inline-flex h-7 items-center rounded-lg px-2 text-xs transition-colors cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]'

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
    onOpenFile,
    onOpenArtifact,
    onDownloadArtifact,
    onCopy,
    onCopyError,
    processLabels,
    processIcon,
    onCopyStep,
    onCopyStepError,
    renderStepDetail,
    onRegenerate,
    onEdit,
    feedback,
    onFeedback,
    branch,
    actions,
    actionLabels,
    error,
    errorLabels,
    className,
    ...props
  },
  ref,
) {
  const [copied, setCopied] = useState(false)
  // Local UI state only, like `copied`: the editor never rewrites `parts`.
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  // An error transition, or a new id/content shorthand for this message, ends
  // the local edit. Parts identity is deliberately not a dependency: hosts may
  // compute `parts` during every render, and equal parts are the same message.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditing(false)
    setDraft('')
  }, [error, id, content])

  const renderPartText =
    renderText ??
    (role === 'assistant' ? (part: TextPart) => <Markdown text={part.text} /> : defaultRenderText)

  const parts: ChatMessagePart[] = partsProp ?? (content ? [{ type: 'text', text: content }] : [])
  const copyText = parts
    .filter((p): p is TextPart => p.type === 'text')
    .map((p) => p.text)
    .join('\n\n')

  const providerLabels = useMotetLabels()
  // The provider is only the default: `actionLabels` / `errorLabels` still win.
  const label = (key: ActionLabelKey): ReactNode =>
    actionLabels?.[key] ?? providerLabels[key] ?? DEFAULT_MOTET_LABELS[key]
  const ariaLabel = (key: ActionLabelKey): string =>
    labelText(actionLabels?.[key] ?? providerLabels[key], DEFAULT_MOTET_LABELS[key])
  const retryLabel: ReactNode =
    errorLabels?.retry ?? providerLabels.retry ?? DEFAULT_MOTET_LABELS.retry
  const retryAriaLabel = labelText(
    errorLabels?.retry ?? providerLabels.retry,
    DEFAULT_MOTET_LABELS.retry,
  )
  const branchInfo =
    branch &&
    Number.isInteger(branch.index) &&
    Number.isInteger(branch.count) &&
    branch.count > 1 &&
    branch.index >= 0 &&
    branch.index < branch.count
      ? branch
      : undefined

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

  const errorRow = error && (
    <MessageErrorRow error={error} retryLabel={retryLabel} retryAriaLabel={retryAriaLabel} />
  )

  if (role === 'user') {
    const texts = parts.filter((p): p is TextPart => p.type === 'text')
    const files = parts.filter((p): p is FilePart => p.type === 'file')
    const previews = files.filter(isImagePreview)
    const documents = files.filter((part) => !isImagePreview(part))
    // The bubble separates text parts with a space; the draft starts from that same text.
    const bubbleText = texts.map((part) => part.text).join(' ')
    const showEditor = editing && !error && !streaming
    const showActions = !streaming && !editing && !error && (Boolean(onEdit) || actions != null)
    const editorButton = (key: 'save' | 'cancel', onClick: () => void) => (
      <button
        type="button"
        aria-label={ariaLabel(key)}
        title={ariaLabel(key)}
        onClick={onClick}
        className={textButtonClass}
      >
        {label(key)}
      </button>
    )
    return (
      <div
        ref={ref}
        data-message-id={id}
        className={cn('flex flex-col items-end gap-2 motet-animate-fade-in', className)}
        {...props}
      >
        {showEditor ? (
          <div data-slot="message-editor" className="flex w-full max-w-[82%] flex-col items-end gap-2">
            <textarea
              aria-label={ariaLabel('edit')}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={3}
              className="w-full resize-y rounded-[22px] rounded-br-md border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            />
            <MessageActionsGroup className="flex items-center gap-1 text-[var(--mt-text-tertiary)]">
              {editorButton('save', () => {
                onEdit?.(draft)
                setEditing(false)
              })}
              {editorButton('cancel', () => setEditing(false))}
            </MessageActionsGroup>
          </div>
        ) : (
          <div className="max-w-[82%] rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]">
            {previews.length > 0 && (
              <div data-slot="file-previews" className="mb-2 flex flex-wrap justify-start gap-2">
                {previews.map((part, i) => (
                  <AttachmentThumbnail key={i} name={part.filename ?? part.mediaType} url={part.url} />
                ))}
              </div>
            )}
            {documents.length > 0 && (
              <span data-slot="file-references" className="inline">
                {documents.map((part, i) => (
                  <Fragment key={i}>
                    <FileReference
                      name={part.filename ?? part.mediaType}
                      mediaType={part.mediaType}
                      onOpen={onOpenFile ? () => onOpenFile(part) : undefined}
                    />
                    {' '}
                  </Fragment>
                ))}
              </span>
            )}
            {texts.map((part, i) => (
              <Fragment key={i}>{renderPartText(part)}{' '}</Fragment>
            ))}
          </div>
        )}
        {showActions && (
          <MessageActionsGroup className="-mr-1.5 flex items-center gap-0.5 pt-0.5 text-[var(--mt-text-tertiary)]">
            {onEdit && (
              <ActionButton
                onClick={() => {
                  setDraft(bubbleText)
                  setEditing(true)
                }}
                ariaLabel={ariaLabel('edit')}
                icon={<PenLine className="h-3.5 w-3.5" />}
              />
            )}
            {actions}
          </MessageActionsGroup>
        )}
        {errorRow}
      </div>
    )
  }

  const lastTextIndex = parts.map((p) => p.type).lastIndexOf('text')

  // A stream can insert a new part kind (plan, artifact, interjection) before
  // existing ones. Key by kind and its nth occurrence so those blocks keep
  // their local state instead of remounting on every index shift.
  const seen = new Map<ChatMessagePart['type'], number>()
  const partKeys = parts.map((part) => {
    const nth = seen.get(part.type) ?? 0
    seen.set(part.type, nth + 1)
    return part.type === 'interjection' ? `interjection-${part.id}` : `${part.type}-${nth}`
  })

  const renderPart = (part: ChatMessagePart, index: number): ReactNode => {
    const key = partKeys[index]
    switch (part.type) {
      case 'text':
        return (
          <div
            key={key}
            className={cn(
              'text-[14.5px] leading-[1.72] text-[var(--mt-text-primary)]',
              streaming && index === lastTextIndex && 'motet-markdown-streaming',
            )}
          >
            {renderPartText(part)}
            {streaming && index === lastTextIndex && <StreamingCursor />}
          </div>
        )
      case 'sources':
        return streaming || part.sources.length === 0 ? null : (
          <SourcePopover key={key} sources={part.sources} />
        )
      case 'process':
        return (
          <ProcessTimeline
            key={key}
            status={streaming ? 'running' : part.status}
            durationSeconds={part.durationSeconds ?? null}
            steps={part.steps}
            runningLabel={processLabels?.running}
            formatDoneLabel={processLabels?.formatDone}
            headerIcon={processIcon}
            renderDetail={renderStepDetail}
            onCopyStep={onCopyStep}
            onCopyStepError={onCopyStepError}
          />
        )
      case 'file':
        return isImagePreview(part) ? (
          <AttachmentThumbnail key={key} name={part.filename ?? part.mediaType} url={part.url} />
        ) : (
          <FileChip key={key} part={part} onOpenFile={onOpenFile} />
        )
      case 'plan':
        return <PlanList key={key} steps={part.steps} />
      case 'artifact':
        return (
          <ArtifactCard
            key={key}
            artifacts={part.artifacts}
            onOpenArtifact={onOpenArtifact}
            onDownloadArtifact={onDownloadArtifact}
          />
        )
      case 'interjection':
        // A user message sent while the turn was running. It stays visible
        // while streaming, is plain text (never Markdown or HTML), and is not
        // part of the Copy action.
        return (
          <div key={key} className="flex justify-end">
            <div
              data-mt-interjection-state={part.state}
              className="max-w-[82%] whitespace-pre-line rounded-[22px] rounded-br-md border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-user-bubble)] px-4 py-2.5 text-left text-[14.5px] leading-relaxed text-[var(--mt-text-primary)]"
            >
              {part.text}
            </div>
          </div>
        )
    }
  }

  return (
    <div
      ref={ref}
      data-message-id={id}
      className={cn('flex items-start gap-3.5 motet-animate-fade-in', className)}
      {...props}
    >
      {avatar && (
        <div
          data-slot="avatar"
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] text-[var(--mt-text-primary)]',
            // The 2px nudge lines the avatar up with a text part's line box.
            // With a modelName header the first row is the 28px header itself.
            !modelName && 'mt-0.5',
          )}
        >
          {avatar}
        </div>
      )}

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

        {!streaming &&
          !error &&
          (copyText || onRegenerate || onFeedback || branchInfo || actions != null) && (
            <MessageActionsGroup className="-ml-1.5 flex items-center gap-0.5 pt-0.5 text-[var(--mt-text-tertiary)]">
              {copyText && (
                <ActionButton
                  onClick={handleCopy}
                  ariaLabel={ariaLabel(copied ? 'copied' : 'copy')}
                  icon={
                    copied ? (
                      <Check className="h-3.5 w-3.5 text-[var(--mt-status-success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )
                  }
                />
              )}
              {onRegenerate && (
                <ActionButton
                  onClick={onRegenerate}
                  ariaLabel={ariaLabel('regenerate')}
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                />
              )}
              {onFeedback && (
                <>
                  <ActionButton
                    onClick={() => onFeedback(feedback === 'up' ? null : 'up')}
                    ariaLabel={ariaLabel('goodResponse')}
                    icon={
                      <ThumbsUp
                        className={cn(
                          'h-3.5 w-3.5',
                          feedback === 'up' && 'text-[var(--mt-status-success)]',
                        )}
                      />
                    }
                    pressed={feedback === 'up'}
                  />
                  <ActionButton
                    onClick={() => onFeedback(feedback === 'down' ? null : 'down')}
                    ariaLabel={ariaLabel('badResponse')}
                    icon={
                      <ThumbsDown
                        className={cn(
                          'h-3.5 w-3.5',
                          feedback === 'down' && 'text-[var(--mt-status-danger)]',
                        )}
                      />
                    }
                    pressed={feedback === 'down'}
                  />
                </>
              )}
              {branchInfo && (
                <span className="inline-flex items-center gap-0.5">
                  <ActionButton
                    onClick={() => branchInfo.onNavigate?.('previous')}
                    disabled={!branchInfo.onNavigate || branchInfo.index === 0}
                    ariaLabel={ariaLabel('previousBranch')}
                    icon={<ChevronLeft className="h-3.5 w-3.5" />}
                  />
                  <span className="px-0.5 font-mono text-[11px]">
                    {`‹ ${branchInfo.index + 1}/${branchInfo.count} ›`}
                  </span>
                  <ActionButton
                    onClick={() => branchInfo.onNavigate?.('next')}
                    disabled={
                      !branchInfo.onNavigate || branchInfo.index === branchInfo.count - 1
                    }
                    ariaLabel={ariaLabel('nextBranch')}
                    icon={<ChevronRight className="h-3.5 w-3.5" />}
                  />
                </span>
              )}
              {actions}
            </MessageActionsGroup>
          )}
        {errorRow}
      </div>
    </div>
  )
})

/** The same group label for the action bars and the local editor's buttons. */
function MessageActionsGroup({ className, children }: { className: string; children: ReactNode }) {
  const providerLabels = useMotetLabels()
  return (
    <div
      role="group"
      aria-label={labelText(providerLabels.messageActions, DEFAULT_MOTET_LABELS.messageActions)}
      className={className}
    >
      {children}
    </div>
  )
}

/** A readable error line. The status has text, so it never relies on colour alone. */
function MessageErrorRow({
  error,
  retryLabel,
  retryAriaLabel,
}: {
  error: MessageError
  retryLabel: ReactNode
  retryAriaLabel: string
}) {
  const providerLabels = useMotetLabels()
  return (
    <div
      data-slot="message-error"
      role="alert"
      className="flex w-fit max-w-full items-center gap-2 text-xs text-[var(--mt-status-danger)]"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="shrink-0 font-medium">
        {providerLabels.error ?? DEFAULT_MOTET_LABELS.error}
      </span>
      <span className="min-w-0 text-[var(--mt-text-secondary)]">{error.message}</span>
      {error.onRetry && (
        <button
          type="button"
          aria-label={retryAriaLabel}
          title={retryAriaLabel}
          onClick={error.onRetry}
          className="inline-flex h-7 shrink-0 items-center rounded-lg px-2 text-xs transition-colors cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          {retryLabel}
        </button>
      )}
    </div>
  )
}

/** Visual attachment row for a `file` part. Never renders `url` as a resource. */
function FileChip({ part, onOpenFile }: { part: FilePart; onOpenFile?: (part: FilePart) => void }) {
  return (
    <AttachmentChip
      name={part.filename ?? part.mediaType}
      mediaType={part.mediaType}
      dataSlot="file-part"
      onOpen={onOpenFile ? () => onOpenFile(part) : undefined}
    />
  )
}

/** Only web URLs may reach `href` or a favicon `<img src>`. */
function isWebUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

function getCitationDomain(source: Pick<CitationSource, 'url' | 'domain'>): string {
  if (source.domain) return source.domain
  try {
    return new URL(source.url).hostname.replace(/^www\./, '')
  } catch {
    return source.url
  }
}

function SourceFavicon({ source }: { source: CitationSource }) {
  const [failed, setFailed] = useState(false)
  const favicon = source.favicon && isWebUrl(source.favicon) ? source.favicon : undefined
  const domain = getCitationDomain(source)
  if (favicon && !failed) {
    return (
      <img
        src={favicon}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-4 w-4 shrink-0 rounded-sm"
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-[var(--mt-bg-surface)] bg-[var(--mt-bg-subtle)] font-mono text-[9px] font-semibold uppercase text-[var(--mt-text-primary)]"
    >
      {domain[0] ?? '?'}
    </span>
  )
}

/** The default interactive citation list for a `sources` part. */
function SourcePopover({ sources }: { sources: CitationSource[] }) {
  const providerLabels = useMotetLabels()
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const panelId = `${useId()}-sources`
  const safe = sources.filter((source) => isWebUrl(source.url))
  const { floatingStyles } = usePosition(triggerRef, panelRef, { placement: 'bottom-start', offset: 8 })
  const zIndex = usePaintLayer(open)
  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }
  useEscape(open, close)
  useOutsideClick([triggerRef, panelRef], () => setOpen(false), open)
  // Keyboard users can open another popover without a pointer press; close
  // this one as soon as focus leaves the trigger and the panel.
  useEffect(() => {
    if (!open) return
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [open])
  // The portal mounts a render after `open` flips, so focus from the ref.
  const setPanelRef = useCallback((node: HTMLDivElement | null) => {
    panelRef.current = node
    node?.querySelector('a')?.focus()
  }, [])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--mt-text-secondary)] transition-colors cursor-pointer hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
      >
        <span className="flex -space-x-1.5" aria-hidden="true">
          {sources.slice(0, 3).map((source) => (
            <SourceFavicon key={source.id} source={source} />
          ))}
        </span>
        <span>
          {sources.length} {sources.length === 1
            ? (providerLabels.sourceOne ?? DEFAULT_MOTET_LABELS.sourceOne)
            : (providerLabels.sourcesMany ?? DEFAULT_MOTET_LABELS.sourcesMany)}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-150',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      {open && (
        <MotetPortal themeFrom={triggerRef}>
          <div
            ref={setPanelRef}
            id={panelId}
            role="dialog"
            aria-label={labelText(
              providerLabels.sources ?? DEFAULT_MOTET_LABELS.sources,
              DEFAULT_MOTET_LABELS.sources,
            )}
            style={{ ...floatingStyles, zIndex, boxShadow: 'var(--mt-shadow-popover)' }}
            className="w-[320px] rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] p-1.5 motet-animate-fade-in"
          >
            <div className="flex max-h-[min(50vh,320px)] flex-col gap-0.5 overflow-y-auto">
              {safe.map((source) => (
                <a
                  key={source.id}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--mt-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
                >
                  <SourceFavicon source={source} />
                  <span className="min-w-0 flex-1">
                    <span className="flex truncate text-xs text-[var(--mt-text-primary)]">{source.title}</span>
                    <span className="flex truncate font-mono text-[10px] text-[var(--mt-text-tertiary)]">
                      {getCitationDomain(source)}
                    </span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </MotetPortal>
      )}
    </>
  )
}

function ActionButton({
  icon,
  ariaLabel,
  onClick,
  disabled,
  pressed,
}: {
  icon: ReactNode
  ariaLabel: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={ariaLabel}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      className="inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  )
}
