import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface MetricCardDelta {
  value: string
  direction: 'up' | 'down'
  /** Defaults to `success` for `up` and `danger` for `down`. */
  tone?: 'success' | 'danger'
}

export interface MetricCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string
  value: ReactNode
  delta?: MetricCardDelta
  caption?: ReactNode
  /** Heights (0-100) of the decorative mini bar chart. */
  bars?: number[]
  icon?: ReactNode
}

export const MetricCard = forwardRef<HTMLDivElement, MetricCardProps>(function MetricCard(
  { label, value, delta, caption, bars, icon, className, ...props },
  ref,
) {
  const tone = delta ? (delta.tone ?? (delta.direction === 'up' ? 'success' : 'danger')) : undefined
  const DeltaIcon = delta?.direction === 'down' ? ArrowDownRight : ArrowUpRight
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col justify-between gap-4 rounded-2xl border border-[var(--mt-border-subtle)] bg-[var(--mt-bg-surface)] p-4 hover:border-[var(--mt-border-default)] transition-colors',
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--mt-text-secondary)]">
          {icon && (
            <span aria-hidden="true" className="text-[var(--mt-text-tertiary)]">
              {icon}
            </span>
          )}
          {label}
        </span>
        {delta && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-medium',
              tone === 'success'
                ? 'bg-[var(--mt-status-success-bg)] text-[var(--mt-status-success)]'
                : 'bg-[var(--mt-status-danger-bg)] text-[var(--mt-status-danger)]',
            )}
          >
            <DeltaIcon className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">{delta.direction === 'up' ? 'Up' : 'Down'}</span>
            <span>{delta.value}</span>
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--mt-text-primary)]">
            {value}
          </div>
          {caption && (
            <div className="mt-1 font-mono text-[11px] text-[var(--mt-text-tertiary)]">{caption}</div>
          )}
        </div>

        {bars && bars.length > 0 && (
          <div className="flex items-end gap-[3px] h-9" aria-hidden="true">
            {bars.map((v, i) => {
              const isLast = i === bars.length - 1
              return (
                <span
                  key={i}
                  className={cn(
                    'w-1.5 rounded-t-sm transition-all',
                    isLast ? 'bg-[var(--mt-text-primary)]' : 'bg-[var(--mt-border-strong)]',
                  )}
                  style={{ height: `${Math.max(14, Math.min(100, v))}%` }}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
})
