import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  elevated?: boolean
}

export const SurfaceCard = forwardRef<HTMLDivElement, SurfaceCardProps>(function SurfaceCard(
  { interactive = false, elevated = false, className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border border-[var(--mt-border-subtle)] transition-all duration-150',
        elevated ? 'bg-[var(--mt-bg-elevated)]' : 'bg-[var(--mt-bg-surface)]',
        interactive &&
          'cursor-pointer hover:border-[var(--mt-border-strong)] hover:bg-[var(--mt-bg-elevated)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
})
