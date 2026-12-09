'use client'

import { Brain, CheckCircle2, ChevronRight } from 'lucide-react'
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

export interface ThinkingStep {
  id: string
  label: string
  detail?: string
}

export interface ThinkingAccordionProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> {
  status: 'thinking' | 'done'
  /** Duration for the done label. `null` means unknown: the label carries no time. */
  durationSeconds: number | null
  steps: ThinkingStep[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Replaces the label shown while `status` is `thinking`. */
  thinkingLabel?: ReactNode
  /** Replaces the label shown once done. Receives the raw seconds, or `null` when unknown. */
  formatDoneLabel?: (seconds: number | null) => ReactNode
}

const defaultDoneLabel = (seconds: number | null) =>
  seconds === null
    ? 'Thought'
    : `Thought for ${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)}s`

export const ThinkingAccordion = forwardRef<HTMLDivElement, ThinkingAccordionProps>(
  function ThinkingAccordion(
    {
      status,
      durationSeconds,
      steps,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      thinkingLabel = 'Thinking and verifying steps…',
      formatDoneLabel = defaultDoneLabel,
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
    const isThinking = status === 'thinking'

    return (
      <div
        ref={ref}
        className={cn(
          'w-full rounded-2xl border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-elevated)]/65 overflow-hidden',
          className,
        )}
        {...props}
      >
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--mt-bg-hover)]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                isThinking
                  ? 'border-[var(--mt-border-strong)] bg-[var(--mt-bg-subtle)] text-[var(--mt-text-primary)]'
                  : 'border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] text-[var(--mt-text-secondary)]',
              )}
            >
              <Brain
                className={cn('h-3.5 w-3.5', isThinking && 'animate-pulse')}
                aria-hidden="true"
              />
            </span>
            <span
              className={cn(
                'text-[13px] font-medium truncate',
                isThinking ? 'motet-text-shimmer' : 'text-[var(--mt-text-secondary)]',
              )}
            >
              {isThinking ? thinkingLabel : formatDoneLabel(durationSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-[11px] text-[var(--mt-text-tertiary)]">
              {steps.length} {steps.length === 1 ? 'step' : 'steps'}
            </span>
            <ChevronRight
              className={cn(
                'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-200',
                open && 'rotate-90',
              )}
              aria-hidden="true"
            />
          </div>
        </button>

        {open && (
          <div
            id={regionId}
            role="region"
            aria-labelledby={buttonId}
            className="border-t border-[var(--mt-border-subtle)] px-4 py-3 motet-animate-fade-in"
          >
            <ol className="relative flex flex-col gap-3 pl-4 before:absolute before:left-[5px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-[var(--mt-border-default)] list-none m-0">
              {steps.map((step, index) => {
                const isLatestActive = isThinking && index === steps.length - 1
                return (
                  <li key={step.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute -left-4 top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full border',
                        isLatestActive
                          ? 'bg-[var(--mt-accent-solid)] border-transparent animate-pulse'
                          : 'bg-[var(--mt-bg-surface)] border-[var(--mt-border-strong)]',
                      )}
                    />
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-medium text-[var(--mt-text-primary)]">
                        {step.label}
                      </p>
                      {!isLatestActive && (
                        <CheckCircle2
                          className="h-3 w-3 text-[var(--mt-text-tertiary)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    {step.detail && (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--mt-text-tertiary)]">
                        {step.detail}
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </div>
    )
  },
)
