'use client'

import { BookOpen, Bot, Brain, Check, ChevronDown, ChevronRight, Code2, Copy, Eye, FilePen, Globe, Loader2, Search, SquareTerminal, Wrench } from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { DEFAULT_MOTET_LABELS, labelText, useMotetLabels } from '../../lib/motet-labels'
import { useControllableState } from '../../lib/use-controllable-state'

export type ProcessStepKind = 'thinking' | 'search' | 'open' | 'read' | 'edit' | 'command' | 'toolCall' | 'skill' | 'agent' | 'tool' | 'note'
export type ProcessStepStatus = 'running' | 'done' | 'error' | 'waiting'

/** Nesting levels of `ProcessStep.children` rendered below the top-level steps. */
export const MAX_STEP_DEPTH = 4

/** One labelled section revealed when a step is expanded. */
export interface ProcessStepSection {
  label: string
  text: string
  tone?: 'default' | 'error'
}

/** One inline fragment of a step's one-line description. */
export interface ProcessStepSegment {
  text: string
  tone?: 'muted' | 'strong' | 'success' | 'danger'
}

/** Summary of a finished turn, handed to `formatDoneLabel`. */
export interface ProcessDoneInfo {
  durationSeconds: number | null
  stepCount: number
  /** Counts of the top-level step kinds. */
  kindCounts: Partial<Record<ProcessStepKind, number>>
  /** Top-level steps whose status is `error`. */
  errorCount: number
}

export interface ProcessStep {
  id: string
  kind: ProcessStepKind
  /** One line: what the step did. Optional when `badge` / `meta` already say it. */
  label?: string
  /** Toned inline fragments used instead of `label`, bounded and clipped. */
  segments?: ProcessStepSegment[]
  /** Body revealed when the row is expanded. A row without it is not expandable. */
  detail?: string
  /** Small monospace chip before the label, e.g. a tool name. */
  badge?: string
  /** One-line context after the label, e.g. a short argument preview. */
  meta?: string
  /** Structured body: labelled blocks instead of the plain-text `detail`. */
  sections?: ProcessStepSection[]
  /** Text a row-end copy button writes to the clipboard, bounded and clipped. */
  copy?: { text: string; label?: string }
  /** Set to `false` to hide the status dot on a tool-call-like row. */
  statusDot?: boolean
  /** Defaults to `done`. */
  status?: ProcessStepStatus
  /**
   * Nested steps shown beneath this row, e.g. what a subagent did. Rendered
   * recursively as an ordered list, capped at `MAX_STEP_DEPTH` levels.
   */
  children?: ProcessStep[]
}

export interface ProcessTimelineProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> {
  status: 'running' | 'done'
  /** Seconds the turn took. `null` means unknown. */
  durationSeconds: number | null
  steps: ProcessStep[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Replaces the label shown while `status` is `running`. */
  runningLabel?: ReactNode
  /** Shown before the label once done, replacing the running spinner. */
  headerIcon?: ReactNode
  /** Replaces the label shown once done. Receives the turn's summary. */
  formatDoneLabel?: (info: ProcessDoneInfo) => ReactNode
  /** Renders a step's body. Returning nothing keeps the section or plain-text body. */
  renderDetail?: (step: ProcessStep) => ReactNode
  /** Fires after a step's copy text was written to the clipboard. */
  onCopyStep?: (step: ProcessStep) => void
  /** Fires when the clipboard is unavailable or the write is rejected. */
  onCopyStepError?: (error: unknown) => void
}

const MAX_BADGE_CHARS = 32
const MAX_META_CHARS = 120
const MAX_SECTION_CHARS = 4000
const MAX_STEP_SEGMENTS = 8
const MAX_SEGMENT_CHARS = 120
const MAX_COPY_CHARS = 4000
const COPIED_RESET_MS = 1800

function clip(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}…` : text
}

const segmentToneClass: Record<NonNullable<ProcessStepSegment['tone']>, string> = {
  muted: 'text-[var(--mt-text-tertiary)]',
  strong: 'text-[var(--mt-text-primary)] font-medium',
  success: 'text-[var(--mt-status-success)]',
  danger: 'text-[var(--mt-status-danger)]',
}

function StepLabel({ step }: { step: ProcessStep }): ReactNode {
  if (step.segments) {
    return step.segments.slice(0, MAX_STEP_SEGMENTS).map((segment, index) => (
      <span
        key={`${segment.text}-${index}`}
        className={cn(
          'min-w-0 truncate text-[13px]',
          segment.tone
            ? segmentToneClass[segment.tone]
            : 'text-[var(--mt-text-secondary)] group-hover:text-[var(--mt-text-primary)]',
        )}
      >
        {clip(segment.text, MAX_SEGMENT_CHARS - 1)}
      </span>
    ))
  }
  if (!step.label) return null
  return (
    <span className="min-w-0 truncate text-[13px] text-[var(--mt-text-secondary)] transition-colors group-hover:text-[var(--mt-text-primary)]">
      {step.label}
    </span>
  )
}

const defaultDoneLabel = ({ durationSeconds }: ProcessDoneInfo) =>
  durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds < 0
    ? 'Done'
    : `Worked for ${Number.isInteger(durationSeconds) ? durationSeconds : durationSeconds.toFixed(1)}s`

const iconClass = 'h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)]'

function KindIcon({ kind, error }: { kind: Exclude<ProcessStepKind, 'note'>; error: boolean }) {
  const cls = cn(iconClass, error && 'text-[var(--mt-status-danger)]')
  const iconProps = { className: cls, 'aria-hidden': 'true' as const, 'data-mt-step-icon': kind }
  if (kind === 'thinking') return <Brain {...iconProps} />
  if (kind === 'search') return <Search {...iconProps} />
  if (kind === 'open') return <Globe {...iconProps} />
  if (kind === 'read') return <Eye {...iconProps} />
  if (kind === 'edit') return <FilePen {...iconProps} />
  if (kind === 'command') return <SquareTerminal {...iconProps} />
  if (kind === 'toolCall') return <Wrench {...iconProps} data-mt-tool-icon="wrench" />
  if (kind === 'skill') return <BookOpen {...iconProps} data-mt-tool-icon="skill" />
  if (kind === 'agent') return <Bot {...iconProps} data-mt-tool-icon="agent" />
  return <Code2 {...iconProps} />
}

function CopyStepButton({
  step,
  onCopyStep,
  onCopyStepError,
}: {
  step: ProcessStep
  onCopyStep?: (step: ProcessStep) => void
  onCopyStepError?: (error: unknown) => void
}) {
  const providerLabels = useMotetLabels()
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

  const handleCopy = () => {
    const copy = step.copy
    if (!copy) return
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) {
      onCopyStepError?.(new Error('Clipboard is not available'))
      return
    }
    // `clip` appends an ellipsis, so the ellipsis counts towards the cap.
    clipboard.writeText(clip(copy.text, MAX_COPY_CHARS - 1)).then(
      () => {
        if (mounted.current) {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS)
        }
        onCopyStep?.(step)
      },
      (error: unknown) => onCopyStepError?.(error),
    )
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      data-mt-step-copy=""
      aria-label={
        copied
          ? labelText(
              providerLabels.copiedStep ?? DEFAULT_MOTET_LABELS.copiedStep,
              DEFAULT_MOTET_LABELS.copiedStep,
            )
          : step.copy?.label ??
            labelText(
              providerLabels.copyStep ?? DEFAULT_MOTET_LABELS.copyStep,
              DEFAULT_MOTET_LABELS.copyStep,
            )
      }
      className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1 text-[var(--mt-text-tertiary)] transition-colors hover:text-[var(--mt-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  )
}

function Row({
  step,
  depth,
  renderDetail,
  onCopyStep,
  onCopyStepError,
}: {
  step: ProcessStep
  depth: number
  renderDetail?: (step: ProcessStep) => ReactNode
  onCopyStep?: (step: ProcessStep) => void
  onCopyStepError?: (error: unknown) => void
}) {
  const uid = useId()
  const buttonId = `${uid}-trigger`
  const regionId = `${uid}-detail`
  const [open, setOpen] = useState(false)
  const status = step.status ?? 'done'
  const running = status === 'running'
  const waiting = status === 'waiting'
  const providerLabels = useMotetLabels()
  const waitingLabel = waiting ? (
    <span className="shrink-0 text-[11px] text-[var(--mt-text-tertiary)]">
      {providerLabels.waiting ?? DEFAULT_MOTET_LABELS.waiting}
    </span>
  ) : undefined
  const nested =
    depth < MAX_STEP_DEPTH && (step.children?.length ?? 0) > 0 ? (
      <StepList
        steps={step.children!}
        depth={depth + 1}
        renderDetail={renderDetail}
        onCopyStep={onCopyStep}
        onCopyStepError={onCopyStepError}
      />
    ) : undefined

  // Narration between steps: plain text, no icon and no guide line.
  if (step.kind === 'note') {
    return (
      <li className="py-1">
        <p className="m-0 text-[13px] leading-relaxed text-[var(--mt-text-secondary)]">{step.label}</p>
        {nested}
      </li>
    )
  }

  const toolCall = step.kind === 'toolCall' || step.kind === 'skill' || step.kind === 'agent'
  const icon = running ? (
    <Loader2 className={cn(iconClass, 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
  ) : (
    <KindIcon kind={step.kind} error={status === 'error'} />
  )
  const statusDot = toolCall && !running && step.statusDot !== false ? (
    <span
      data-mt-tool-status={status}
      className={cn(
        'h-1.5 w-1.5 shrink-0 rounded-full',
        status === 'error'
          ? 'bg-[var(--mt-status-danger)]'
          : status === 'waiting'
            ? 'bg-[var(--mt-text-tertiary)]'
            : 'bg-[var(--mt-status-success)]',
      )}
      aria-hidden="true"
    />
  ) : undefined
  // Only steps with a body call the slot, so plain rows never render a chevron.
  // A `waiting` step has no body of its own: the host's approval card is that
  // body, so ask the slot before deciding whether the row can be expanded.
  const hasSections = (step.sections?.length ?? 0) > 0
  const mayHaveCustom = step.detail !== undefined || hasSections || step.status === 'waiting'
  const custom = mayHaveCustom ? renderDetail?.(step) : undefined
  const expandable = step.detail !== undefined || hasSections || custom != null
  const sectionsBody =
    hasSections && custom == null ? (
      <div className="flex flex-col gap-2">
        {step.sections!.map((section, index) => (
          <div key={`${section.label}-${index}`}>
            <div className="mb-0.5 text-[10px] uppercase tracking-wider text-[var(--mt-text-tertiary)]">
              {clip(section.label, MAX_BADGE_CHARS)}
            </div>
            <pre
              className={cn(
                'm-0 whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed',
                section.tone === 'error'
                  ? 'text-[var(--mt-status-danger)]'
                  : 'text-[var(--mt-text-secondary)]',
              )}
            >
              {clip(section.text, MAX_SECTION_CHARS)}
            </pre>
          </div>
        ))}
      </div>
    ) : undefined
  const plain = custom == null && sectionsBody === undefined
  const copyButton = step.copy ? (
    <CopyStepButton step={step} onCopyStep={onCopyStep} onCopyStepError={onCopyStepError} />
  ) : undefined

  return (
    <li
      aria-busy={running || undefined}
      data-mt-step-kind={step.kind}
      data-mt-tool-call={toolCall ? '' : undefined}
      className="border-l border-[var(--mt-border-default)] pl-3"
    >
      {!expandable ? (
        <div className="flex items-center gap-2 py-1">
          {icon}
          {step.badge && (
            <span className="max-w-36 shrink-0 truncate rounded-md bg-[var(--mt-bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--mt-text-secondary)]">
              {clip(step.badge, MAX_BADGE_CHARS)}
            </span>
          )}
          <StepLabel step={step} />
          {step.meta && (
            <span className="min-w-0 truncate text-[11px] text-[var(--mt-text-tertiary)]">
              {clip(step.meta, MAX_META_CHARS)}
            </span>
          )}
          {(waitingLabel || statusDot || copyButton) && (
            <span className="ml-auto flex shrink-0 items-center gap-1.5">
              {waitingLabel}
              {statusDot}
              {copyButton}
            </span>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <button
              id={buttonId}
              type="button"
              aria-expanded={open}
              aria-controls={regionId}
              onClick={() => setOpen(!open)}
              className="group flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
            >
              {icon}
              {step.badge && (
                <span className="max-w-36 shrink-0 truncate rounded-md bg-[var(--mt-bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--mt-text-secondary)]">
                  {clip(step.badge, MAX_BADGE_CHARS)}
                </span>
              )}
              <StepLabel step={step} />
              {step.meta && (
                <span className="min-w-0 truncate text-[11px] text-[var(--mt-text-tertiary)]">
                  {clip(step.meta, MAX_META_CHARS)}
                </span>
              )}
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {waitingLabel}
                {statusDot}
                <ChevronRight
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)] transition-all duration-200 group-hover:text-[var(--mt-text-primary)]',
                    open && 'rotate-90',
                  )}
                  aria-hidden="true"
                />
              </span>
            </button>
            {copyButton}
          </div>
          {open && (
            <div
              id={regionId}
              role="region"
              aria-labelledby={buttonId}
              className={cn(
                'mb-1 max-h-[min(50vh,320px)] overflow-y-auto pl-[22px] text-xs leading-relaxed',
                plain && 'whitespace-pre-line text-[var(--mt-text-tertiary)]',
              )}
            >
              {custom ?? sectionsBody ?? step.detail}
            </div>
          )}
        </>
      )}
      {nested}
    </li>
  )
}

function StepList({
  steps,
  depth,
  renderDetail,
  onCopyStep,
  onCopyStepError,
}: {
  steps: ProcessStep[]
  depth: number
  renderDetail?: (step: ProcessStep) => ReactNode
  onCopyStep?: (step: ProcessStep) => void
  onCopyStepError?: (error: unknown) => void
}) {
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {steps.map((step, index) => (
        <Row
          key={`${step.id}-${index}`}
          step={step}
          depth={depth}
          renderDetail={renderDetail}
          onCopyStep={onCopyStep}
          onCopyStepError={onCopyStepError}
        />
      ))}
    </ol>
  )
}

/**
 * A whole turn's reasoning and tool steps in one collapsible timeline: a header
 * line that says how long the turn worked, and one light row per step.
 *
 * Uncontrolled, the timeline is open while `status` is `running` and closes
 * itself when the turn finishes, unless the reader has toggled it.
 */
export const ProcessTimeline = forwardRef<HTMLDivElement, ProcessTimelineProps>(function ProcessTimeline(
  {
    status,
    durationSeconds,
    steps,
    open: openProp,
    defaultOpen = status === 'running',
    onOpenChange,
    runningLabel = 'Working…',
    formatDoneLabel = defaultDoneLabel,
    headerIcon,
    renderDetail,
    onCopyStep,
    onCopyStepError,
    className,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  const uid = useId()
  const buttonId = `${uid}-trigger`
  const regionId = `${uid}-steps`
  const touched = useRef(false)
  const prevStatus = useRef(status)
  const isRunning = status === 'running'
  const isControlled = openProp !== undefined
  const doneInfo: ProcessDoneInfo = {
    durationSeconds,
    stepCount: steps.length,
    kindCounts: steps.reduce<ProcessDoneInfo['kindCounts']>((counts, step) => {
      counts[step.kind] = (counts[step.kind] ?? 0) + 1
      return counts
    }, {}),
    errorCount: steps.filter((step) => (step.status ?? 'done') === 'error').length,
  }

  useEffect(() => {
    const finished = prevStatus.current === 'running' && status === 'done'
    prevStatus.current = status
    if (finished && !isControlled && !touched.current) setOpen(false)
  }, [status, isControlled, setOpen])

  if (steps.length === 0) return null

  return (
    <div ref={ref} className={cn('w-full', className)} {...props}>
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          touched.current = true
          setOpen(!open)
        }}
        className="group -ml-1.5 flex w-full items-center rounded-lg px-1.5 py-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
      >
        {/* The whole button stays clickable, but the chevron follows the label
            instead of sitting at the far edge of the content column. Hover
            darkens the two cues rather than painting a background on the row. */}
        <span className="flex min-w-0 items-center gap-2">
          {isRunning ? (
            <Loader2 className={cn(iconClass, 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
          ) : (
            headerIcon
          )}
          <span
            className={cn(
              'truncate text-[13px] transition-colors group-hover:text-[var(--mt-text-primary)]',
              isRunning ? 'motet-text-shimmer' : 'text-[var(--mt-text-secondary)]',
            )}
          >
            {isRunning ? runningLabel : formatDoneLabel(doneInfo)}
          </span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)] transition-all duration-150 group-hover:text-[var(--mt-text-primary)]',
              open && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div id={regionId} role="region" aria-labelledby={buttonId} className="px-1.5">
          <StepList
            steps={steps}
            depth={0}
            renderDetail={renderDetail}
            onCopyStep={onCopyStep}
            onCopyStepError={onCopyStepError}
          />
        </div>
      )}
    </div>
  )
})
