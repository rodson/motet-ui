import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export type AlertTone = 'info' | 'success' | 'warning' | 'danger'

export interface AlertBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: AlertTone
  title: string
  description?: string
  action?: ReactNode
  dismissible?: boolean
  onDismiss?: () => void
}

const config: Record<AlertTone, { Icon: typeof Info; wrapper: string; iconColor: string }> = {
  info: {
    Icon: Info,
    wrapper: 'border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)]',
    iconColor: 'text-[var(--mt-text-primary)]',
  },
  success: {
    Icon: CheckCircle2,
    wrapper: 'border-[var(--mt-status-success)]/25 bg-[var(--mt-status-success-bg)]',
    iconColor: 'text-[var(--mt-status-success)]',
  },
  warning: {
    Icon: AlertTriangle,
    wrapper: 'border-[var(--mt-status-warning)]/25 bg-[var(--mt-status-warning-bg)]',
    iconColor: 'text-[var(--mt-status-warning)]',
  },
  danger: {
    Icon: AlertCircle,
    wrapper: 'border-[var(--mt-status-danger)]/25 bg-[var(--mt-status-danger-bg)]',
    iconColor: 'text-[var(--mt-status-danger)]',
  },
}

export const AlertBanner = forwardRef<HTMLDivElement, AlertBannerProps>(function AlertBanner(
  { tone = 'info', title, description, action, dismissible = false, onDismiss, className, ...props },
  ref,
) {
  const { Icon, wrapper, iconColor } = config[tone]
  return (
    <div
      ref={ref}
      role={tone === 'warning' || tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-4 py-3.5',
        wrapper,
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className={cn('mt-0.5 shrink-0', iconColor)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[var(--mt-text-primary)]">{title}</div>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--mt-text-secondary)]">{description}</p>
          )}
        </div>
      </div>

      {(action || dismissible) && (
        <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
          {action}
          {dismissible && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg p-1 text-[var(--mt-text-tertiary)] hover:bg-[var(--mt-bg-hover)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  )
})
