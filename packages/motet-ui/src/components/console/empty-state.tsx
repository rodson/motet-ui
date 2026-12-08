import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { icon, title, description, action, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--mt-border-default)] bg-[var(--mt-bg-surface)] px-6 py-12 text-center',
        className,
      )}
      {...props}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--mt-border-default)] bg-[var(--mt-bg-elevated)] text-[var(--mt-text-secondary)]"
        >
          {icon}
        </div>
      )}
      <h4 className="text-sm font-semibold text-[var(--mt-text-primary)]">{title}</h4>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--mt-text-tertiary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex items-center gap-2">{action}</div>}
    </div>
  )
})
