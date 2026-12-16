'use client'

import { Brain, ChevronDown, ChevronRight, Code2, Globe, Loader2, Search, Terminal } from 'lucide-react'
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
import { useControllableState } from '../../lib/use-controllable-state'

export type ProcessStepKind = 'thinking' | 'search' | 'open' | 'command' | 'tool' | 'note'
export type ProcessStepStatus = 'running' | 'done' | 'error'

export interface ProcessStep {
  id: string
  kind: ProcessStepKind
  /** One line: what the step did. Clamped to one line unless `kind` is `note`. */
  label: string
  /** Body revealed when the row is expanded. A row without it is not expandable. */
  detail?: string
  /** Defaults to `done`. */
  status?: ProcessStepStatus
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
  /** Replaces the label shown once done. Receives the duration and the step count. */
  formatDoneLabel?: (info: { durationSeconds: number | null; stepCount: number }) => ReactNode
  /** Renders a step's `detail` body. Returning nothing keeps the plain-text body. */
  renderDetail?: (step: ProcessStep) => ReactNode
}

const defaultDoneLabel = ({ durationSeconds }: { durationSeconds: number | null; stepCount: number }) =>
  durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds < 0
    ? 'Done'
    : `Worked for ${Number.isInteger(durationSeconds) ? durationSeconds : durationSeconds.toFixed(1)}s`

const iconClass = 'h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)]'

function KindIcon({ kind, error }: { kind: Exclude<ProcessStepKind, 'note'>; error: boolean }) {
  const cls = cn(iconClass, error && 'text-[var(--mt-status-danger)]')
  if (kind === 'thinking') return <Brain className={cls} aria-hidden="true" />
  if (kind === 'search') return <Search className={cls} aria-hidden="true" />
  if (kind === 'open') return <Globe className={cls} aria-hidden="true" />
  if (kind === 'command') return <Terminal className={cls} aria-hidden="true" />
  return <Code2 className={cls} aria-hidden="true" />
}

function Row({
  step,
  renderDetail,
}: {
  step: ProcessStep
  renderDetail?: (step: ProcessStep) => ReactNode
}) {
  const uid = useId()
  const buttonId = `${uid}-trigger`
  const regionId = `${uid}-detail`
  const [open, setOpen] = useState(false)
  const status = step.status ?? 'done'
  const running = status === 'running'

  // Narration between steps: plain text, no icon and no guide line.
  if (step.kind === 'note') {
    return (
      <li className="py-1">
        <p className="m-0 text-[13px] leading-relaxed text-[var(--mt-text-secondary)]">{step.label}</p>
      </li>
    )
  }

  const icon = running ? (
    <Loader2 className={cn(iconClass, 'animate-spin')} aria-hidden="true" />
  ) : (
    <KindIcon kind={step.kind} error={status === 'error'} />
  )
  // Only steps with a detail have a body, so only those call the slot.
  const custom = step.detail === undefined ? undefined : renderDetail?.(step)

  return (
    <li aria-busy={running || undefined} className="border-l border-[var(--mt-border-default)] pl-3">
      {step.detail === undefined ? (
        <div className="flex items-center gap-2 py-1">
          {icon}
          <span className="min-w-0 truncate text-[13px] text-[var(--mt-text-secondary)]">{step.label}</span>
        </div>
      ) : (
        <>
          <button
            id={buttonId}
            type="button"
            aria-expanded={open}
            aria-controls={regionId}
            onClick={() => setOpen(!open)}
            className="group flex w-full items-center gap-2 rounded-md py-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
          >
            {icon}
            <span className="min-w-0 truncate text-[13px] text-[var(--mt-text-secondary)] transition-colors group-hover:text-[var(--mt-text-primary)]">{step.label}</span>
            <ChevronRight
              className={cn(
                'ml-auto h-3.5 w-3.5 shrink-0 text-[var(--mt-text-tertiary)] transition-all duration-200 group-hover:text-[var(--mt-text-primary)]',
                open && 'rotate-90',
              )}
              aria-hidden="true"
            />
          </button>
          {open && (
            <div
              id={regionId}
              role="region"
              aria-labelledby={buttonId}
              className={cn(
                'mb-1 max-h-[min(50vh,320px)] overflow-y-auto pl-[22px] text-xs leading-relaxed',
                custom == null && 'whitespace-pre-line text-[var(--mt-text-tertiary)]',
              )}
            >
              {custom ?? step.detail}
            </div>
          )}
        </>
      )}
    </li>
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
    renderDetail,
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
          {isRunning && <Loader2 className={cn(iconClass, 'animate-spin')} aria-hidden="true" />}
          <span
            className={cn(
              'truncate text-[13px] transition-colors group-hover:text-[var(--mt-text-primary)]',
              isRunning ? 'motet-text-shimmer' : 'text-[var(--mt-text-secondary)]',
            )}
          >
            {isRunning ? runningLabel : formatDoneLabel({ durationSeconds, stepCount: steps.length })}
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
          <ol className="m-0 flex list-none flex-col p-0">
            {steps.map((step) => (
              <Row key={step.id} step={step} renderDetail={renderDetail} />
            ))}
          </ol>
        </div>
      )}
    </div>
  )
})
