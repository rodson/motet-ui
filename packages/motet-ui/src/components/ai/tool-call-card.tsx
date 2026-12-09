'use client'

import {
  CheckCircle2,
  ChevronDown,
  Code2,
  Loader2,
  Radar,
  Terminal,
  XCircle,
} from 'lucide-react'
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

export interface ToolCallData {
  id: string
  name: string
  description?: string
  status: 'running' | 'success' | 'error'
  kind?: 'search' | 'code' | 'api'
  /** Overrides the icon picked from `kind`. */
  icon?: ReactNode
  durationMs?: number
  input?: string
  output?: string
}

export interface ToolCallLabels {
  running: ReactNode
  done: ReactNode
  /** Status text and the error section heading. A duration is appended after ` · `. */
  error: ReactNode
  output: ReactNode
  input: ReactNode
}

const defaultLabels: ToolCallLabels = {
  running: 'Running',
  done: 'Done',
  error: 'Error',
  output: 'Output',
  input: 'Arguments',
}

export interface ToolCallCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> {
  tool: ToolCallData
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Overrides the English status and section labels. Omitted keys keep the defaults. */
  labels?: Partial<ToolCallLabels>
}

function KindIcon({ kind }: { kind: ToolCallData['kind'] }) {
  const cls = 'h-3.5 w-3.5'
  if (kind === 'search') return <Radar className={cls} aria-hidden="true" />
  if (kind === 'code') return <Terminal className={cls} aria-hidden="true" />
  return <Code2 className={cls} aria-hidden="true" />
}

const preBase =
  'overflow-x-auto rounded-lg border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] p-2.5 font-mono text-[11.5px] leading-relaxed'
const sectionLabel =
  'mb-1 font-mono text-[10px] uppercase tracking-wider text-[var(--mt-text-tertiary)]'

export const ToolCallCard = forwardRef<HTMLDivElement, ToolCallCardProps>(function ToolCallCard(
  { tool, open: openProp, defaultOpen = false, onOpenChange, labels, className, ...props },
  ref,
) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  // `??` per key so an explicit `undefined` falls back instead of blanking the label.
  const l: ToolCallLabels = {
    running: labels?.running ?? defaultLabels.running,
    done: labels?.done ?? defaultLabels.done,
    error: labels?.error ?? defaultLabels.error,
    output: labels?.output ?? defaultLabels.output,
    input: labels?.input ?? defaultLabels.input,
  }
  const uid = useId()
  const buttonId = `${uid}-trigger`
  const regionId = `${uid}-details`
  const isRunning = tool.status === 'running'
  const isError = tool.status === 'error'
  const duration = tool.durationMs !== undefined ? `${tool.durationMs}ms` : undefined
  const hasOutput = tool.output !== undefined || isRunning

  return (
    <div
      ref={ref}
      className={cn(
        'w-full rounded-xl border bg-[var(--mt-bg-surface)] overflow-hidden',
        isError ? 'border-[var(--mt-status-danger)]/30' : 'border-[var(--mt-border-default)]',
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
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[var(--mt-bg-elevated)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--mt-bg-subtle)] text-[var(--mt-text-secondary)] border border-[var(--mt-border-subtle)]">
            {tool.icon ?? <KindIcon kind={tool.kind} />}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-medium text-[var(--mt-text-primary)]">
              {tool.name}
            </span>
            {tool.description && (
              <span className="text-xs text-[var(--mt-text-tertiary)] truncate">
                {tool.description}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRunning ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mt-bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--mt-text-secondary)]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>{l.running}</span>
            </span>
          ) : isError ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mt-status-danger-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--mt-status-danger)]">
              <XCircle className="h-3 w-3" aria-hidden="true" />
              <span>{duration ? <>{l.error} · {duration}</> : l.error}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mt-status-success-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--mt-status-success)]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>{duration ?? l.done}</span>
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-[var(--mt-text-tertiary)] transition-transform duration-150',
              open && 'rotate-180',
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
          className="border-t border-[var(--mt-border-subtle)] bg-[var(--mt-bg-code)] px-3.5 py-3 grid gap-2.5 sm:grid-cols-2 motet-animate-fade-in"
        >
          {tool.input !== undefined && (
            <div>
              <div className={sectionLabel}>{l.input}</div>
              <pre className={cn(preBase, 'text-[var(--mt-text-secondary)]')}>{tool.input}</pre>
            </div>
          )}
          {hasOutput && (
            <div>
              <div className={sectionLabel}>{isError ? l.error : l.output}</div>
              <pre
                className={cn(
                  preBase,
                  isError
                    ? 'text-[var(--mt-status-danger)] border-[var(--mt-status-danger)]/30'
                    : 'text-[var(--mt-text-secondary)]',
                )}
              >
                {tool.output ?? 'Waiting for result…'}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
})
