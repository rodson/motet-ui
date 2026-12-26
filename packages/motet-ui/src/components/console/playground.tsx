'use client'

import { AlertCircle, Check, CircleDashed, Loader2, Play, RotateCcw } from 'lucide-react'
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Button } from '../foundation/button'

export type PlaygroundStatus = 'idle' | 'running' | 'done' | 'error'

export interface PlaygroundLabels {
  run?: string
  reset?: string
  statusLabel?: string
  statusIdle?: string
  statusRunning?: string
  statusDone?: string
  statusError?: string
  outputLabel?: string
  /** Shown when the host supplied no `output` node. */
  emptyOutput?: string
}

export interface PlaygroundProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onReset'> {
  title: string
  description?: ReactNode
  /** Host-owned controls; rendered as given. */
  controls?: ReactNode
  /** Host-owned result; rendered as given. */
  output?: ReactNode
  status?: PlaygroundStatus
  onRun?: () => void
  onReset?: () => void
  labels?: PlaygroundLabels
}

const DEFAULT_LABELS: Required<PlaygroundLabels> = {
  run: 'Run',
  reset: 'Reset',
  statusLabel: 'Status',
  statusIdle: 'Idle',
  statusRunning: 'Running',
  statusDone: 'Done',
  statusError: 'Error',
  outputLabel: 'Output',
  emptyOutput: 'No output yet',
}

function text(labels: PlaygroundLabels | undefined, key: keyof PlaygroundLabels): string {
  return labels?.[key] ?? DEFAULT_LABELS[key]
}

// Status tokens paint only the chip and icon; the word always wears a text token.
const STATUS: Record<
  PlaygroundStatus,
  { Icon: typeof Check; bg: string; icon: string; key: keyof PlaygroundLabels }
> = {
  idle: {
    Icon: CircleDashed,
    bg: 'bg-[var(--mt-status-reasoning-bg)]',
    icon: 'text-[var(--mt-status-reasoning)]',
    key: 'statusIdle',
  },
  running: {
    Icon: Loader2,
    bg: 'bg-[var(--mt-status-reasoning-bg)]',
    icon: 'text-[var(--mt-status-reasoning)]',
    key: 'statusRunning',
  },
  done: {
    Icon: Check,
    bg: 'bg-[var(--mt-status-success-bg)]',
    icon: 'text-[var(--mt-status-success)]',
    key: 'statusDone',
  },
  error: {
    Icon: AlertCircle,
    bg: 'bg-[var(--mt-status-danger-bg)]',
    icon: 'text-[var(--mt-status-danger)]',
    key: 'statusError',
  },
}

/** A presentation-only shell: the host owns the controls, the output and every action. */
export const Playground = forwardRef<HTMLDivElement, PlaygroundProps>(function Playground(
  {
    title,
    description,
    controls,
    output,
    status = 'idle',
    onRun,
    onReset,
    labels,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId()
  const { Icon, bg, icon, key } = STATUS[status]
  const statusWord = text(labels, key)
  const statusLabel = text(labels, 'statusLabel')

  return (
    <div
      {...props}
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] w-full',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--mt-border-subtle)] px-4 py-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-sm font-medium text-[var(--mt-text-primary)]">
            {title}
          </h3>
          {description != null && (
            <div className="mt-0.5 text-xs text-[var(--mt-text-secondary)]">{description}</div>
          )}
        </div>
        <span
          role="status"
          aria-live="polite"
          aria-label={`${statusLabel}: ${statusWord}`}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0',
            bg,
          )}
        >
          <Icon className={cn('h-3 w-3', icon)} aria-hidden="true" />
          <span className="text-[var(--mt-text-primary)]">{statusWord}</span>
        </span>
      </div>

      {controls != null && (
        <div className="border-b border-[var(--mt-border-subtle)] px-4 py-3">{controls}</div>
      )}

      <div
        role="region"
        aria-label={text(labels, 'outputLabel')}
        aria-busy={status === 'running' || undefined}
        className="min-h-24 flex-1 px-4 py-3 text-[13px] text-[var(--mt-text-primary)]"
      >
        {output ?? (
          <span className="text-[var(--mt-text-tertiary)]">{text(labels, 'emptyOutput')}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--mt-border-subtle)] px-4 py-3">
        <Button
          size="sm"
          onClick={() => onRun?.()}
          leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {text(labels, 'run')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onReset?.()}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {text(labels, 'reset')}
        </Button>
      </div>
    </div>
  )
})
