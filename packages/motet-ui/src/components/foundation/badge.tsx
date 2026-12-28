import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type BadgeVariant =
  | 'default'
  | 'solid'
  | 'outline'
  | 'success'
  | 'warning'
  | 'danger'
  | 'reasoning'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  dot?: boolean
  pulse?: boolean
}

const styles: Record<BadgeVariant, string> = {
  default:
    'bg-[var(--mt-bg-subtle)] text-[var(--mt-text-secondary)] border border-[var(--mt-border-subtle)]',
  solid:
    'bg-[var(--mt-accent-solid)] text-[var(--mt-accent-solid-fg)] border border-transparent',
  outline:
    'bg-transparent text-[var(--mt-text-secondary)] border border-[var(--mt-border-default)]',
  success:
    'bg-[var(--mt-status-success-bg)] text-[var(--mt-status-success)] border border-[var(--mt-status-success)]/20',
  warning:
    'bg-[var(--mt-status-warning-bg)] text-[var(--mt-status-warning)] border border-[var(--mt-status-warning)]/20',
  danger:
    'bg-[var(--mt-status-danger-bg)] text-[var(--mt-status-danger)] border border-[var(--mt-status-danger)]/20',
  reasoning:
    'bg-[var(--mt-status-reasoning-bg)] text-[var(--mt-status-reasoning)] border border-[var(--mt-border-default)]',
}

const dotColor: Record<BadgeVariant, string> = {
  default: 'bg-[var(--mt-text-tertiary)]',
  solid: 'bg-[var(--mt-accent-solid-fg)]',
  outline: 'bg-[var(--mt-text-secondary)]',
  success: 'bg-[var(--mt-status-success)]',
  warning: 'bg-[var(--mt-status-warning)]',
  danger: 'bg-[var(--mt-status-danger)]',
  reasoning: 'bg-[var(--mt-text-primary)]',
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { variant = 'default', dot = false, pulse = false, className, children, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-4 tracking-tight whitespace-nowrap',
        styles[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
          {pulse && (
            <span
              className={cn(
                'absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full opacity-75',
                dotColor[variant],
              )}
            />
          )}
          <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', dotColor[variant])} />
        </span>
      )}
      {children}
    </span>
  )
})
