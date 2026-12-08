import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface UsageQuotaBarProps extends HTMLAttributes<HTMLDivElement> {
  label: string
  used: number
  limit: number
  unit?: string
  /** Formats `used` and `limit`. Defaults to compact notation (`1.2M`). */
  formatValue?: (n: number) => string
  meta?: ReactNode
}

const formatCompact = (n: number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export const UsageQuotaBar = forwardRef<HTMLDivElement, UsageQuotaBarProps>(function UsageQuotaBar(
  { label, used, limit, unit, formatValue = formatCompact, meta, className, ...props },
  ref,
) {
  const ratio = limit > 0 ? (used / limit) * 100 : 0
  const percent = Math.round(Math.max(0, Math.min(100, Number.isFinite(ratio) ? ratio : 0)))
  const barColor =
    percent >= 90
      ? 'bg-[var(--mt-status-danger)]'
      : percent >= 75
        ? 'bg-[var(--mt-status-warning)]'
        : 'bg-[var(--mt-accent-solid)]'
  const usedLabel = formatValue(used)
  const limitLabel = formatValue(limit)
  const suffix = unit ? ` ${unit}` : ''

  return (
    <div ref={ref} className={cn('flex flex-col gap-2', className)} {...props}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--mt-text-primary)]">{label}</span>
        <span className="font-mono text-[11.5px] text-[var(--mt-text-secondary)]">
          <strong className="text-[var(--mt-text-primary)]">{usedLabel}</strong> / {limitLabel}
          {suffix}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${usedLabel} of ${limitLabel}${suffix}`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mt-bg-subtle)]"
      >
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${percent}%` }}
        />
      </div>
      {meta && (
        <div className="flex items-center justify-between text-[11px] text-[var(--mt-text-tertiary)]">
          <span>{meta}</span>
          <span className="font-mono">{percent}%</span>
        </div>
      )}
    </div>
  )
})
