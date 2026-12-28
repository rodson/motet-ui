'use client'

import { Check, Circle, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface PlanStep {
  id: string
  label: string
  status: 'pending' | 'in_progress' | 'completed'
  /** Owner shown as bounded plain text on the right of the row, e.g. a subagent name. */
  assignee?: string
}

const MAX_ASSIGNEE_CHARS = 64

function clipAssignee(text: string): string {
  return text.length > MAX_ASSIGNEE_CHARS ? `${text.slice(0, MAX_ASSIGNEE_CHARS)}…` : text
}

export interface PlanListProps {
  steps: PlanStep[]
}

const STATUS_LABEL: Record<PlanStep['status'], string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
}

function StatusIcon({ status }: { status: PlanStep['status'] }): ReactNode {
  if (status === 'completed') {
    return <Check className="h-3.5 w-3.5 text-[var(--mt-status-success)]" aria-hidden="true" />
  }
  if (status === 'in_progress') {
    return <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none text-[var(--mt-status-warning)]" aria-hidden="true" />
  }
  return <Circle className="h-3.5 w-3.5 text-[var(--mt-text-tertiary)]" aria-hidden="true" />
}

/** Declarative to-do states for a `plan` part. Styles follow `ProcessTimeline`. */
export function PlanList({ steps }: PlanListProps) {
  if (steps.length === 0) return null
  return (
    <div
      data-slot="plan-part"
      className="w-full rounded-xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-3 py-2"
    >
      <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--mt-text-tertiary)]">
        Plan
      </p>
      <ol className="m-0 flex list-none flex-col gap-1 p-0">
        {steps.map((step) => (
          <li
            key={step.id}
            data-mt-plan-step
            data-status={step.status}
            className="flex items-center gap-2 text-[13px] leading-relaxed"
          >
            <StatusIcon status={step.status} />
            <span className={cn('min-w-0 flex-1', step.status === 'completed' ? 'text-[var(--mt-text-secondary)]' : 'text-[var(--mt-text-primary)]')}>
              {step.label}
            </span>
            {step.assignee && (
              <span
                data-mt-plan-assignee
                className="max-w-36 min-w-0 shrink truncate text-[11px] text-[var(--mt-text-tertiary)]"
              >
                {clipAssignee(step.assignee)}
              </span>
            )}
            <span className="shrink-0 text-[11px] text-[var(--mt-text-tertiary)]">
              {STATUS_LABEL[step.status]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
